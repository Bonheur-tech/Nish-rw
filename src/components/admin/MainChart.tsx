import { useState, useEffect } from "react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { TrendingUp } from "lucide-react";
import { supabase } from "@/lib/supabase";

export function MainChart({ totalRevenue }: { totalRevenue: number }) {
  const [data, setData] = useState<any[]>([]);

  useEffect(() => {
    async function fetchSalesData() {
      const { data: orders } = await supabase
        .from("orders")
        .select("created_at, total_amount")
        .order("created_at", { ascending: true });

      if (orders) {
        const grouped = orders.reduce((acc: any, order: any) => {
          const date = new Date(order.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" });
          if (!acc[date]) acc[date] = 0;
          acc[date] += Number(order.total_amount);
          return acc;
        }, {});

        const formattedData = Object.keys(grouped).map((date) => ({
          name: date,
          value: grouped[date],
        }));

        if (formattedData.length === 0) {
          formattedData.push({ name: "Today", value: 0 });
        }
        setData(formattedData);
      }
    }
    fetchSalesData();
  }, []);

  return (
    <div className="rounded-2xl border border-[#E4DED5]/80 bg-[#FAF8F5] p-6 shadow-sm xl:col-span-2">
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h3 className="font-semibold tracking-tight text-slate-900">Sales Overview</h3>
          <p className="mt-0.5 text-xs text-slate-400">Order value per day</p>
          <div className="mt-3 flex items-end gap-3">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900">
              {totalRevenue.toLocaleString()} <span className="text-base font-medium text-slate-400">RWF</span>
            </h2>
            <span className="mb-1 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-600">
              <TrendingUp className="h-3 w-3" /> Live
            </span>
          </div>
        </div>
        <span className="rounded-full border border-[#E4DED5] bg-[#F4F1EC] px-3 py-1 text-xs font-medium text-slate-600">
          Revenue
        </span>
      </div>

      <div className="h-[250px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
            <defs>
              <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.25} />
                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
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
                border: "1px solid #e2e8f0",
                boxShadow: "0 8px 24px rgba(15,23,42,0.08)",
                fontSize: 12,
              }}
            />
            <Area
              type="monotone"
              dataKey="value"
              stroke="#3b82f6"
              strokeWidth={2.5}
              fillOpacity={1}
              fill="url(#colorSales)"
              activeDot={{ r: 6, fill: "#1e3a8a", stroke: "#fff", strokeWidth: 3 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}