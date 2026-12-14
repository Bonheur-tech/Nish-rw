/**
 * Nish AI: the admin's data assistant, powered by Google Gemini.
 *
 * POST /api/nish-ai  { messages: [{ role: "user" | "assistant", content: string }] }
 * Header: Authorization: Bearer <the logged-in user's Supabase access token>
 *
 * Gemini answers questions about the store by reading the Supabase database through a
 * read-only tool. Every query runs with the user's own login, so Row Level Security
 * decides what can be read, and nothing can be changed. The answer streams back as
 * newline-delimited JSON events: {type:"tool"|"text"|"error"|"done", ...}.
 *
 * Needs GEMINI_API_KEY on the server (Vercel -> Settings -> Environment Variables).
 * Get one at https://aistudio.google.com/apikey. GEMINI_MODEL optionally overrides the model.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const MODEL = process.env.GEMINI_MODEL || "gemini-flash-latest";
const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models";
const MAX_TOOL_ROUNDS = 12;
const MAX_ROWS = 500;

const TABLES = {
  products: "id, name, description, price (RWF), category (category name), images text[], sizes text[], colors text[], stock int, featured bool, best_seller bool, created_at",
  categories: "id, name, image_url, position, created_at",
  orders: "id, customer_name, phone, address, payment_method, total_amount (RWF), status ('pending' | 'paid' | 'shipped' | 'delivered' | 'cancelled'), created_at",
  order_items: "id, order_id -> orders.id, product_id -> products.id, quantity, price (RWF per unit), size, color",
  custom_orders: "id, customer_name, whatsapp_phone, details jsonb (array of people: name, phone, gender, size, age, description, selectedTextiles[{textileName, color}]), status, created_at",
  notifications: "id, title, message, type ('order' | 'message' | 'custom'), is_read bool, customer_email, created_at. Contact-form messages from customers are rows with type = 'message'.",
  textiles: "id, name, image_url, colors text[], created_at",
  gallery: "id, image_url and other display fields, created_at",
  store_settings: "id, email, phone, location, latitude, longitude",
} as const;
type Table = keyof typeof TABLES;
const TABLE_NAMES = Object.keys(TABLES) as Table[];

const OPS = ["eq", "neq", "gt", "gte", "lt", "lte", "like", "ilike", "in", "is"] as const;
type Op = (typeof OPS)[number];

const SYSTEM = `You are Nish AI, the built-in assistant for the admin of Nish RW, a fashion and tailoring store in Rwanda.
The admin asks about their store: sales, orders, customers, products, stock, custom tailoring orders and messages.

How to work:
- Always look the answer up with the tools before answering. Never invent numbers, names or orders.
- Query only what you need: pick columns, filter, and use count_only for "how many" questions.
- To total or rank things (revenue, best sellers, top customers), read the rows and do the arithmetic carefully yourself.
- Revenue means orders with status paid, shipped or delivered unless the admin says otherwise. Pending orders are awaiting payment.
- Money is in Rwandan francs: write it like "45,000 RWF".
- Dates in the database are UTC. The admin is in Kigali (UTC+2).

How to answer:
- Lead with the direct answer in the first sentence, then the supporting detail.
- Keep it short and scannable. Use Markdown: **bold** for key figures, bullet lists, and a table when comparing several rows.
- If the data does not contain the answer, say so plainly and suggest what you can answer instead.
- You can only read data. If asked to change something, explain where in the admin panel to do it.

Database tables (Postgres via Supabase):
${TABLE_NAMES.map((t) => `- ${t}: ${TABLES[t]}`).join("\n")}`;

const QUERY_TOOL = {
  name: "query_table",
  description:
    "Read rows from one store table. Returns JSON rows (at most 500) plus the total number of matching rows. " +
    "Use filters to narrow results, order_by to sort, and count_only to get just the number of matching rows.",
  parametersJsonSchema: {
    type: "object",
    properties: {
      table: { type: "string", enum: TABLE_NAMES, description: "Table to read" },
      columns: {
        type: "string",
        description: "Comma-separated column names, or * for all. Default *. Example: id, customer_name, total_amount",
      },
      filters: {
        type: "array",
        description: "All filters must match (AND).",
        items: {
          type: "object",
          properties: {
            column: { type: "string" },
            op: { type: "string", enum: [...OPS], description: "ilike/like use % wildcards; 'in' takes an array; 'is' takes null, true or false" },
            value: { description: "Value to compare with. Timestamps as ISO strings, e.g. 2026-12-01T00:00:00Z" },
          },
          required: ["column", "op", "value"],
        },
      },
      order_by: { type: "string", description: "Column to sort by" },
      ascending: { type: "boolean", description: "Sort direction, default false (newest/largest first)" },
      limit: { type: "integer", description: "Max rows to return, 1-500, default 100" },
      count_only: { type: "boolean", description: "Return only the number of matching rows" },
    },
    required: ["table"],
  },
};

/* ------------------------------------------------------------------ */
/* Tool execution (read-only, validated)                               */
/* ------------------------------------------------------------------ */

