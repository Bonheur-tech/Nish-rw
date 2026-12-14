import { useMemo } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LabelList, Cell } from "recharts";
import { useProducts } from "@/hooks/useProducts";

// Brand palette: gold, ink and warm neutrals.
const COLORS = ["#C6A87C", "#0F172A", "#A88B5E", "#475569", "#D9C29F", "#1E293B", "#8C7350", "#94A3B8"];

const VerticalLabel = (props: any) => {
  const { x, y, width, height, value } = props;
  if (height < 40) return null; // hide label when the bar is too short to fit it
  return (
    <text
      x={x + width / 2}
      y={y + height / 2}
      fill="#fff"
      textAnchor="middle"
      dominantBaseline="middle"
      transform={`rotate(-90, ${x + width / 2}, ${y + height / 2})`}
      fontSize={12}
      fontWeight={600}
    >
      {value}
    </text>
  );
};

export function CategoryBarChart() {
  const { products } = useProducts();
  const data = useMemo(() => {
    const counts = new Map<string, number>();
    products.forEach((p) => counts.set(p.category, (counts.get(p.category) || 0) + 1));
    return [...counts].map(([name, count]) => ({ name, count }));
  }, [products]);

  return (
    <div className="card h-full min-w-0 p-5 sm:p-6">
      <div className="mb-6">
        <h3 className="font-semibold tracking-tight text-slate-900">Products by Category</h3>
        <p className="mt-0.5 text-xs text-slate-400">Inventory distribution across your store</p>
      </div>
      <div className="h-[250px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={false} />
            <YAxis axisLine={false} tickLine={false} allowDecimals={false} tick={{ fill: "#94a3b8", fontSize: 12 }} />
            <Tooltip
              cursor={{ fill: "#f8fafc" }}
              contentStyle={{
                borderRadius: "12px",
                border: "1px solid #e2e8f0",
                boxShadow: "0 8px 24px rgba(15,23,42,0.08)",
                fontSize: 12,
              }}
            />
            <Bar dataKey="count" radius={[8, 8, 0, 0]} barSize={40}>
              {data.map((_, i) => (
                <Cell key={i} fill={COLORS[i % COLORS.length]} />
              ))}
              <LabelList dataKey="name" content={<VerticalLabel />} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}