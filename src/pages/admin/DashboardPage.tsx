import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, LabelList, Line, LineChart, RadialBar, RadialBarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Gauge, ImageOff, Settings2, TrendingDown, TrendingUp } from "lucide-react";
import { BusinessStatusModal } from "@/components/admin/BusinessStatus";
import { CategoryBar } from "@/components/admin/CategoryBar";
import { ProductManager } from "@/components/admin/ProductManager";
import { DataTable } from "@/components/admin/DataTable";
import { useOrders, type OrderWithItems } from "@/hooks/useAdminData";
import { useProducts } from "@/hooks/useProducts";

const PAID = ["paid", "shipped", "delivered"];
const DAY = 86_400_000;

// Nish RW palette
const GOLD = "#C6A87C";
const GOLD_DARK = "#A88B5E";
const NAVY = "#1C2733";
const SAND = "#D9C29F";

const money = (n: number) => n.toLocaleString();
const compact = (n: number) => (n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : n >= 1000 ? `${(n / 1000).toFixed(1)}K` : `${n}`);
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

export function AdminDashboardPage() {
  const { orders, isLoading } = useOrders();
  const [activeCategory, setActiveCategory] = useState("All");
  const [statusOpen, setStatusOpen] = useState(false);

  return (
    <div className="mx-auto max-w-[1400px] px-4 pb-10 pt-2 sm:px-6 lg:px-10">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <WelcomeBanner orders={orders} onStatus={() => setStatusOpen(true)} />
        <ProductSpotlight />
      </div>

      <Kpis orders={orders} loading={isLoading} />

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <StatusRadial orders={orders} />
        <MonthlySales orders={orders} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="min-w-0 xl:col-span-2">
          <DataTable orders={orders} />
        </div>
        <TopCategories onPick={setActiveCategory} />
      </div>

      <section id="products" className="mt-10 scroll-mt-24">
        <div className="mb-4">
          <h2 className="font-sans text-xl font-bold tracking-tight text-slate-900">Products</h2>
          <p className="mt-0.5 text-sm text-slate-500">Filter by category, add or edit items</p>
        </div>
        <CategoryBar activeCategory={activeCategory} onSelectCategory={setActiveCategory} />
        <ProductManager category={activeCategory} />
      </section>

      <BusinessStatusModal open={statusOpen} onClose={() => setStatusOpen(false)} />
    </div>
  );
}

/* ------------------------------------------------------------------ */

