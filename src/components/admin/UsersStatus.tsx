import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";

export function UsersStatus({ totalOrders, pendingOrders }: { totalOrders: number; pendingOrders: number }) {
  const active = Math.max(totalOrders - pendingOrders, 0);

  const usersData = [
    { name: "Completed", value: active, color: "#3b82f6" },
    { name: "Pending", value: pendingOrders, color: "#bfdbfe" },
  ];

  const chartData = totalOrders > 0 ? usersData.filter((d) => d.value > 0) : [{ name: "Empty", value: 1, color: "#e2e8f0" }];
  const percentage = totalOrders > 0 ? Math.round((active / totalOrders) * 100) : 0;

  return (
    <div className="flex h-full flex-col rounded-2xl border border-[#E4DED5]/80 bg-[#FAF8F5] p-6 shadow-sm">
      <div className="mb-4">
        <h3 className="font-semibold tracking-tight text-slate-900">Orders Status</h3>
        <p className="mt-0.5 text-xs text-slate-400">Completed vs pending orders</p>
      </div>

      <div className="relative flex min-h-[200px] flex-1 flex-col items-center justify-center">
        <ResponsiveContainer width="100%" height={200}>
          <PieChart>
            <Pie
              data={chartData}
              innerRadius={62}
              outerRadius={82}
              paddingAngle={chartData.length > 1 ? 4 : 0}
              cornerRadius={6}
              dataKey="value"
              stroke="none"
            >
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-bold tracking-tight text-slate-900">{percentage}%</span>
          <span className="text-[11px] font-medium uppercase tracking-widest text-slate-400">Completed</span>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        {usersData.map((d) => (
          <div key={d.name} className="rounded-xl bg-[#F4F1EC] px-3 py-2.5">
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: d.color }} />
              {d.name}
            </div>
            <p className="mt-1 text-lg font-bold text-slate-900">{d.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}