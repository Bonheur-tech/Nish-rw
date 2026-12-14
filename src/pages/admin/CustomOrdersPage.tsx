import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CheckCircle2, Clock, Hammer, Phone, Ruler, Scissors, Trash2, User, Users } from "lucide-react";
import { useCustomOrders } from "@/hooks/useAdminData";
import type { CustomOrder } from "@/types";
import { DELETE_BLOCKED_HELP, supabase } from "@/lib/supabase";
import { TextileManager } from "@/components/admin/TextileManager";
import { WhatsAppReply, type ReplyTemplate } from "@/components/admin/WhatsAppReply";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { EmptyState, FilterChips, PageHero, SearchInput, SidePanel, StatCard, StatGrid, StatusSelect, Toolbar, fullDate, initials, timeAgo } from "@/components/admin/ui";

const STATUS = [
  { value: "pending", label: "Pending", style: "bg-amber-50 text-amber-700 ring-amber-600/20", dot: "bg-amber-500" },
  { value: "confirmed", label: "Confirmed", style: "bg-sky-50 text-sky-700 ring-sky-600/20", dot: "bg-sky-500" },
  { value: "in_progress", label: "In progress", style: "bg-accent/15 text-accent-dark ring-accent/40", dot: "bg-accent" },
  { value: "ready", label: "Ready", style: "bg-teal-50 text-teal-700 ring-teal-600/20", dot: "bg-teal-500" },
  { value: "delivered", label: "Delivered", style: "bg-emerald-50 text-emerald-700 ring-emerald-600/20", dot: "bg-emerald-500" },
  { value: "cancelled", label: "Cancelled", style: "bg-red-50 text-red-700 ring-red-600/20", dot: "bg-red-500" },
];
const ACTIVE = ["confirmed", "in_progress", "ready"];

