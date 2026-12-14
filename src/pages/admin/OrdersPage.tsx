import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CheckCircle2, ChevronRight, Clock, CreditCard, MapPin, Package, Phone, ShoppingBag, Trash2, Wallet } from "lucide-react";
import { useOrders, type OrderWithItems } from "@/hooks/useAdminData";
import { WhatsAppReply, type ReplyTemplate } from "@/components/admin/WhatsAppReply";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { DELETE_BLOCKED_HELP, supabase } from "@/lib/supabase";
import {
  EmptyState,
  FilterChips,
  PageHero,
  SearchInput,
  SidePanel,
  StatCard,
  StatGrid,
  StatusSelect,
  Toolbar,
  fullDate,
  initials,
  money,
  timeAgo,
} from "@/components/admin/ui";

const PAID = ["paid", "shipped", "delivered"];

// Only pending and paid can be chosen: the database adjusts stock when an order moves between them.
const STATUS = [
  { value: "pending", label: "Pending", style: "bg-amber-50 text-amber-700 ring-amber-600/20", dot: "bg-amber-500" },
  { value: "paid", label: "Paid", style: "bg-emerald-50 text-emerald-700 ring-emerald-600/20", dot: "bg-emerald-500" },
];

export function AdminOrdersPage() {
  const { orders, isLoading } = useOrders();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [openId, setOpenId] = useState<string | null>(null);

  const setOrders = (update: (prev: OrderWithItems[]) => OrderWithItems[]) =>
    queryClient.setQueryData<OrderWithItems[]>(["orders"], (prev = []) => update(prev));

  const stats = useMemo(() => {
    const paid = orders.filter((o) => PAID.includes(o.status));
    const pending = orders.filter((o) => o.status === "pending");
    const sum = (list: OrderWithItems[]) => list.reduce((s, o) => s + Number(o.total_amount), 0);
    const items = paid.reduce((n, o) => n + o.items.reduce((m, i) => m + (i.quantity || 0), 0), 0);
    return { paid: paid.length, pending: pending.length, revenue: sum(paid), pendingAmount: sum(pending), items, avg: paid.length ? sum(paid) / paid.length : 0 };
  }, [orders]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (filter === "pending" && o.status !== "pending") return false;
      if (filter === "paid" && !PAID.includes(o.status)) return false;
      if (!q) return true;
      return (
        (o.customer_name || "").toLowerCase().includes(q) ||
        (o.phone || "").includes(q) ||
        (o.address || "").toLowerCase().includes(q) ||
        o.items.some((i) => i.product_name.toLowerCase().includes(q))
      );
    });
  }, [orders, search, filter]);

  const changeStatus = async (id: string, status: string) => {
    setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status } : o)));
    const { error } = await supabase.from("orders").update({ status }).eq("id", id);
    if (error) {
      toast.error("Could not update the order: " + error.message);
      queryClient.invalidateQueries({ queryKey: ["orders"] });
    } else toast.success(status === "paid" ? "Marked as paid. Stock updated." : "Marked as pending. Stock restored.");
  };

  const remove = async (o: OrderWithItems) => {
    if (!confirm(`Delete the order from ${o.customer_name}? This cannot be undone.`)) return;
    await supabase.from("order_items").delete().eq("order_id", o.id);
    const { data, error } = await supabase.from("orders").delete().eq("id", o.id).select("id");
    if (error) return toast.error("Could not delete the order: " + error.message);
    if (!data?.length) return toast.error(DELETE_BLOCKED_HELP, { duration: 12000 });
    setOrders((prev) => prev.filter((x) => x.id !== o.id));
    setOpenId(null);
    toast.success("Order deleted");
  };

  const open = orders.find((o) => o.id === openId) || null;

  return (
    <div className="mx-auto max-w-[1400px] px-4 pb-10 pt-2 sm:px-6 lg:px-10">
      <PageHero eyebrow="Sales" title="Orders" icon={ShoppingBag}>
        {stats.pending > 0 ? (
          <>
            <span className="font-semibold text-accent">{stats.pending} {stats.pending === 1 ? "order is" : "orders are"}</span> waiting for payment, worth{" "}
            <span className="font-semibold text-white">{money(stats.pendingAmount)}</span>.
          </>
        ) : (
          "All caught up: no orders are waiting for payment."
        )}
      </PageHero>

      <StatGrid>
        <StatCard label="Total orders" value={orders.length.toLocaleString()} hint="All time" icon={ShoppingBag} tone="navy" loading={isLoading} />
        <StatCard label="Awaiting payment" value={stats.pending.toLocaleString()} hint={money(stats.pendingAmount)} icon={Clock} tone="amber" loading={isLoading} />
        <StatCard label="Paid orders" value={stats.paid.toLocaleString()} hint={`${stats.items.toLocaleString()} items sold`} icon={CheckCircle2} tone="green" loading={isLoading} />
        <StatCard label="Revenue" value={money(stats.revenue)} hint={`Avg ${money(stats.avg)} per order`} icon={Wallet} tone="gold" loading={isLoading} />
      </StatGrid>

      <Toolbar>
        <FilterChips
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: "All", count: orders.length },
            { value: "pending", label: "Pending", count: stats.pending, dot: "bg-amber-500" },
            { value: "paid", label: "Paid", count: stats.paid, dot: "bg-emerald-500" },
          ]}
        />
        <SearchInput value={search} onChange={setSearch} placeholder="Search customer, phone, product…" />
      </Toolbar>

      {isLoading ? (
        <div className="space-y-3">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="skeleton h-[76px] w-full !rounded-2xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title={orders.length ? "No orders match" : "No orders yet"}
          text={orders.length ? "Try another search or filter." : "Orders placed on your store will show up here instantly."}
        />
      ) : (
        <div className="card overflow-hidden !rounded-3xl">
          <div className="hidden grid-cols-[minmax(0,2fr)_minmax(0,2fr)_120px_140px_110px_32px] gap-4 border-b border-line-soft bg-sand/60 px-6 py-3 text-[11px] font-semibold uppercase tracking-widest text-slate-400 lg:grid">
            <span>Customer</span>
            <span>Items</span>
            <span>Date</span>
            <span className="text-right">Total</span>
            <span>Status</span>
            <span />
          </div>
          <ul className="divide-y divide-line-soft">
            {filtered.map((o) => {
              const qty = o.items.reduce((n, i) => n + (i.quantity || 0), 0);
              return (
                <li key={o.id}>
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => setOpenId(o.id)}
                    onKeyDown={(e) => e.key === "Enter" && setOpenId(o.id)}
                    className="group grid cursor-pointer grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 px-4 py-4 transition-colors hover:bg-sand/60 sm:px-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,2fr)_120px_140px_110px_32px]"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sand-strong text-xs font-bold text-slate-600">
                        {initials(o.customer_name)}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-slate-900">{o.customer_name}</span>
                        <span className="block truncate text-xs text-slate-500">{o.phone}</span>
                      </span>
                    </div>

                    <div className="hidden min-w-0 items-center gap-2 lg:flex">
                      <div className="flex -space-x-2">
                        {o.items.slice(0, 3).map((i) =>
                          i.product_image ? (
                            <img key={i.id} src={i.product_image} alt="" className="h-8 w-8 rounded-lg object-cover ring-2 ring-card" />
                          ) : (
                            <span key={i.id} className="flex h-8 w-8 items-center justify-center rounded-lg bg-sand-strong ring-2 ring-card">
                              <Package className="h-3.5 w-3.5 text-slate-400" />
                            </span>
                          ),
                        )}
                      </div>
                      <span className="truncate text-sm text-slate-600">
                        {o.items[0]?.product_name ?? "No items"}
                        {o.items.length > 1 && <span className="text-slate-400"> +{o.items.length - 1} more</span>}
                      </span>
                    </div>

                    <span className="hidden text-sm text-slate-500 lg:block" title={fullDate(o.created_at)}>
                      {timeAgo(o.created_at)}
                    </span>

                    <span className="text-right text-sm font-bold text-slate-900">
                      {Number(o.total_amount).toLocaleString()} <span className="font-normal text-slate-400">RWF</span>
                      <span className="block text-xs font-normal text-slate-400 lg:hidden">
                        {qty} {qty === 1 ? "item" : "items"} · {timeAgo(o.created_at)}
                      </span>
                    </span>

                    <div className="col-span-2 flex items-center justify-between lg:col-span-1" onClick={(e) => e.stopPropagation()}>
                      <StatusSelect value={o.status} options={STATUS} onChange={(s) => changeStatus(o.id, s)} />
                      <button
                        type="button"
                        onClick={() => setOpenId(o.id)}
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-[#25D366]/10 text-[#1EBE5A] transition-colors hover:bg-[#25D366] hover:text-white lg:hidden"
                        aria-label={`Reply to ${o.customer_name} on WhatsApp`}
                      >
                        <WhatsAppIcon className="h-4 w-4" />
                      </button>
                    </div>

                    <ChevronRight className="hidden h-4 w-4 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-accent lg:block" />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <SidePanel
        open={!!open}
        onClose={() => setOpenId(null)}
        title={open?.customer_name}
        subtitle={open && <>Order #{open.id.slice(0, 8).toUpperCase()} · {fullDate(open.created_at)}</>}
        footer={
          open && (
            <>
              <a href={`tel:${open.phone}`} className="btn-secondary flex-1">
                <Phone className="h-4 w-4" /> Call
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
            <div className="flex items-center justify-between rounded-2xl bg-navy p-5 text-white">
              <div>
                <p className="text-xs text-slate-400">Order total</p>
                <p className="mt-0.5 text-2xl font-bold tracking-tight">{money(Number(open.total_amount))}</p>
              </div>
              <StatusSelect value={open.status} options={STATUS} onChange={(s) => changeStatus(open.id, s)} className="bg-white" />
            </div>

            <WhatsAppReply phone={open.phone} name={open.customer_name} templates={orderTemplates(open)} />

            <div className="grid gap-3 sm:grid-cols-2">
              <Info icon={Phone} label="Phone" value={open.phone} />
              <Info icon={CreditCard} label="Payment" value={open.payment_method || "Not set"} />
              <div className="sm:col-span-2">
                <Info icon={MapPin} label="Delivery address" value={open.address || "Not given"} />
              </div>
            </div>

            <div>
              <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-widest text-slate-400">
                Items ({open.items.reduce((n, i) => n + (i.quantity || 0), 0)})
              </h3>
              <ul className="space-y-2.5">
                {open.items.length === 0 && <li className="text-sm text-slate-400">No items found for this order.</li>}
                {open.items.map((i) => (
                  <li key={i.id} className="flex items-center gap-3 rounded-2xl border border-line-soft bg-card p-3">
                    {i.product_image ? (
                      <img src={i.product_image} alt="" className="h-16 w-14 rounded-xl object-cover" />
                    ) : (
                      <span className="flex h-16 w-14 items-center justify-center rounded-xl bg-sand-strong text-slate-400">
                        <Package className="h-5 w-5" />
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900">{i.product_name}</p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5 text-[11px]">
                        {i.size && <span className="rounded-md bg-sand-strong px-2 py-0.5 text-slate-600">Size {i.size}</span>}
                        {i.color && <span className="rounded-md bg-sand-strong px-2 py-0.5 text-slate-600">{i.color}</span>}
                        <span className="rounded-md bg-sand-strong px-2 py-0.5 text-slate-600">× {i.quantity}</span>
                      </div>
                    </div>
                    <p className="text-sm font-bold text-slate-900">{(Number(i.price) * (i.quantity || 0)).toLocaleString()}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </SidePanel>
    </div>
  );
}

/** Ready-made WhatsApp replies filled in with this order's details. */
function orderTemplates(o: OrderWithItems): ReplyTemplate[] {
  const first = (o.customer_name || "").split(" ")[0] || "there";
  const total = `${Number(o.total_amount).toLocaleString()} RWF`;
  const ref = `#${o.id.slice(0, 8).toUpperCase()}`;
  const items = o.items.map((i) => `• ${i.product_name}${i.size ? ` (${i.size})` : ""} × ${i.quantity}`).join("\n");
  return [
    {
      label: "Order received",
      text: `Hello ${first}! 👋 Thank you for shopping at Nish RW.\n\nWe've received your order ${ref}:\n${items}\n\nTotal: ${total}. We'll keep you updated here on WhatsApp.`,
    },
    {
      label: "Ask for payment",
      text: `Hello ${first}, this is Nish RW about your order ${ref} (${total}).\n\nPlease complete your payment${o.payment_method ? ` by ${o.payment_method}` : ""} so we can prepare it. Send us a screenshot here once it's done. Thank you!`,
    },
    {
      label: "Payment received",
      text: `Hello ${first}! ✅ We've received your payment of ${total} for order ${ref}. We're preparing it now and will tell you when it's on the way.`,
    },
    {
      label: "Out for delivery",
      text: `Hello ${first}! 🚚 Your Nish RW order ${ref} is on its way${o.address ? ` to ${o.address}` : ""}. Please keep your phone nearby so the rider can reach you.`,
    },
    {
      label: "Delivered, thanks",
      text: `Hello ${first}, we hope you love your new pieces from Nish RW! 💛 Thank you for your order. If anything isn't right, just reply here.`,
    },
    {
      label: "Item unavailable",
      text: `Hello ${first}, this is Nish RW about your order ${ref}. Unfortunately one of the items is no longer available. Would you like a different size or colour, or a similar item instead?`,
    },
  ];
}

function Info({ icon: Icon, label, value }: { icon: typeof Phone; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-line-soft bg-card p-3.5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sand-strong text-slate-500">
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{label}</p>
        <p className="mt-0.5 break-words text-sm font-medium text-slate-800">{value}</p>
      </div>
    </div>
  );
}