function WelcomeBanner({ orders, onStatus }: { orders: OrderWithItems[]; onStatus: () => void }) {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const prevStart = new Date(now.getFullYear(), now.getMonth() - 1, 1).getTime();
  const paid = orders.filter((o) => PAID.includes(o.status));
  const sum = (from: number, to: number) =>
    paid.filter((o) => {
      const t = new Date(o.created_at).getTime();
      return t >= from && t < to;
    }).reduce((s, o) => s + Number(o.total_amount), 0);
  const thisMonth = sum(monthStart, Infinity);
  const lastMonth = sum(prevStart, monthStart);
  const change = lastMonth > 0 ? Math.round(((thisMonth - lastMonth) / lastMonth) * 100) : null;
  const hour = now.getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return (
    <div className="relative overflow-hidden rounded-3xl bg-navy p-7 text-white shadow-[var(--shadow-lift)] sm:p-10 lg:col-span-2">
      {/* soft gold glow */}
      <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-accent/25 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-accent/10 blur-3xl" />

      <div className="relative flex items-center gap-6">
        <div className="max-w-md flex-1">
          <h2 className="font-sans text-2xl font-bold leading-snug tracking-tight sm:text-[28px]">
            {greeting} 👋
            <br />
            Nish Rw Admin
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            You've earned <span className="font-semibold text-accent">{money(thisMonth)} RWF</span> this month
            {change !== null && (
              <>
                , {change >= 0 ? "up" : "down"} <span className="font-semibold text-white">{Math.abs(change)}%</span> on last month
              </>
            )}
            .
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button onClick={onStatus} className="btn-accent !px-5">
              <Gauge className="h-4 w-4" /> Status
            </button>
            <Link to="/admin/manage" className="btn !px-5 border border-white/20 bg-white/10 text-white backdrop-blur hover:bg-white/20">
              <Settings2 className="h-4 w-4" /> Manage
            </Link>
          </div>
        </div>

        {/* Decorative growth bars */}
        <div className="hidden h-36 items-end gap-3 pr-4 sm:flex" aria-hidden>
          {[45, 70, 55, 100].map((h, i) => (
            <div
              key={i}
              className="w-7 rounded-t-lg bg-gradient-to-t from-accent/10 to-accent shadow-lg shadow-accent/20"
              style={{ height: `${h}%`, opacity: 0.45 + i * 0.18 }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function ProductSpotlight() {
  const { products, loading } = useProducts();
  const featured = useMemo(() => {
    const picks = products.filter((p) => p.featured || p.best_seller);
    const list = picks.length ? picks : [...products].sort((a, b) => (b.created_at || "").localeCompare(a.created_at || ""));
    return list.slice(0, 4);
  }, [products]);
  const [index, setIndex] = useState(0);
  const paused = useRef(false);

  useEffect(() => {
    if (featured.length < 2) return;
    const t = setInterval(() => !paused.current && setIndex((i) => (i + 1) % featured.length), 5000);
    return () => clearInterval(t);
  }, [featured.length]);

  if (loading) return <div className="skeleton min-h-[260px] !rounded-3xl" />;
  const p = featured[index % Math.max(featured.length, 1)];

  return (
    <div
      className="relative min-h-[260px] overflow-hidden rounded-3xl bg-navy shadow-[var(--shadow-lift)]"
      onMouseEnter={() => (paused.current = true)}
      onMouseLeave={() => (paused.current = false)}
    >
      {p?.images?.[0] ? (
        <img key={p.id} src={p.images[0]} alt="" className="absolute inset-0 h-full w-full animate-fade-in object-cover" />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center text-slate-500">
          <ImageOff className="h-10 w-10" />
        </div>
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/50 to-transparent" />

      <div className="relative flex h-full min-h-[260px] flex-col justify-end p-6 text-white">
        {p ? (
          <>
            <p className="text-[11px] font-bold uppercase tracking-widest text-accent">
              {p.featured ? "Featured" : p.best_seller ? "Best seller" : "New"} · {p.category}
            </p>
            <h3 className="mt-1 line-clamp-2 font-sans text-xl font-bold">{p.name}</h3>
            <p className="mt-0.5 text-sm text-slate-300">{money(Number(p.price))} RWF</p>
            <div className="mt-4 flex items-center justify-between">
              <Link to={`/admin/product/${p.id}`} className="btn-accent !px-4 !py-2 text-xs">
                Edit product
              </Link>
              {featured.length > 1 && (
                <div className="flex gap-1.5">
                  {featured.map((f, i) => (
                    <button
                      key={f.id}
                      onClick={() => setIndex(i)}
                      aria-label={`Show ${f.name}`}
                      className={`h-1.5 rounded-full transition-all ${i === index ? "w-5 bg-accent" : "w-1.5 bg-white/40 hover:bg-white/70"}`}
                    />
                  ))}
                </div>
              )}
            </div>
          </>
        ) : (
          <>
            <h3 className="font-sans text-xl font-bold">No products yet</h3>
            <a href="#products" className="btn-accent mt-4 w-fit !px-4 !py-2 text-xs">
              Add a product
            </a>
          </>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function Kpis({ orders, loading }: { orders: OrderWithItems[]; loading: boolean }) {
  const cards = useMemo(() => {
    const today = startOfDay(new Date());
    // 14 daily buckets: [0..6] previous week, [7..13] this week
    const buckets = Array.from({ length: 14 }, () => ({ sold: 0, revenue: 0, orders: 0 }));
    let totalSold = 0;
    let totalRevenue = 0;
    orders.forEach((o) => {
      const paid = PAID.includes(o.status);
      const qty = o.items.reduce((n, it) => n + (it.quantity || 0), 0);
      if (paid) {
        totalSold += qty;
        totalRevenue += Number(o.total_amount);
      }
      const ago = Math.round((today - startOfDay(new Date(o.created_at))) / DAY);
      if (ago < 0 || ago > 13) return;
      const b = buckets[13 - ago];
      b.orders += 1;
      if (paid) {
        b.sold += qty;
        b.revenue += Number(o.total_amount);
      }
    });
    const trend = (key: "sold" | "revenue" | "orders") => {
      const prev = buckets.slice(0, 7).reduce((s, b) => s + b[key], 0);
      const cur = buckets.slice(7).reduce((s, b) => s + b[key], 0);
      return prev === 0 ? (cur > 0 ? 100 : 0) : Math.round(((cur - prev) / prev) * 100);
    };
    const series = (key: "sold" | "revenue" | "orders") => buckets.slice(7).map((b, i) => ({ i, v: b[key] }));
    return [
      { title: "Products sold", value: money(totalSold), trend: trend("sold"), data: series("sold"), color: GOLD },
      { title: "Total revenue", value: `${money(totalRevenue)} RWF`, trend: trend("revenue"), data: series("revenue"), color: NAVY },
      { title: "Total orders", value: money(orders.length), trend: trend("orders"), data: series("orders"), color: GOLD_DARK },
    ];
  }, [orders]);

  return (
    <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {cards.map((c) => {
        const up = c.trend >= 0;
        return (
          <div key={c.title} className="card flex items-center gap-4 !rounded-3xl p-6">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-700">{c.title}</p>
              {loading ? (
                <div className="skeleton mt-3 h-8 w-28" />
              ) : (
                <p className="mt-3 truncate text-[28px] font-bold leading-none tracking-tight text-slate-900">{c.value}</p>
              )}
              <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
                <span className={`flex h-6 w-6 items-center justify-center rounded-full ${up ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-500"}`}>
                  {up ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
                </span>
                <span className="font-semibold text-slate-900">
                  {up ? "+" : ""}
                  {c.trend}%
                </span>
                last 7 days
              </p>
            </div>
            <div className="h-14 w-24 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={c.data}>
                  <Line type="monotone" dataKey="v" stroke={c.color} strokeWidth={2.5} dot={false} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */

const STATUS_COLORS: Record<string, string> = {
  pending: SAND,
  paid: GOLD,
  shipped: GOLD_DARK,
  delivered: NAVY,
  cancelled: "#EF4444",
};

function StatusRadial({ orders }: { orders: OrderWithItems[] }) {
  const rows = useMemo(() => {
    const counts: Record<string, number> = {};
    orders.forEach((o) => (counts[o.status] = (counts[o.status] || 0) + 1));
    return Object.entries(counts)
      .sort((a, b) => a[1] - b[1])
      .map(([name, value]) => ({ name, value, fill: STATUS_COLORS[name] || "#94A3B8" }));
  }, [orders]);

  return (
    <div className="card flex flex-col !rounded-3xl p-6">
      <h3 className="font-sans text-lg font-bold tracking-tight text-slate-900">Orders by status</h3>
      <div className="relative mx-auto mt-2 h-[240px] w-full max-w-[280px]">
        <ResponsiveContainer width="100%" height="100%">
          <RadialBarChart innerRadius="38%" outerRadius="100%" data={rows.length ? rows : [{ name: "none", value: 1, fill: "#ECE7DF" }]} startAngle={90} endAngle={-270} barSize={14}>
            <RadialBar dataKey="value" cornerRadius={10} background={{ fill: "#F4F1EC" }} />
            <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #E4DED5", fontSize: 12 }} />
          </RadialBarChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xs text-slate-500">Total</span>
          <span className="text-2xl font-bold text-slate-900">{money(orders.length)}</span>
        </div>
      </div>
      <ul className="mt-auto flex flex-wrap justify-center gap-x-4 gap-y-2 border-t border-dashed border-line pt-4">
        {[...rows].reverse().map((r) => (
          <li key={r.name} className="flex items-center gap-1.5 text-xs capitalize text-slate-600">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: r.fill }} />
            {r.name} <span className="font-semibold text-slate-900">{r.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function MonthlySales({ orders }: { orders: OrderWithItems[] }) {
  const { data, income, pending, change } = useMemo(() => {
    const now = new Date();
    const months = Array.from({ length: 12 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - 11 + i, 1);
      return { key: `${d.getFullYear()}-${d.getMonth()}`, name: d.toLocaleDateString("en-US", { month: "short" }), income: 0, pending: 0 };
    });
    const byKey = new Map(months.map((m) => [m.key, m]));
    orders.forEach((o) => {
      const d = new Date(o.created_at);
      const m = byKey.get(`${d.getFullYear()}-${d.getMonth()}`);
      if (!m) return;
      if (PAID.includes(o.status)) m.income += Number(o.total_amount);
      else if (o.status === "pending") m.pending += Number(o.total_amount);
    });
    const income = months.reduce((s, m) => s + m.income, 0);
    const pending = months.reduce((s, m) => s + m.pending, 0);
    const half = (a: number, b: number) => months.slice(a, b).reduce((s, m) => s + m.income, 0);
    const prev = half(0, 6);
    const cur = half(6, 12);
    const change = prev > 0 ? Math.round(((cur - prev) / prev) * 100) : null;
    return { data: months, income, pending, change };
  }, [orders]);

  return (
    <div className="card min-w-0 !rounded-3xl p-6 lg:col-span-2">
      <h3 className="font-sans text-lg font-bold tracking-tight text-slate-900">Monthly sales</h3>
      <p className="mt-0.5 text-sm text-slate-500">
        {change !== null ? `(${change >= 0 ? "+" : ""}${change}%) than the previous 6 months` : "Last 12 months"}
      </p>

      <div className="mt-5 flex flex-wrap gap-8">
        <Legend color={GOLD} label="Paid income" value={`${compact(income)} RWF`} />
        <Legend color={NAVY} label="Awaiting payment" value={`${compact(pending)} RWF`} />
      </div>

      <div className="mt-4 h-[260px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 8, left: -12, bottom: 0 }}>
            <defs>
              <linearGradient id="gIncome" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={GOLD} stopOpacity={0.35} />
                <stop offset="100%" stopColor={GOLD} stopOpacity={0} />
              </linearGradient>
              <linearGradient id="gPending" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={NAVY} stopOpacity={0.2} />
                <stop offset="100%" stopColor={NAVY} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#ECE7DF" />
            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: "#94a3b8", fontSize: 12 }} dy={8} />
            <YAxis axisLine={false} tickLine={false} tick={{ fill: "#94a3b8", fontSize: 12 }} tickFormatter={compact} />
            <Tooltip
              formatter={(v: any, n: any) => [`${Number(v).toLocaleString()} RWF`, n === "income" ? "Paid income" : "Awaiting payment"]}
              contentStyle={{ borderRadius: 12, border: "1px solid #E4DED5", boxShadow: "0 8px 24px rgba(15,23,42,0.08)", fontSize: 12 }}
            />
            <Area type="monotone" dataKey="income" stroke={GOLD} strokeWidth={2.5} fill="url(#gIncome)" />
            <Area type="monotone" dataKey="pending" stroke={NAVY} strokeWidth={2.5} fill="url(#gPending)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function Legend({ color, label, value }: { color: string; label: string; value: string }) {
  return (
    <div>
      <p className="flex items-center gap-2 text-sm text-slate-600">
        <span className="h-2.5 w-2.5 rounded-full" style={{ background: color }} />
        {label}
      </p>
      <p className="mt-1 text-xl font-bold tracking-tight text-slate-900">{value}</p>
    </div>
  );
}

function TopCategories({ onPick }: { onPick: (name: string) => void }) {
  const { products } = useProducts();
  const [hovered, setHovered] = useState<string | null>(null);
  const rows = useMemo(() => {
    const counts = new Map<string, { count: number; stock: number; low: number }>();
    products.forEach((p) => {
      const c = counts.get(p.category) || { count: 0, stock: 0, low: 0 };
      const stock = Number(p.stock) || 0;
      c.count += 1;
      c.stock += stock;
      if (stock <= 5) c.low += 1;
      counts.set(p.category, c);
    });
    return [...counts].map(([name, v]) => ({ name, ...v })).sort((a, b) => b.count - a.count);
  }, [products]);

  const totalStock = rows.reduce((n, r) => n + r.stock, 0);
  const totalLow = rows.reduce((n, r) => n + r.low, 0);
  const share = (n: number) => (products.length ? Math.round((n / products.length) * 100) : 0);

  const pick = (name: string) => {
    onPick(name);
    document.getElementById("products")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="card @container !rounded-3xl p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-sans text-lg font-bold tracking-tight text-slate-900">Products by category</h3>
          <p className="mt-0.5 text-sm text-slate-500">{rows.length} categories · click one to see its products</p>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="flex h-40 items-center justify-center text-sm text-slate-400">No products yet</div>
      ) : (
        <div className="mt-5 grid gap-6 @2xl:grid-cols-[minmax(0,1fr)_minmax(0,380px)] @2xl:items-center">
          {/* Numbers */}
          <div className="min-w-0">
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: "Products", value: products.length },
                { label: "Units in stock", value: totalStock.toLocaleString() },
                { label: "Low stock", value: totalLow, warn: totalLow > 0 },
              ].map((s) => (
                <div key={s.label} className="rounded-2xl bg-sand px-3 py-2.5">
                  <p className={`text-xl font-bold tracking-tight ${s.warn ? "text-amber-600" : "text-slate-900"}`}>{s.value}</p>
                  <p className="text-[11px] text-slate-500">{s.label}</p>
                </div>
              ))}
            </div>

            <ul className="mt-3 divide-y divide-line-soft">
              {rows.map((r) => (
                <li key={r.name}>
                  <button
                    onClick={() => pick(r.name)}
                    onMouseEnter={() => setHovered(r.name)}
                    onMouseLeave={() => setHovered(null)}
                    className={`flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left transition-colors ${hovered === r.name ? "bg-sand" : ""}`}
                  >
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-sm ${hovered === r.name ? "bg-navy" : "bg-[#A88B5E]"}`} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-slate-800">{r.name}</span>
                      <span className="block text-xs text-slate-500">
                        {r.stock.toLocaleString()} units
                        {r.low > 0 && <span className="text-amber-600"> · {r.low} low</span>}
                      </span>
                    </span>
                    <span className="text-right">
                      <span className="block text-base font-bold text-slate-900">{r.count}</span>
                      <span className="block text-[11px] text-slate-400">{share(r.count)}%</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Chart */}
          <div className="h-[260px] min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rows} margin={{ top: 22, right: 4, left: -24, bottom: 0 }} barCategoryGap="30%" onMouseLeave={() => setHovered(null)}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#ECE7DF" />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  interval={0}
                  tick={{ fill: "#64748b", fontSize: 11 }}
                  tickFormatter={(v: string) => (v.length > 12 ? v.slice(0, 11) + "…" : v)}
                  dy={6}
                />
                <YAxis axisLine={false} tickLine={false} allowDecimals={false} tick={{ fill: "#94a3b8", fontSize: 11 }} />
                <Tooltip
                  cursor={{ fill: "#F4F1EC", radius: 8 }}
                  contentStyle={{ borderRadius: 12, border: "1px solid #E4DED5", boxShadow: "0 8px 24px rgba(15,23,42,0.08)", fontSize: 12 }}
                  labelStyle={{ fontWeight: 700, color: "#0f172a" }}
                  formatter={(v: any, _n: any, item: any) => [`${v} products · ${Number(item?.payload?.stock || 0).toLocaleString()} in stock`, ""]}
                  separator=""
                />
                <Bar
                  dataKey="count"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={40}
                  cursor="pointer"
                  onClick={(d: any) => d?.name && pick(d.name)}
                  onMouseEnter={(d: any) => setHovered(d?.name ?? null)}
                  isAnimationActive={false}
                >
                  {rows.map((r) => (
                    <Cell key={r.name} fill={hovered === r.name ? NAVY : GOLD_DARK} />
                  ))}
                  {/* Selective direct label: only the leading category carries its number. */}
                  <LabelList
                    dataKey="count"
                    content={(props: any) =>
                      props.index === 0 ? (
                        <text x={props.x + props.width / 2} y={props.y - 8} textAnchor="middle" fontSize={12} fontWeight={700} fill="#0f172a">
                          {props.value}
                        </text>
                      ) : null
                    }
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}
