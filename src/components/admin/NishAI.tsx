import { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  Check,
  Copy,
  Crown,
  Database,
  Loader2,
  MessageSquare,
  PackageSearch,
  RotateCcw,
  Sparkles,
  Square,
  TrendingUp,
  Users,
  X,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { Markdown } from "@/lib/markdown";

type Msg = {
  role: "user" | "assistant";
  content: string;
  steps?: string[];
  error?: string;
  pending?: boolean;
};

const STORAGE_KEY = "nish-ai-chat";

const SUGGESTIONS = [
  { icon: TrendingUp, title: "Sales this month", prompt: "How much have I sold this month compared with last month?" },
  { icon: Crown, title: "Best sellers", prompt: "What are my 5 best-selling products and how much did each bring in?" },
  { icon: PackageSearch, title: "Low stock", prompt: "Which products are low on stock (5 or fewer left)?" },
  { icon: Users, title: "Top customers", prompt: "Who are my top customers by total spent?" },
  { icon: MessageSquare, title: "Unread messages", prompt: "Summarize my unread customer messages and notifications." },
  { icon: Database, title: "Pending orders", prompt: "List the orders still waiting for payment, oldest first." },
];

function loadChat(): Msg[] {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Msg[]).filter((m) => !m.pending) : [];
  } catch {
    return [];
  }
}