const IDENT = /^[a-z_][a-z0-9_]*$/;

type QueryInput = {
  table: Table;
  columns?: string;
  filters?: { column: string; op: Op; value: unknown }[];
  order_by?: string;
  ascending?: boolean;
  limit?: number;
  count_only?: boolean;
};

/** Checks the model's tool input by hand before it reaches the database. */
function parseQuery(raw: unknown): QueryInput | string {
  if (!raw || typeof raw !== "object") return "Input must be an object.";
  const r = raw as Record<string, unknown>;
  if (!TABLE_NAMES.includes(r.table as Table)) return `Unknown table. Use one of: ${TABLE_NAMES.join(", ")}.`;
  if (r.columns !== undefined) {
    if (typeof r.columns !== "string") return "columns must be a string.";
    const cols = r.columns.split(",").map((c) => c.trim());
    if (!(r.columns.trim() === "*" || cols.every((c) => IDENT.test(c)))) return "columns must be * or plain column names.";
  }
  if (r.filters !== undefined) {
    if (!Array.isArray(r.filters)) return "filters must be an array.";
    for (const f of r.filters) {
      if (!f || typeof f !== "object") return "Each filter must be an object.";
      const { column, op } = f as Record<string, unknown>;
      if (typeof column !== "string" || !IDENT.test(column)) return `Invalid filter column: ${String(column)}.`;
      if (!OPS.includes(op as Op)) return `Invalid filter op: ${String(op)}.`;
    }
  }
  if (r.order_by !== undefined && (typeof r.order_by !== "string" || !IDENT.test(r.order_by))) return "order_by must be a column name.";
  if (r.limit !== undefined && (typeof r.limit !== "number" || !Number.isFinite(r.limit))) return "limit must be a number.";
  return r as unknown as QueryInput;
}

async function runQuery(db: SupabaseClient, q: QueryInput): Promise<string> {
  const columns = q.columns?.trim() || "*";
  let query = db.from(q.table).select(columns, { count: "exact", head: q.count_only === true });

  for (const f of q.filters ?? []) {
    const v = f.value as never;
    switch (f.op) {
      case "in":
        query = query.in(f.column, Array.isArray(f.value) ? f.value : [f.value]);
        break;
      case "is":
        query = query.is(f.column, v);
        break;
      default:
        query = query.filter(f.column, f.op, v);
    }
  }

  if (!q.count_only) {
    if (q.order_by) query = query.order(q.order_by, { ascending: q.ascending ?? false });
    query = query.limit(Math.min(Math.max(Math.trunc(q.limit ?? 100), 1), MAX_ROWS));
  }

  const { data, count, error } = await query;
  if (error) throw new Error(error.message);
  if (q.count_only) return JSON.stringify({ count });
  const rows = data ?? [];
  return JSON.stringify({ total_matching: count, returned: rows.length, rows });
}

const TABLE_LABEL: Record<Table, string> = {
  products: "products",
  categories: "categories",
  orders: "orders",
  order_items: "order items",
  custom_orders: "custom orders",
  notifications: "messages & notifications",
  textiles: "textiles",
  gallery: "gallery",
  store_settings: "store settings",
};