export function AdminCustomOrdersPage() {
  const { orders, isLoading, error } = useCustomOrders();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [openId, setOpenId] = useState<string | null>(null);

  const setOrders = (update: (prev: CustomOrder[]) => CustomOrder[]) =>
    queryClient.setQueryData<CustomOrder[]>(["custom_orders"], (prev = []) => update(prev));

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    orders.forEach((o) => (c[o.status] = (c[o.status] || 0) + 1));
    const people = orders.reduce((n, o) => n + (o.details?.length || 0), 0);
    return { ...c, people, active: orders.filter((o) => ACTIVE.includes(o.status)).length } as Record<string, number>;
  }, [orders]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (filter !== "all" && o.status !== filter) return false;
      if (!q) return true;
      return (
        o.customer_name?.toLowerCase().includes(q) ||
        o.whatsapp_phone?.includes(q) ||
        (o.details || []).some((p) => p.name?.toLowerCase().includes(q) || p.description?.toLowerCase().includes(q))
      );
    });
  }, [orders, search, filter]);

  const changeStatus = async (id: string, status: string) => {
    setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status } : o)));
    const { error } = await supabase.from("custom_orders").update({ status }).eq("id", id);
    if (error) {
      toast.error("Could not update status: " + error.message);
      queryClient.invalidateQueries({ queryKey: ["custom_orders"] });
    } else toast.success(`Marked as ${STATUS.find((s) => s.value === status)?.label.toLowerCase() ?? status}`);
  };

  const remove = async (o: CustomOrder) => {
    if (!confirm(`Delete the custom order from ${o.customer_name}? This cannot be undone.`)) return;
    const { data, error } = await supabase.from("custom_orders").delete().eq("id", o.id).select("id");
    if (error) return toast.error("Could not delete order: " + error.message);
    if (!data?.length) return toast.error(DELETE_BLOCKED_HELP, { duration: 12000 });
    setOrders((prev) => prev.filter((x) => x.id !== o.id));
    setOpenId(null);
    toast.success("Custom order deleted");
  };

  const open = orders.find((o) => o.id === openId) || null;

  return (
    <div className="mx-auto max-w-[1400px] px-4 pb-10 pt-2 sm:px-6 lg:px-10">
      <PageHero eyebrow="Tailoring" title="Custom orders" icon={Scissors}>
        Handmade outfit requests from the Customize page.{" "}
        {(counts.pending || 0) > 0 && (
          <>
            <span className="font-semibold text-accent">{counts.pending} new</span> {counts.pending === 1 ? "request needs" : "requests need"} a reply.
          </>
        )}
      </PageHero>

      <StatGrid>
        <StatCard label="All requests" value={orders.length} hint={`${counts.people} people to dress`} icon={Scissors} tone="navy" loading={isLoading} />
        <StatCard label="New" value={counts.pending || 0} hint="Waiting for your reply" icon={Clock} tone="amber" loading={isLoading} />
        <StatCard label="In the workshop" value={counts.active} hint="Confirmed, sewing or ready" icon={Hammer} tone="gold" loading={isLoading} />
        <StatCard label="Delivered" value={counts.delivered || 0} hint="Completed orders" icon={CheckCircle2} tone="green" loading={isLoading} />
      </StatGrid>

      <Toolbar>
        <FilterChips
          value={filter}
          onChange={setFilter}
          options={[{ value: "all", label: "All", count: orders.length }, ...STATUS.map((s) => ({ value: s.value, label: s.label, count: counts[s.value] || 0, dot: s.dot }))]}
        />
        <SearchInput value={search} onChange={setSearch} placeholder="Search name, phone, details…" />
      </Toolbar>

      {error ? (
        <EmptyState icon={Scissors} title="Could not load custom orders" text={(error as Error).message} />
      ) : isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton h-44 !rounded-3xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Scissors}
          title={orders.length ? "No requests match" : "No custom orders yet"}
          text={orders.length ? "Try another search or filter." : "When customers design an outfit on the Customize page, it appears here."}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((o) => {
            const people = o.details || [];
            const fabrics = people.flatMap((p) => p.selectedTextiles || []);
            return (
              <article
                key={o.id}
                role="button"
                tabIndex={0}
                onClick={() => setOpenId(o.id)}
                onKeyDown={(e) => e.key === "Enter" && setOpenId(o.id)}
                className="card group flex cursor-pointer flex-col !rounded-3xl p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]"
              >
                <div className="flex items-start gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-navy text-sm font-bold text-accent">{initials(o.customer_name)}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-slate-900">{o.customer_name}</p>
                    <p className="text-xs text-slate-500" title={fullDate(o.created_at)}>
                      {timeAgo(o.created_at)}
                    </p>
                  </div>
                  <StatusSelect value={o.status} options={STATUS} onChange={(s) => changeStatus(o.id, s)} />
                </div>

                <p className="mt-4 line-clamp-2 min-h-[2.5rem] text-sm leading-relaxed text-slate-600">
                  {people.find((p) => p.description)?.description || "No description given."}
                </p>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-full bg-sand-strong px-2.5 py-1 text-xs font-medium text-slate-700">
                    <Users className="h-3 w-3" /> {people.length} {people.length === 1 ? "person" : "people"}
                  </span>
                  {fabrics.slice(0, 2).map((f, i) => (
                    <span key={i} className="truncate rounded-full bg-accent/15 px-2.5 py-1 text-xs font-medium text-accent-dark">
                      {f.textileName} · {f.color}
                    </span>
                  ))}
                  {fabrics.length > 2 && <span className="rounded-full bg-sand-strong px-2.5 py-1 text-xs text-slate-500">+{fabrics.length - 2}</span>}
                </div>

                <div className="mt-auto pt-4">
                <div className="flex items-center justify-between border-t border-dashed border-line pt-4">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#25D366]/10 px-3 py-1.5 text-xs font-semibold text-[#128C4A] ring-1 ring-[#25D366]/30 transition-colors group-hover:bg-[#25D366] group-hover:text-white">
                    <WhatsAppIcon className="h-3.5 w-3.5" /> Reply · {o.whatsapp_phone}
                  </span>
                  <span className="text-xs font-semibold text-slate-400 transition-colors group-hover:text-accent-dark">View details →</span>
                </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <section className="mt-10">
        <TextileManager />
      </section>

      <SidePanel
        open={!!open}
        onClose={() => setOpenId(null)}
        title={open?.customer_name}
        subtitle={open && <>Requested {fullDate(open.created_at)}</>}
        footer={
          open && (
            <>
              <a href={`tel:${open.whatsapp_phone}`} className="btn-secondary flex-1">
                <Phone className="h-4 w-4" /> Call {open.whatsapp_phone}
              </a>
              <button onClick={() => remove(open)} className="btn-danger" aria-label="Delete order">
                <Trash2 className="h-4 w-4" />
              </button>
            </>
          )
        }
      >
        {open && (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-3 rounded-2xl bg-navy p-5 text-white">
              <div>
                <p className="text-xs text-slate-400">Requested</p>
                <p className="mt-0.5 text-lg font-bold">{(open.details || []).length} {(open.details || []).length === 1 ? "outfit" : "outfits"}</p>
              </div>
              <StatusSelect value={open.status} options={STATUS} onChange={(s) => changeStatus(open.id, s)} className="bg-white" />
            </div>

            <WhatsAppReply phone={open.whatsapp_phone} name={open.customer_name} templates={customTemplates(open)} />

            {(open.details || []).map((p, i) => (
              <div key={i} className="rounded-2xl border border-line-soft bg-card p-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sand-strong text-slate-600">
                    <User className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-slate-900">{p.name || `Person ${i + 1}`}</p>
                    <p className="text-xs text-slate-500">Person {i + 1}</p>
                  </div>
                  {p.phone && (
                    <a href={`tel:${p.phone}`} className="icon-btn" aria-label={`Call ${p.name}`}>
                      <Phone className="h-4 w-4" />
                    </a>
                  )}
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2">
                  <Fact label="Gender" value={p.gender} />
                  <Fact label="Size" value={p.size} icon />
                  <Fact label="Age" value={p.age} />
                </div>

                {p.selectedTextiles && p.selectedTextiles.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {p.selectedTextiles.map((s, j) => (
                      <span key={j} className="rounded-full bg-accent/15 px-2.5 py-1 text-xs font-medium text-accent-dark">
                        {s.textileName} · {s.color}
                      </span>
                    ))}
                  </div>
                )}

                <p className="mt-3 whitespace-pre-wrap rounded-xl bg-sand p-3 text-sm leading-relaxed text-slate-700">{p.description || "No description given."}</p>
              </div>
            ))}
          </div>
        )}
      </SidePanel>
    </div>
  );
}

/** Ready-made WhatsApp replies for a tailoring request. */
function customTemplates(o: CustomOrder): ReplyTemplate[] {
  const first = (o.customer_name || "").split(" ")[0] || "there";
  const people = o.details || [];
  const who = people.length > 1 ? `the ${people.length} outfits` : "your outfit";
  const list = people.map((p, i) => `• ${p.name || `Person ${i + 1}`}${p.size ? `, size ${p.size}` : ""}`).join("\n");
  return [
    {
      label: "Request received",
      text: `Hello ${first}! 👋 Thank you for your custom order at Nish RW.\n\nWe've received your request for ${who}:\n${list}\n\nOur tailor will review the details and send you the price and timeline shortly.`,
    },
    {
      label: "Send price",
      text: `Hello ${first}, this is Nish RW about your custom order. The total for ${who} is ____ RWF and it will be ready in about ____ days.\n\nShall we go ahead?`,
    },
    {
      label: "Ask measurements",
      text: `Hello ${first}, to make ${who} fit perfectly, could you send these measurements (in cm): chest, waist, hips, shoulder width, sleeve length and full length? A photo of a garment that fits you well also helps.`,
    },
    {
      label: "Confirmed, sewing",
      text: `Hello ${first}! ✂️ Your custom order is confirmed and our tailor has started working on ${who}. We'll update you as soon as it's ready.`,
    },
    {
      label: "Ready",
      text: `Hello ${first}! 🎉 Great news: ${who} ${people.length > 1 ? "are" : "is"} ready! Would you like to pick up at our shop or have it delivered? Tell us what works for you.`,
    },
    {
      label: "Thank you",
      text: `Hello ${first}, thank you for choosing Nish RW for your custom outfit! 💛 We'd love to see you wearing it. Send us a photo anytime!`,
    },
  ];
}

function Fact({ label, value, icon }: { label: string; value?: string; icon?: boolean }) {
  return (
    <div className="rounded-xl bg-sand px-3 py-2">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">{label}</p>
      <p className="mt-0.5 flex items-center gap-1 truncate text-sm font-semibold capitalize text-slate-800">
        {icon && value && <Ruler className="h-3 w-3 text-slate-400" />}
        {value || "—"}
      </p>
    </div>
  );
}