/** Nish AI: a chat panel that answers questions about the store using live database data. */
export function NishAI({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [messages, setMessages] = useState<Msg[]>(loadChat);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    } catch {
      /* storage unavailable */
    }
  }, [messages]);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => inputRef.current?.focus(), 250);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  // Keep the newest message in view while it streams.
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: busy ? "auto" : "smooth" });
  }, [messages, busy, open]);

  const patchLast = (fn: (m: Msg) => Msg) =>
    setMessages((prev) => (prev.length ? [...prev.slice(0, -1), fn(prev[prev.length - 1])] : prev));

  const send = async (text: string, base: Msg[] = messages) => {
    const question = text.trim();
    if (!question || busy) return;
    setInput("");
    if (inputRef.current) inputRef.current.style.height = "";

    const history = [...base.filter((m) => !m.error && m.content), { role: "user" as const, content: question }];
    setMessages([...base, { role: "user", content: question }, { role: "assistant", content: "", steps: [], pending: true }]);
    setBusy(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw new Error("Your session expired. Please log in again.");

      const res = await fetch("/api/nish-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ messages: history.map(({ role, content }) => ({ role, content })) }),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error || `Nish AI is unavailable (${res.status}).`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const ev = JSON.parse(line) as { type: string; text?: string; label?: string; message?: string };
          if (ev.type === "text") patchLast((m) => ({ ...m, content: m.content + ev.text }));
          else if (ev.type === "tool") patchLast((m) => ({ ...m, steps: [...(m.steps ?? []), ev.label!] }));
          else if (ev.type === "error") patchLast((m) => ({ ...m, error: ev.message }));
        }
      }
    } catch (err) {
      if (controller.signal.aborted) patchLast((m) => ({ ...m, content: m.content || "_Stopped._" }));
      else patchLast((m) => ({ ...m, error: (err as Error).message || "Something went wrong." }));
    } finally {
      patchLast((m) => ({ ...m, pending: false }));
      setBusy(false);
      abortRef.current = null;
    }
  };

  const stop = () => abortRef.current?.abort();
  const reset = () => {
    stop();
    setMessages([]);
    inputRef.current?.focus();
  };
  const retry = () => {
    let idx = messages.length - 1;
    while (idx >= 0 && messages[idx].role !== "user") idx--;
    if (idx < 0 || busy) return;
    send(messages[idx].content, messages.slice(0, idx));
  };

  return (
    <div className={`fixed inset-0 z-[70] ${open ? "" : "pointer-events-none"}`} aria-hidden={!open}>
      <div
        className={`absolute inset-0 bg-navy/40 backdrop-blur-sm transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`}
        onClick={onClose}
      />

      <aside
        role="dialog"
        aria-label="Nish AI assistant"
        className={`absolute inset-y-0 right-0 flex w-full flex-col overflow-hidden bg-background shadow-2xl transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] sm:inset-y-3 sm:right-3 sm:w-[480px] sm:rounded-3xl ${
          open ? "translate-x-0" : "translate-x-[110%]"
        }`}
      >
        {/* Header */}
        <header className="relative shrink-0 overflow-hidden bg-navy px-5 pb-5 pt-5 text-white">
          <div className="pointer-events-none absolute -right-16 -top-24 h-56 w-56 rounded-full bg-accent/30 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 left-10 h-40 w-40 rounded-full bg-accent/10 blur-3xl" />
          <div className="relative flex items-center gap-3">
            <AiOrb size="md" />
            <div className="min-w-0 flex-1">
              <h2 className="flex items-center gap-2 font-sans text-lg font-bold tracking-tight">
                Nish AI
                <span className="rounded-full bg-accent/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-accent">Beta</span>
              </h2>
              <p className="flex items-center gap-1.5 text-xs text-slate-300">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400 opacity-60" />
                  <span className="relative h-2 w-2 rounded-full bg-emerald-400" />
                </span>
                Connected to your live store data
              </p>
            </div>
            {messages.length > 0 && (
              <button onClick={reset} className="flex h-9 w-9 items-center justify-center rounded-full text-slate-300 transition-colors hover:bg-white/10 hover:text-white" title="New chat" aria-label="New chat">
                <RotateCcw className="h-4 w-4" />
              </button>
            )}
            <button onClick={onClose} className="flex h-9 w-9 items-center justify-center rounded-full text-slate-300 transition-colors hover:bg-white/10 hover:text-white" aria-label="Close Nish AI">
              <X className="h-5 w-5" />
            </button>
          </div>
        </header>

        {/* Conversation */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-5 sm:px-5">
          {messages.length === 0 ? (
            <Welcome onPick={(q) => send(q)} />
          ) : (
            <ul className="space-y-5">
              {messages.map((m, i) => (
                <li key={i} className="animate-pop-in">
                  {m.role === "user" ? (
                    <div className="flex justify-end">
                      <p className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-navy px-4 py-2.5 text-sm leading-relaxed text-white shadow-md shadow-navy/20">
                        {m.content}
                      </p>
                    </div>
                  ) : (
                    <AssistantMessage msg={m} onRetry={i === messages.length - 1 ? retry : undefined} />
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
          className="shrink-0 border-t border-line bg-card/80 p-3 backdrop-blur sm:p-4"
        >
          <div className="flex items-end gap-2 rounded-2xl border border-line bg-card p-1.5 pl-4 shadow-sm transition-all focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/15">
            <textarea
              ref={inputRef}
              rows={1}
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                e.target.style.height = "auto";
                e.target.style.height = `${Math.min(e.target.scrollHeight, 140)}px`;
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  send(input);
                }
              }}
              placeholder="Ask about sales, orders, stock, customers…"
              className="max-h-[140px] min-h-[40px] flex-1 resize-none bg-transparent py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400"
            />
            {busy ? (
              <button type="button" onClick={stop} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink text-white transition-colors hover:bg-slate-800" aria-label="Stop">
                <Square className="h-3.5 w-3.5 fill-current" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim()}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-white shadow-md shadow-accent/30 transition-all hover:bg-accent-dark active:scale-95 disabled:bg-sand-strong disabled:text-slate-400 disabled:shadow-none"
                aria-label="Send"
              >
                <ArrowUp className="h-[18px] w-[18px]" />
              </button>
            )}
          </div>
          <p className="mt-2 text-center text-[11px] text-slate-400">
            Read-only access · Nish AI can make mistakes, check important figures
          </p>
        </form>
      </aside>
    </div>
  );
}

function AiOrb({ size }: { size: "sm" | "md" | "lg" }) {
  const dims = size === "lg" ? "h-16 w-16" : size === "md" ? "h-11 w-11" : "h-8 w-8";
  const icon = size === "lg" ? "h-7 w-7" : size === "md" ? "h-5 w-5" : "h-4 w-4";
  return (
    <span className={`relative flex shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-accent via-[#D9C29F] to-accent-dark shadow-lg shadow-accent/30 ${dims}`}>
      <span className="absolute inset-[2px] rounded-[14px] bg-gradient-to-br from-white/25 to-transparent" />
      <Sparkles className={`relative text-navy ${icon}`} />
    </span>
  );
}

function Welcome({ onPick }: { onPick: (q: string) => void }) {
  return (
    <div className="flex min-h-full flex-col">
      <div className="pt-4 text-center">
        <div className="flex justify-center">
          <AiOrb size="lg" />
        </div>
        <h3 className="mt-4 font-sans text-xl font-bold tracking-tight text-slate-900">Hi, I'm Nish AI</h3>
        <p className="mx-auto mt-1.5 max-w-xs text-sm leading-relaxed text-slate-500">
          Ask me anything about your store. I read your orders, products, customers and messages in real time.
        </p>
      </div>
      <p className="mb-2 mt-8 px-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">Try asking</p>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {SUGGESTIONS.map(({ icon: Icon, title, prompt }) => (
          <button
            key={title}
            onClick={() => onPick(prompt)}
            className="group flex items-start gap-3 rounded-2xl border border-line bg-card p-3 text-left transition-all hover:-translate-y-0.5 hover:border-accent/60 hover:shadow-[var(--shadow-soft)]"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent-dark transition-colors group-hover:bg-accent group-hover:text-white">
              <Icon className="h-4 w-4" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-slate-900">{title}</span>
              <span className="mt-0.5 line-clamp-2 block text-xs text-slate-500">{prompt}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

function AssistantMessage({ msg, onRetry }: { msg: Msg; onRetry?: () => void }) {
  const [copied, setCopied] = useState(false);
  const steps = [...new Set(msg.steps ?? [])];
  const thinking = msg.pending && !msg.content;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(msg.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked */
    }
  };

  return (
    <div className="flex gap-3">
      <AiOrb size="sm" />
      <div className="min-w-0 flex-1">
        {steps.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-1.5">
            {steps.map((s, i) => {
              const running = msg.pending && !msg.content && i === steps.length - 1;
              return (
                <span key={s} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-card px-2.5 py-1 text-[11px] font-medium text-slate-600">
                  {running ? <Loader2 className="h-3 w-3 animate-spin text-accent" /> : <Check className="h-3 w-3 text-emerald-600" />}
                  {s}
                </span>
              );
            })}
          </div>
        )}

        {thinking ? (
          <div className="inline-flex items-center gap-1.5 rounded-2xl rounded-tl-md bg-card px-4 py-3.5 shadow-[var(--shadow-soft)] ring-1 ring-line">
            {[0, 150, 300].map((d) => (
              <span key={d} className="h-2 w-2 animate-bounce rounded-full bg-accent" style={{ animationDelay: `${d}ms` }} />
            ))}
          </div>
        ) : (
          msg.content && (
            <div className="rounded-2xl rounded-tl-md bg-card px-4 py-3 text-sm leading-relaxed text-slate-700 shadow-[var(--shadow-soft)] ring-1 ring-line">
              <Markdown text={msg.content} />
              {msg.pending && <span className="ml-0.5 inline-block h-4 w-1.5 translate-y-0.5 animate-pulse rounded-sm bg-accent" />}
            </div>
          )
        )}

        {msg.error && (
          <div className="mt-2 flex items-start gap-2 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
            <span className="flex-1">{msg.error}</span>
            {onRetry && (
              <button onClick={onRetry} className="shrink-0 font-semibold underline-offset-2 hover:underline">
                Retry
              </button>
            )}
          </div>
        )}

        {!msg.pending && msg.content && !msg.error && (
          <div className="mt-1.5 flex gap-1">
            <button onClick={copy} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-slate-400 transition-colors hover:bg-sand-strong hover:text-slate-700">
              {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              {copied ? "Copied" : "Copy"}
            </button>
            {onRetry && (
              <button onClick={onRetry} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-slate-400 transition-colors hover:bg-sand-strong hover:text-slate-700">
                <RotateCcw className="h-3 w-3" /> Regenerate
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