/** fetch that retries network failures (dropped connection, DNS hiccup, timeout) up to 3 times. */
async function fetchWithRetry(input: Parameters<typeof fetch>[0], init?: RequestInit): Promise<Response> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await fetch(input, { ...init, signal: init?.signal ?? AbortSignal.timeout(15000) });
    } catch (err) {
      if (attempt >= 3 || init?.signal?.aborted) throw err;
      await new Promise((r) => setTimeout(r, 400 * attempt));
    }
  }
}

/** Turns low-level errors into a sentence the admin can act on. */
function friendlyError(message: string): string {
  if (/fetch failed|ECONN|ETIMEDOUT|EAI_AGAIN|ENOTFOUND|timeout|network/i.test(message))
    return "Could not reach the store database. Check your internet connection and try again.";
  if (/jwt|token/i.test(message)) return "Your login has expired. Please log out and log in again.";
  return message;
}

/* ------------------------------------------------------------------ */
/* HTTP handler                                                        */
/* ------------------------------------------------------------------ */

type ChatTurn = { role: "user" | "assistant"; content: string };

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

export async function POST(request: Request): Promise<Response> {
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseKey) return json(500, { error: "Supabase is not configured on the server." });
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey) return json(500, { error: "Nish AI is not set up yet: add GEMINI_API_KEY to the server environment." });

  // 1. Anyone logged in to the admin dashboard may use the assistant.
  //    Queries run with their login, so the database's own rules still apply.
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return json(401, { error: "Please log in again." });
  const db = createClient(supabaseUrl, supabaseKey, {
    global: { headers: { Authorization: `Bearer ${token}` }, fetch: fetchWithRetry },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // 2. Conversation from the browser: plain text turns only.
  let history: ChatTurn[];
  try {
    const body = (await request.json()) as { messages?: unknown };
    history = (Array.isArray(body.messages) ? body.messages : [])
      .filter(
        (m): m is ChatTurn =>
          !!m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim() !== "",
      )
      .slice(-30)
      .map((m) => ({ role: m.role, content: m.content.slice(0, 8000) }));
  } catch {
    return json(400, { error: "Invalid request." });
  }
  while (history.length && history[0].role !== "user") history.shift();
  if (!history.length || history[history.length - 1].role !== "user") return json(400, { error: "Ask a question first." });

  const now = new Date();
  const kigali = now.toLocaleString("en-GB", { timeZone: "Africa/Kigali", dateStyle: "full", timeStyle: "short" });
  const systemText = `${SYSTEM}\n\nCurrent time in Kigali: ${kigali} (UTC now: ${now.toISOString()}).`;
  const contents: GeminiContent[] = history.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: Record<string, unknown>) => controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));

      try {
        for (let round = 0; ; round++) {
          const parts = await streamGemini(apiKey, systemText, contents, request.signal, (text) => send({ type: "text", text }));
          const calls = parts.filter((p) => p.functionCall);
          if (calls.length === 0) break;
          if (round >= MAX_TOOL_ROUNDS) {
            send({ type: "text", text: "\n\nThat needed too many lookups. Try a more specific question." });
            break;
          }

          // Send the model's turn back unchanged (it carries thought signatures Gemini needs).
          contents.push({ role: "model", parts });
          const responses = await Promise.all(
            calls.map(async ({ functionCall }): Promise<GeminiPart> => {
              const { name, args, id } = functionCall!;
              const reply = (response: Record<string, unknown>) => ({ functionResponse: { name, id, response } });
              const q = name === "query_table" ? parseQuery(args) : `Unknown tool ${name}.`;
              if (typeof q === "string") return reply({ error: q });
              send({ type: "tool", label: q.count_only ? `Counting ${TABLE_LABEL[q.table]}` : `Reading ${TABLE_LABEL[q.table]}` });
              try {
                return reply({ result: JSON.parse(await runQuery(db, q)) });
              } catch (e) {
                return reply({ error: `Query failed: ${friendlyError((e as Error).message)}` });
              }
            }),
          );
          contents.push({ role: "user", parts: responses });
        }
        send({ type: "done" });
      } catch (err) {
        if (!request.signal.aborted) {
          console.error("[nish-ai]", err);
          send({ type: "error", message: err instanceof GeminiError ? err.message : friendlyError((err as Error).message || "Something went wrong.") });
        }
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" },
  });
}

