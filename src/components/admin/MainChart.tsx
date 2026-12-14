import { useMemo } from "react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { TrendingUp } from "lucide-react";

export function MainChart({ orders, totalRevenue }: { orders: { created_at: string; total_amount: number }[]; totalRevenue: number }) {
  // Sum order value per day, oldest first.
  const data = useMemo(() => {
    const grouped = new Map<string, number>();
    [...orders]
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .forEach((o) => {
        const day = new Date(o.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" });
        grouped.set(day, (grouped.get(day) || 0) + Number(o.total_amount));
      });
    const rows = [...grouped].map(([name, value]) => ({ name, value }));
    return rows.length ? rows : [{ name: "Today", value: 0 }];
  }, [orders]);

  return (
    <div className="card min-w-0 p-5 sm:p-6 xl:col-span-2">
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h3 className="font-semibold tracking-tight text-slate-900">Sales Overview</h3>
          <p className="mt-0.5 text-xs text-slate-400">Order value per day</p>
          <div className="mt-3 flex items-end gap-3">
            <h2 className="text-2xl font-bold sm:text-3xl tracking-tight text-slate-900">
              {totalRevenue.toLocaleString()} <span className="text-base font-medium text-slate-400">RWF</span>
            </h2>
            <span className="mb-1 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-600">
              <TrendingUp className="h-3 w-3" /> Live
            </span>
          </div>
        </div>
        <span className="rounded-full border border-line bg-sand px-3 py-1 text-xs font-medium text-slate-600">
          Revenue
        </span>
      </div>

      <div className="h-[250px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
            <defs>
              <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#C6A87C" stopOpacity={0.25} />
                <stop offset="95%" stopColor="#C6A87C" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#ECE7DF" />
            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: "#94a3b8", fontSize: 12 }} dy={10} />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#94a3b8", fontSize: 12 }}
              tickFormatter={(v) => (v >= 1000 ? `${v / 1000}K` : `${v}`)}
            />
            <Tooltip
              formatter={(v: any) => [`${Number(v).toLocaleString()} RWF`, "Sales"]}
              contentStyle={{
                borderRadius: "12px",
                border: "1px solid #E4DED5",
                boxShadow: "0 8px 24px rgba(15,23,42,0.08)",
                fontSize: 12,
              }}
            />
            <Area
              type="monotone"
              dataKey="value"
              stroke="#C6A87C"
              strokeWidth={2.5}
              fillOpacity={1}
              fill="url(#colorSales)"
              activeDot={{ r: 6, fill: "#0F172A", stroke: "#fff", strokeWidth: 3 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}