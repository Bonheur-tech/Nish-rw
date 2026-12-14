import { useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, CalendarDays, Inbox, MailOpen, MessageSquare, Phone, PhoneOff, Sparkles, Trash2 } from "lucide-react";
import { useAdminNotifications } from "@/contexts/AdminNotificationsContext";
import type { AppNotification } from "@/types";
import { DELETE_BLOCKED_HELP, supabase } from "@/lib/supabase";
import { EmptyState, FilterChips, PageHero, SearchInput, StatCard, StatGrid, Toolbar, fullDate, initials, timeAgo } from "@/components/admin/ui";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";

/** Title of rows logged by the old "chat on WhatsApp" widget (no phone number attached). */
const WHATSAPP_CHAT_TITLE = "New WhatsApp chat";
import { WhatsAppReply, type ReplyTemplate } from "@/components/admin/WhatsAppReply";

const WEEK = 7 * 86_400_000;

export function AdminMessagesPage() {
  const { notifications } = useAdminNotifications();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const messages = useMemo(() => notifications.filter((n) => n.type === "message"), [notifications]);

  const setMessages = (update: (prev: AppNotification[]) => AppNotification[]) =>
    queryClient.setQueryData<AppNotification[]>(["notifications"], (prev = []) => {
      const others = prev.filter((n) => n.type !== "message");
      return [...update(prev.filter((n) => n.type === "message")), ...others].sort((a, b) => b.created_at.localeCompare(a.created_at));
    });

  // Opening this page counts as reading the messages; keep them marked "New" for this visit.
  const [unreadOnOpen] = useState(() => new Set(messages.filter((m) => !m.is_read).map((m) => m.id)));
  const hasUnread = messages.some((m) => !m.is_read);
  useEffect(() => {
    if (!hasUnread) return;
    const ids = messages.filter((m) => !m.is_read).map((m) => m.id);
    ids.forEach((id) => unreadOnOpen.add(id));
    setMessages((prev) => prev.map((m) => ({ ...m, is_read: true })));
    supabase.from("notifications").update({ is_read: true }).in("id", ids).then(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasUnread]);

  const thisWeek = messages.filter((m) => Date.now() - new Date(m.created_at).getTime() < WEEK).length;
  const onWhatsApp = messages.filter((m) => parse(m).phone).length;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return messages.filter((m) => {
      if (filter === "new" && !unreadOnOpen.has(m.id)) return false;
      if (filter === "whatsapp" && !parse(m).phone) return false;
      if (!q) return true;
      return [m.title, m.message].some((s) => (s || "").toLowerCase().includes(q));
    });
  }, [messages, search, filter, unreadOnOpen]);

  // On large screens keep a message open; on phones show the list until one is tapped.
  const selected = filtered.find((m) => m.id === selectedId) ?? null;
  const [isWide, setIsWide] = useState(() => window.matchMedia("(min-width: 1024px)").matches);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const on = () => setIsWide(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  const shown = selected ?? (isWide ? filtered[0] ?? null : null);

  const remove = async (id: string) => {
    if (!confirm("Delete this message?")) return;
    // .select() returns the rows actually deleted: zero means the database refused.
    const { data, error } = await supabase.from("notifications").delete().eq("id", id).select("id");
    if (error) return toast.error("Could not delete the message: " + error.message);
    if (!data?.length) return toast.error(DELETE_BLOCKED_HELP, { duration: 12000 });
    setMessages((prev) => prev.filter((m) => m.id !== id));
    setSelectedId(null);
    toast.success("Message deleted");
  };

  const removeAll = async () => {
    if (!confirm("Delete ALL messages? This cannot be undone.")) return;
    const { data, error } = await supabase.from("notifications").delete().eq("type", "message").select("id");
    if (error) return toast.error("Could not delete messages: " + error.message);
    if (!data?.length) return toast.error(DELETE_BLOCKED_HELP, { duration: 12000 });
    const gone = new Set(data.map((r) => r.id));
    setMessages((prev) => prev.filter((m) => !gone.has(m.id)));
    setSelectedId(null);
    toast.success(`${data.length} ${data.length === 1 ? "message" : "messages"} deleted`);
  };

  return (
    <div className="mx-auto max-w-[1400px] px-4 pb-10 pt-2 sm:px-6 lg:px-10">
      <PageHero
        eyebrow="Inbox"
        title="Messages"
        icon={MessageSquare}
        actions={
          messages.length > 0 && (
            <button onClick={removeAll} className="btn !rounded-full border border-white/15 bg-white/10 !py-2 text-white hover:bg-red-500/80">
              <Trash2 className="h-4 w-4" /> Delete all
            </button>
          )
        }
      >
        {unreadOnOpen.size > 0 ? (
          <>
            You have <span className="font-semibold text-accent">{unreadOnOpen.size} new {unreadOnOpen.size === 1 ? "message" : "messages"}</span> from customers.
          </>
        ) : (
          "Messages customers send from the contact form on your store."
        )}
      </PageHero>

      <StatGrid>
        <StatCard label="All messages" value={messages.length} hint="From the contact form" icon={Inbox} tone="navy" />
        <StatCard label="New" value={unreadOnOpen.size} hint="Since your last visit" icon={Sparkles} tone="gold" />
        <StatCard label="This week" value={thisWeek} hint="Last 7 days" icon={CalendarDays} tone="sand" />
        <StatCard label="On WhatsApp" value={onWhatsApp} hint="Reply to them on WhatsApp" icon={WhatsAppIcon} tone="green" />
      </StatGrid>

      <Toolbar>
        <FilterChips
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: "All", count: messages.length },
            { value: "new", label: "New", count: unreadOnOpen.size, dot: "bg-accent" },
            { value: "whatsapp", label: "On WhatsApp", count: onWhatsApp, dot: "bg-[#25D366]" },
          ]}
        />
        <SearchInput value={search} onChange={setSearch} placeholder="Search messages…" />
      </Toolbar>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title={messages.length ? "No messages match" : "Your inbox is empty"}
          text={messages.length ? "Try another search or filter." : "New customer messages will show up here instantly."}
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
          {/* List */}
          <ul className={`card max-h-[70vh] divide-y divide-line-soft overflow-y-auto !rounded-3xl p-2 ${shown && !isWide ? "hidden" : ""}`}>
            {filtered.map((m) => {
              const active = shown?.id === m.id;
              const isNew = unreadOnOpen.has(m.id);
              return (
                <li key={m.id}>
                  <button
                    onClick={() => setSelectedId(m.id)}
                    className={`flex w-full gap-3 rounded-2xl p-3 text-left transition-colors ${active ? "bg-navy text-white" : "hover:bg-sand"}`}
                  >
                    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold ${active ? "bg-accent text-navy" : "bg-sand-strong text-slate-600"}`}>
                      {initials(senderName(m))}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className={`truncate text-sm font-semibold ${active ? "text-white" : "text-slate-900"}`}>{senderName(m)}</span>
                        {isNew && <span className="h-2 w-2 shrink-0 rounded-full bg-accent" aria-label="New" />}
                        {parse(m).phone && <WhatsAppIcon className={`h-3.5 w-3.5 shrink-0 ${active ? "text-[#25D366]" : "text-[#1EBE5A]"}`} />}
                        <span className={`ml-auto shrink-0 text-[11px] ${active ? "text-slate-300" : "text-slate-400"}`}>{timeAgo(m.created_at)}</span>
                      </span>
                      <span className={`mt-0.5 line-clamp-2 block text-xs leading-relaxed ${active ? "text-slate-300" : "text-slate-500"}`}>{parse(m).body}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          {/* Reading pane */}
          {shown ? (
            <article className="card flex min-h-[420px] flex-col !rounded-3xl">
              <header className="flex items-start gap-3 border-b border-line-soft p-5 sm:p-6">
                <button onClick={() => setSelectedId(null)} className="icon-btn -ml-2 lg:hidden" aria-label="Back to messages">
                  <ArrowLeft className="h-5 w-5" />
                </button>
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-navy text-sm font-bold text-accent">{initials(senderName(shown))}</span>
                <div className="min-w-0 flex-1">
                  <h2 className="flex flex-wrap items-center gap-2 font-sans text-lg font-bold tracking-tight text-slate-900">
                    {shown.title}
                    {unreadOnOpen.has(shown.id) && <span className="badge bg-accent/15 text-accent-dark ring-accent/30">New</span>}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {parse(shown).phone ? `WhatsApp ${parse(shown).phone}` : "No WhatsApp number"} · {fullDate(shown.created_at)}
                  </p>
                </div>
                <button onClick={() => remove(shown.id)} className="icon-btn hover:!bg-red-50 hover:!text-red-600" aria-label="Delete message">
                  <Trash2 className="h-4 w-4" />
                </button>
              </header>

              <div className="flex-1 p-5 sm:p-6">
                <div className="max-w-[90%] rounded-2xl rounded-tl-md bg-sand px-4 py-3">
                  <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed text-slate-700">{parse(shown).body}</p>
                </div>
                <div className="mt-6">
                  {parse(shown).phone ? (
                    <WhatsAppReply phone={parse(shown).phone} name={senderName(shown)} templates={messageTemplates(shown)} compact />
                  ) : (
                    <div className="flex items-start gap-3 rounded-2xl border border-dashed border-line bg-sand/50 p-4 text-sm text-slate-500">
                      <PhoneOff className="mt-0.5 h-4 w-4 shrink-0" />
                      <p>
                        {shown.title === WHATSAPP_CHAT_TITLE
                          ? "This visitor opened a chat with your store WhatsApp. Their message and phone number are waiting in your WhatsApp: reply there."
                          : "This message has no WhatsApp number to reply to."}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {parse(shown).phone && (
                <footer className="flex flex-wrap gap-2 border-t border-line-soft p-4 sm:p-5">
                  <a href={`tel:${parse(shown).phone}`} className="btn-secondary">
                    <Phone className="h-4 w-4" /> Call {parse(shown).phone}
                  </a>
                </footer>
              )}
            </article>
          ) : (
            isWide && <EmptyState icon={MailOpen} title="Pick a message" text="Choose a message on the left to read it." />
          )}
        </div>
      )}
    </div>
  );
}

/** Splits the "WhatsApp: <number>" line the contact form adds from the message body. */
function parse(m: AppNotification): { body: string; phone: string | null } {
  // The chat widget appends "Page: /…"; keep it out of the bubble.
  const text = (m.message || "").replace(/\n*\s*Page:\s*\S*\s*$/i, "");
  const match = text.match(/\n*\s*WhatsApp:\s*([+\d][\d\s\-()]{6,})\s*$/i);
  if (!match) return { body: text, phone: null };
  return { body: text.slice(0, match.index).trimEnd(), phone: match[1].trim() };
}

/** Ready-made WhatsApp replies to a contact-form message. */
function messageTemplates(m: AppNotification): ReplyTemplate[] {
  const first = senderName(m).split(" ")[0];
  const body = parse(m).body.replace(/\s+/g, " ").trim();
  const quote = body.length > 80 ? body.slice(0, 77) + "…" : body;
  return [
    { label: "Thanks, we got it", text: `Hello ${first}! 👋 This is Nish RW. Thank you for your message: "${quote}"\n\n` },
    { label: "Product available", text: `Hello ${first}, this is Nish RW. Good news: it's available! Which size and colour would you like? We can reserve it for you.` },
    { label: "Send photos", text: `Hello ${first}, this is Nish RW. Here are more photos of the item you asked about. Let us know what you think!` },
    { label: "Delivery info", text: `Hello ${first}, this is Nish RW. We deliver across Kigali, usually the same or next day, and to other provinces within 2–3 days. Where should we deliver?` },
    { label: "Visit the shop", text: `Hello ${first}, this is Nish RW. You're welcome to visit our shop to see and try the pieces. When would you like to come?` },
  ];
}

/** The sender's name from the title ("Message from Alice"). */
function senderName(m: AppNotification) {
  if (m.title === WHATSAPP_CHAT_TITLE) return "WhatsApp visitor";
  const fromTitle = m.title?.match(/from\s+(.+)$/i)?.[1]?.trim();
  return fromTitle || m.customer_email?.split("@")[0] || m.title || "Customer";
}
