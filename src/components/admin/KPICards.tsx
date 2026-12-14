import { Clock, ShoppingBag, TrendingUp, Wallet } from "lucide-react";

export function KPICards({
  totalOrders,
  totalRevenue,
  pendingAmount,
  loading,
}: {
  totalOrders: number;
  totalRevenue: number;
  pendingAmount: number;
  loading?: boolean;
}) {
  const cards = [
    { title: "Total Revenue", value: `${totalRevenue.toLocaleString()} RWF`, note: "Paid orders", icon: Wallet, iconBg: "bg-ink text-accent", NoteIcon: TrendingUp, noteColor: "text-emerald-700 bg-emerald-50" },
    { title: "Pending Amount", value: `${pendingAmount.toLocaleString()} RWF`, note: "Awaiting payment", icon: Clock, iconBg: "bg-amber-50 text-amber-700", NoteIcon: Clock, noteColor: "text-amber-700 bg-amber-50" },
    { title: "Total Orders", value: totalOrders.toLocaleString(), note: "All time", icon: ShoppingBag, iconBg: "bg-accent/15 text-accent-dark", NoteIcon: TrendingUp, noteColor: "text-slate-600 bg-sand-strong" },
  ];

  return (
    <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 xl:grid-cols-3">
      {cards.map(({ title, value, note, icon: Icon, iconBg, NoteIcon, noteColor }) => (
        <div key={title} className="card group p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-500">{title}</p>
              {loading ? (
                <div className="skeleton mt-3 h-7 w-32" />
              ) : (
                <p className="mt-2 truncate text-2xl font-bold tracking-tight text-slate-900">{value}</p>
              )}
            </div>
            <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconBg}`}>
              <Icon className="h-5 w-5" />
            </div>
          </div>
          <div className={`mt-4 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${noteColor}`}>
            <NoteIcon className="h-3 w-3" /> {note}
          </div>
        </div>
      ))}
    </div>
  );
}
