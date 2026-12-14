import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  CheckCircle2,
  Clock,
  Gauge,
  Inbox,
  PackageX,
  Scissors,
  ShoppingBag,
  TrendingDown,
  TrendingUp,
  Trophy,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { useCustomOrders, useOrders } from "@/hooks/useAdminData";
import { useProducts } from "@/hooks/useProducts";
import { useCategories } from "@/hooks/useCategories";
import { useAdminNotifications } from "@/contexts/AdminNotificationsContext";
import { Modal, money } from "@/components/admin/ui";
import { soldOutOptions } from "@/lib/variants";

const PAID = ["paid", "shipped", "delivered"];
const LOW = 5;

/** Manage page link; opens straight on the category when all the listed products share one. */
const manageUrl = (items: { category: string }[]) => {
  const cats = new Set(items.map((p) => p.category));
  return cats.size === 1 ? `/admin/manage?category=${encodeURIComponent([...cats][0])}` : "/admin/manage";
};

/** The whole business at a glance: what needs action, money, stock, sales, tailoring and customers. */
export function BusinessStatusModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { orders } = useOrders();
  const { orders: custom } = useCustomOrders();
  const { products } = useProducts();
  const { categories } = useCategories();
  const { notifications } = useAdminNotifications();

  const s = useMemo(() => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    const prevMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1).getTime();
    const t = (iso: string) => new Date(iso).getTime();

    const paid = orders.filter((o) => PAID.includes(o.status));
    const pending = orders.filter((o) => o.status === "pending");
    const sum = (list: typeof orders) => list.reduce((n, o) => n + Number(o.total_amount), 0);

    // Inventory
    const soldOut = products.filter((p) => Number(p.stock) <= 0);
    const low = products.filter((p) => Number(p.stock) > 0 && Number(p.stock) <= LOW).sort((a, b) => Number(a.stock) - Number(b.stock));
    // In stock overall, but some colour/size combinations are gone (e.g. "Red · M").
    const partly = products
      .filter((p) => Number(p.stock) > 0)
      .map((p) => ({ p, out: soldOutOptions(p) }))
      .filter((x) => x.out.length > 0)
      .sort((a, b) => b.out.length - a.out.length);
    const units = products.reduce((n, p) => n + Math.max(0, Number(p.stock) || 0), 0);
    const stockValue = products.reduce((n, p) => n + Math.max(0, Number(p.stock) || 0) * Number(p.price), 0);

    // Best sellers from paid orders
    const sold = new Map<string, { name: string; image: string; qty: number; revenue: number }>();
    paid.forEach((o) =>
      o.items.forEach((i) => {
        const cur = sold.get(i.product_id) || { name: i.product_name, image: i.product_image, qty: 0, revenue: 0 };
        cur.qty += i.quantity || 0;
        cur.revenue += (i.quantity || 0) * Number(i.price);
        sold.set(i.product_id, cur);
      }),
    );
    const best = [...sold.values()].sort((a, b) => b.qty - a.qty).slice(0, 5);
    const itemsSold = [...sold.values()].reduce((n, x) => n + x.qty, 0);

    // Customers (by phone)
    const byPhone = new Map<string, number>();
    orders.forEach((o) => {
      const key = (o.phone || "").replace(/\D/g, "").slice(-9);
      if (key) byPhone.set(key, (byPhone.get(key) || 0) + 1);
    });

    const thisMonth = sum(paid.filter((o) => t(o.created_at) >= monthStart));
    const lastMonth = sum(paid.filter((o) => t(o.created_at) >= prevMonthStart && t(o.created_at) < monthStart));
    const messages = notifications.filter((n) => n.type === "message");

    return {
      revenue: sum(paid),
      pendingAmount: sum(pending),
      pendingCount: pending.length,
      paidCount: paid.length,
      avgOrder: paid.length ? sum(paid) / paid.length : 0,
      todayOrders: orders.filter((o) => t(o.created_at) >= today).length,
      thisMonth,
      monthChange: lastMonth > 0 ? Math.round(((thisMonth - lastMonth) / lastMonth) * 100) : null,
      itemsSold,
      soldOut,
      low,
      partly,
      units,
      stockValue,
      inStock: products.length - soldOut.length,
      best,
      customers: byPhone.size,
      repeat: [...byPhone.values()].filter((n) => n > 1).length,
      customNew: custom.filter((c) => c.status === "pending").length,
      customWorkshop: custom.filter((c) => ["confirmed", "in_progress"].includes(c.status)).length,
      customReady: custom.filter((c) => c.status === "ready").length,
      customDone: custom.filter((c) => c.status === "delivered").length,
      customPeople: custom.reduce((n, c) => n + (c.details?.length || 0), 0),
      messagesTotal: messages.length,
      messagesNew: messages.filter((m) => !m.is_read).length,
    };
  }, [orders, custom, products, notifications]);

  const alerts = [
    s.soldOut.length > 0 && { tone: "red", icon: PackageX, text: `${s.soldOut.length} ${s.soldOut.length === 1 ? "product is" : "products are"} sold out`, to: manageUrl(s.soldOut), action: "Restock" },
    s.low.length > 0 && { tone: "amber", icon: AlertTriangle, text: `${s.low.length} ${s.low.length === 1 ? "product is" : "products are"} running low (${LOW} or fewer)`, to: manageUrl(s.low), action: "Restock" },
    s.partly.length > 0 && { tone: "amber", icon: AlertTriangle, text: `${s.partly.length} ${s.partly.length === 1 ? "product has" : "products have"} some colours/sizes sold out`, to: manageUrl(s.partly.map((x) => x.p)), action: "Restock" },
    s.pendingCount > 0 && { tone: "amber", icon: Clock, text: `${s.pendingCount} ${s.pendingCount === 1 ? "order awaits" : "orders await"} payment: ${money(s.pendingAmount)}`, to: "/admin/orders", action: "Follow up" },
    s.customNew > 0 && { tone: "gold", icon: Scissors, text: `${s.customNew} new custom ${s.customNew === 1 ? "request needs" : "requests need"} a reply`, to: "/admin/custom-orders", action: "Reply" },
    s.messagesNew > 0 && { tone: "gold", icon: Inbox, text: `${s.messagesNew} unread ${s.messagesNew === 1 ? "message" : "messages"}`, to: "/admin/messages", action: "Read" },
  ].filter(Boolean) as { tone: string; icon: LucideIcon; text: string; to: string; action: string }[];

  const toneClass: Record<string, string> = {
    red: "border-red-200 bg-red-50 text-red-700",
    amber: "border-amber-200 bg-amber-50 text-amber-800",
    gold: "border-accent/40 bg-accent/10 text-accent-dark",
  };

  return (
    <Modal open={open} onClose={onClose} wide icon={Gauge} title="Business status" subtitle="Everything about Nish RW right now · updates live">
      <div className="space-y-6 p-4 sm:p-6">
        {/* Needs attention */}
        <section>
          <h3 className="mb-3 text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">Needs your attention</h3>
          {alerts.length === 0 ? (
            <p className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">
              <CheckCircle2 className="h-4 w-4" /> All clear: nothing needs action right now.
            </p>
          ) : (
            <ul className="grid gap-2 md:grid-cols-2">
              {alerts.map((a) => (
                <li key={a.text} className={`flex items-center gap-3 rounded-2xl border px-4 py-3 ${toneClass[a.tone]}`}>
                  <a.icon className="h-5 w-5 shrink-0" />
                  <span className="min-w-0 flex-1 text-sm font-semibold">{a.text}</span>
                  <Link to={a.to} onClick={onClose} className="shrink-0 text-xs font-bold underline-offset-4 hover:underline">
                    {a.action} →
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Money */}
        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Kpi icon={Wallet} label="Revenue (paid)" value={money(s.revenue)} hint={`${s.paidCount} paid orders`} dark />
          <Kpi
            icon={s.monthChange !== null && s.monthChange < 0 ? TrendingDown : TrendingUp}
            label="This month"
            value={money(s.thisMonth)}
            hint={s.monthChange === null ? "No sales last month" : `${s.monthChange >= 0 ? "+" : ""}${s.monthChange}% vs last month`}
          />
          <Kpi icon={Clock} label="Awaiting payment" value={money(s.pendingAmount)} hint={`${s.pendingCount} orders`} />
          <Kpi icon={Boxes} label="Stock value" value={money(s.stockValue)} hint={`${s.units.toLocaleString()} units on shelves`} />
        </section>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Inventory */}
          <Panel title="Inventory" icon={Boxes} action={<Link to="/admin/manage" onClick={onClose} className="text-xs font-bold text-accent-dark hover:underline">Manage products →</Link>}>
            <div className="grid grid-cols-4 gap-2">
              <Mini label="Products" value={products.length} />
              <Mini label="In stock" value={s.inStock} tone="green" />
              <Mini label="Low" value={s.low.length} tone={s.low.length ? "amber" : undefined} />
              <Mini label="Sold out" value={s.soldOut.length} tone={s.soldOut.length ? "red" : undefined} />
            </div>
            <ProductList title="Sold out" items={s.soldOut.map((p) => ({ id: p.id, name: p.name, image: p.images?.[0], meta: p.category, badge: "0 left", tone: "red" }))} empty="No sold-out products" />
            <ProductList
              title={`Running low (${LOW} or fewer)`}
              items={s.low.map((p) => ({ id: p.id, name: p.name, image: p.images?.[0], meta: p.category, badge: `${p.stock} left`, tone: "amber" }))}
              empty="Nothing running low"
            />
            <ProductList
              title="Some colours / sizes sold out"
              items={s.partly.map(({ p, out }) => ({ id: p.id, name: p.name, image: p.images?.[0], meta: out.slice(0, 4).join(", ") + (out.length > 4 ? ` +${out.length - 4} more` : ""), badge: `${out.length} out`, tone: "amber" }))}
              empty="Every colour and size is in stock"
            />
          </Panel>

          {/* Sales */}
          <Panel title="Sales" icon={ShoppingBag} action={<Link to="/admin/orders" onClick={onClose} className="text-xs font-bold text-accent-dark hover:underline">All orders →</Link>}>
            <div className="grid grid-cols-4 gap-2">
              <Mini label="Orders" value={orders.length} />
              <Mini label="Today" value={s.todayOrders} />
              <Mini label="Items sold" value={s.itemsSold} />
              <Mini label="Avg order" value={Math.round(s.avgOrder).toLocaleString()} />
            </div>
            <div className="mt-4">
              <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <Trophy className="h-3.5 w-3.5 text-accent-dark" /> Best sellers
              </p>
              {s.best.length === 0 ? (
                <p className="rounded-xl bg-sand px-3 py-3 text-sm text-slate-400">No paid sales yet</p>
              ) : (
                <ol className="space-y-1.5">
                  {s.best.map((b, i) => (
                    <li key={b.name + i} className="flex items-center gap-3 rounded-xl bg-sand/70 px-3 py-2">
                      <span className="w-4 text-xs font-bold text-slate-400">{i + 1}</span>
                      {b.image ? <img src={b.image} alt="" className="h-8 w-8 rounded-lg object-cover" /> : <span className="h-8 w-8 rounded-lg bg-sand-strong" />}
                      <span className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-800">{b.name}</span>
                      <span className="text-right text-xs">
                        <span className="block font-bold text-slate-900">{b.qty} sold</span>
                        <span className="text-slate-400">{b.revenue.toLocaleString()} RWF</span>
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </Panel>

          {/* Tailoring */}
          <Panel title="Custom orders" icon={Scissors} action={<Link to="/admin/custom-orders" onClick={onClose} className="text-xs font-bold text-accent-dark hover:underline">Open →</Link>}>
            <div className="grid grid-cols-4 gap-2">
              <Mini label="New" value={s.customNew} tone={s.customNew ? "amber" : undefined} />
              <Mini label="Sewing" value={s.customWorkshop} />
              <Mini label="Ready" value={s.customReady} tone={s.customReady ? "green" : undefined} />
              <Mini label="Delivered" value={s.customDone} />
            </div>
            <p className="mt-3 text-xs text-slate-500">
              {custom.length} requests in total · {s.customPeople} {s.customPeople === 1 ? "person" : "people"} to dress
            </p>
          </Panel>

          {/* Customers & inbox */}
          <Panel title="Customers & inbox" icon={Users} action={<Link to="/admin/messages" onClick={onClose} className="text-xs font-bold text-accent-dark hover:underline">Messages →</Link>}>
            <div className="grid grid-cols-4 gap-2">
              <Mini label="Customers" value={s.customers} />
              <Mini label="Returning" value={s.repeat} tone={s.repeat ? "green" : undefined} />
              <Mini label="Messages" value={s.messagesTotal} />
              <Mini label="Unread" value={s.messagesNew} tone={s.messagesNew ? "amber" : undefined} />
            </div>
            <p className="mt-3 text-xs text-slate-500">
              {categories.length} categories · customers counted by phone number across all orders
            </p>
          </Panel>
        </div>
      </div>
    </Modal>
  );
}

function Kpi({ icon: Icon, label, value, hint, dark }: { icon: LucideIcon; label: string; value: string; hint: string; dark?: boolean }) {
  return (
    <div className={`rounded-2xl p-4 ${dark ? "bg-navy text-white" : "card"}`}>
      <div className="flex items-center justify-between">
        <p className={`text-xs font-semibold ${dark ? "text-slate-300" : "text-slate-500"}`}>{label}</p>
        <Icon className={`h-4 w-4 ${dark ? "text-accent" : "text-accent-dark"}`} />
      </div>
      <p className={`mt-2 truncate text-lg font-bold tracking-tight sm:text-xl ${dark ? "text-white" : "text-slate-900"}`}>{value}</p>
      <p className={`mt-0.5 truncate text-[11px] ${dark ? "text-slate-400" : "text-slate-500"}`}>{hint}</p>
    </div>
  );
}

function Panel({ title, icon: Icon, action, children }: { title: string; icon: LucideIcon; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="card !rounded-3xl p-4 sm:p-5">
      <div className="mb-4 flex items-center gap-2.5">
        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-navy text-accent">
          <Icon className="h-4 w-4" />
        </span>
        <h3 className="flex-1 font-sans text-base font-bold text-slate-900">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

function Mini({ label, value, tone }: { label: string; value: number | string; tone?: "green" | "amber" | "red" }) {
  const color = tone === "green" ? "text-emerald-600" : tone === "amber" ? "text-amber-600" : tone === "red" ? "text-red-600" : "text-slate-900";
  return (
    <div className="rounded-xl bg-sand px-2.5 py-2 text-center">
      <p className={`text-lg font-bold leading-tight ${color}`}>{value}</p>
      <p className="mt-0.5 truncate text-[10px] font-medium text-slate-500">{label}</p>
    </div>
  );
}

function ProductList({
  title,
  items,
  empty,
}: {
  title: string;
  items: { id: string; name: string; image?: string; meta: string; badge: string; tone: "red" | "amber" }[];
  empty: string;
}) {
  return (
    <div className="mt-4">
      <p className="mb-2 text-xs font-semibold text-slate-500">{title}</p>
      {items.length === 0 ? (
        <p className="rounded-xl bg-sand px-3 py-2.5 text-sm text-slate-400">{empty}</p>
      ) : (
        <ul className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
          {items.map((p) => (
            <li key={p.id}>
              <Link to={`/admin/product/${p.id}`} className="group flex items-center gap-3 rounded-xl bg-sand/70 px-3 py-2 transition-colors hover:bg-sand-strong">
                {p.image ? <img src={p.image} alt="" className="h-8 w-8 rounded-lg object-cover" /> : <span className="h-8 w-8 rounded-lg bg-sand-strong" />}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-slate-800">{p.name}</span>
                  <span className="block text-[11px] text-slate-400">{p.meta}</span>
                </span>
                <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${p.tone === "red" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-800"}`}>{p.badge}</span>
                <ArrowRight className="h-3.5 w-3.5 text-slate-300 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