/* ------------------------------------------------------------------ */
/* Gemini                                                              */
/* ------------------------------------------------------------------ */

type GeminiPart = {
  text?: string;
  thought?: boolean;
  thoughtSignature?: string;
  functionCall?: { name: string; args?: unknown; id?: string };
  functionResponse?: { name: string; id?: string; response: Record<string, unknown> };
};
type GeminiContent = { role: "user" | "model"; parts: GeminiPart[] };

class GeminiError extends Error {}

/** One model turn, streamed: forwards text as it arrives and returns all parts of the turn. */
async function streamGemini(
  apiKey: string,
  system: string,
  contents: GeminiContent[],
  signal: AbortSignal,
  onText: (text: string) => void,
): Promise<GeminiPart[]> {
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: system }] },
    contents,
    tools: [{ functionDeclarations: [QUERY_TOOL] }],
    generationConfig: { maxOutputTokens: 8192 },
  });

  // Connect, retrying dropped connections and temporary Google overloads.
  let res: Response | undefined;
  for (let attempt = 1; ; attempt++) {
    try {
      res = await fetch(`${GEMINI_URL}/${MODEL}:streamGenerateContent?alt=sse`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body,
        signal: AbortSignal.any([signal, AbortSignal.timeout(120_000)]),
      });
      if (res.ok || ![429, 500, 502, 503, 504].includes(res.status) || attempt >= 4) break;
    } catch (err) {
      if (signal.aborted || attempt >= 4) throw new GeminiError("Could not reach Nish AI: your internet connection dropped. Check it and press Retry.");
    }
    await new Promise((r) => setTimeout(r, 700 * attempt));
  }
  if (!res!.ok) throw new GeminiError(await describeHttpError(res!));

  // Read the server-sent events.
  const parts: GeminiPart[] = [];
  let finishReason = "";
  const reader = res!.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const events = buffer.split(/\r?\n\r?\n/);
    buffer = events.pop() ?? "";
    for (const ev of events) {
      const data = ev.split(/\r?\n/).filter((l) => l.startsWith("data:")).map((l) => l.slice(5).trim()).join("");
      if (!data) continue;
      const chunk = JSON.parse(data) as {
        candidates?: { content?: { parts?: GeminiPart[] }; finishReason?: string }[];
        promptFeedback?: { blockReason?: string };
        error?: { message?: string };
      };
      if (chunk.error) throw new GeminiError(`Nish AI error: ${chunk.error.message}`);
      if (chunk.promptFeedback?.blockReason) throw new GeminiError("Nish AI couldn't answer that one. Try asking about your orders, products or customers.");
      const cand = chunk.candidates?.[0];
      if (cand?.finishReason) finishReason = cand.finishReason;
      for (const part of cand?.content?.parts ?? []) {
        parts.push(part);
        if (part.text && !part.thought) onText(part.text);
      }
    }
  }

  if (["SAFETY", "PROHIBITED_CONTENT", "BLOCKLIST", "SPII", "RECITATION"].includes(finishReason))
    onText("\n\nI can't help with that one. Try asking about your orders, products or customers.");
  else if (finishReason === "MAX_TOKENS") onText("\n\n_(The answer was cut short. Ask a narrower question for the rest.)_");
  else if (parts.length === 0) throw new GeminiError("Nish AI returned an empty answer. Press Retry.");
  return parts;
}

async function describeHttpError(res: Response): Promise<string> {
  const detail = (await res.json().catch(() => null)) as { error?: { message?: string; status?: string } } | null;
  const msg = detail?.error?.message ?? "";
  if (res.status === 429) return "Nish AI has hit its Google usage limit for now. Wait a minute and try again.";
  if (res.status === 400 && /api key/i.test(msg)) return "Nish AI's Google API key is invalid. Check GEMINI_API_KEY.";
  if (res.status === 403) return "Nish AI's Google API key is not allowed to use Gemini. Check the key in Google AI Studio.";
  if (res.status === 404) return `The Gemini model "${MODEL}" is not available. Set GEMINI_MODEL to another model.`;
  return `Nish AI error (${res.status}): ${msg || res.statusText}`;
}
