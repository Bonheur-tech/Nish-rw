import { Wallet, TrendingUp, ShoppingBag, Clock } from "lucide-react";

export function KPICards({
  totalOrders,
  totalRevenue,
  pendingAmount,
}: {
  totalOrders: number;
  totalRevenue: number;
  pendingAmount: number;
}) {
  const cards = [
    {
      title: "Total Revenue",
      value: `${totalRevenue.toLocaleString()} RWF`,
      note: "Paid orders",
      icon: Wallet,
      NoteIcon: TrendingUp,
      iconBg: "bg-blue-50 text-blue-600",
      noteColor: "text-emerald-600 bg-emerald-50",
    },
    {
      title: "Pending Amount",
      value: `${pendingAmount.toLocaleString()} RWF`,
      note: "Awaiting payment",
      icon: Clock,
      NoteIcon: Clock,
      iconBg: "bg-amber-50 text-amber-600",
      noteColor: "text-amber-700 bg-amber-50",
    },
    {
      title: "Total Orders",
      value: totalOrders.toLocaleString(),
      note: "All time",
      icon: ShoppingBag,
      NoteIcon: TrendingUp,
      iconBg: "bg-indigo-50 text-indigo-600",
      noteColor: "text-emerald-600 bg-emerald-50",
    },
  ];

  return (
    <div className="mb-6 grid grid-cols-1 gap-6 md:grid-cols-3">
      {cards.map((c) => {
        const Icon = c.icon;
        const NoteIcon = c.NoteIcon;
        return (
          <div
            key={c.title}
            className="group rounded-2xl border border-[#E4DED5]/80 bg-[#FAF8F5] p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">{c.title}</p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{c.value}</h2>
              </div>
              <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${c.iconBg}`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
            <div className={`mt-4 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${c.noteColor}`}>
              <NoteIcon className="h-3 w-3" /> {c.note}
            </div>
          </div>
        );
      })}
    </div>
  );
}