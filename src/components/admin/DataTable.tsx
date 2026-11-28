import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

const statusStyles: Record<string, { badge: string; dot: string }> = {
  pending: { badge: "bg-amber-50 text-amber-700 ring-amber-600/20", dot: "bg-amber-500" },
  paid: { badge: "bg-blue-50 text-blue-700 ring-blue-600/20", dot: "bg-blue-500" },
};
const defaultStatus = { badge: "bg-emerald-50 text-emerald-700 ring-emerald-600/20", dot: "bg-emerald-500" };

export function DataTable({ orders }: { orders: any[] }) {
  return (
    <div className="rounded-2xl border border-[#E4DED5]/80 bg-[#FAF8F5] p-6 shadow-sm lg:col-span-2">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h3 className="font-semibold tracking-tight text-slate-900">Recent Orders</h3>
          <p className="mt-0.5 text-xs text-slate-400">Latest transactions from your store</p>
        </div>
        <Link
          to="/admin/orders"
          className="group inline-flex items-center gap-1 rounded-full border border-[#E4DED5] px-3 py-1.5 text-xs font-semibold text-slate-600 transition-all hover:border-slate-300 hover:bg-[#F4F1EC] hover:text-slate-900"
        >
          View all
          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-[#ECE7DF] text-[11px] uppercase tracking-widest text-slate-400">
              <th className="w-8 pb-3 font-semibold">#</th>
              <th className="pb-3 font-semibold">Customer</th>
              <th className="pb-3 font-semibold">Status</th>
              <th className="pb-3 text-right font-semibold">Amount</th>
              <th className="pb-3 text-right font-semibold">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0ECE6]">
            {orders.slice(0, 5).map((row, index) => {
              const s = statusStyles[row.status] || defaultStatus;
              return (
                <tr key={row.id} className="transition-colors hover:bg-[#F4F1EC]/60">
                  <td className="py-3.5 text-sm text-slate-400">{index + 1}</td>
                  <td className="py-3.5">
                    <div className="flex items-center gap-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#E9E4DC] text-xs font-bold uppercase text-slate-600">
                        {row.customer_name?.charAt(0) || "?"}
                      </span>
                      <span className="text-sm font-medium text-slate-800">{row.customer_name}</span>
                    </div>
                  </td>
                  <td className="py-3.5">
                    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium capitalize ring-1 ring-inset ${s.badge}`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
                      {row.status}
                    </span>
                  </td>
                  <td className="py-3.5 text-right text-sm font-semibold text-slate-900">
                    {Number(row.total_amount).toLocaleString()} <span className="font-normal text-slate-400">RWF</span>
                  </td>
                  <td className="py-3.5 text-right text-xs text-slate-500">
                    {new Date(row.created_at).toLocaleDateString()}
                  </td>
                </tr>
              );
            })}
            {orders.length === 0 && (
              <tr>
                <td colSpan={5} className="py-10 text-center text-sm text-slate-400">
                  No orders yet
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}