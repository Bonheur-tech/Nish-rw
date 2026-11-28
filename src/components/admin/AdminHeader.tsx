import { Bell } from "lucide-react";
import { Link } from "react-router-dom";
import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { NotificationDrawer } from "./NotificationDrawer";
import { AdminSearch } from "./AdminSearch";

export function AdminHeader() {
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);

  const fetchNotifications = async () => {
    const { data } = await supabase
      .from("notifications")
      .select("*")
      .order("created_at", { ascending: false });
    if (data) setNotifications(data);
  };

  useEffect(() => {
    fetchNotifications();
    const subscription = supabase
      .channel("public:notifications")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "notifications" },
        (payload) => {
          setNotifications((prev) => [payload.new, ...prev]);
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(subscription);
    };
  }, []);

  const count = notifications.length;

  return (
    <>
      <header className="fixed top-0 left-0 right-0 h-20 z-50 flex items-center gap-4 px-4 md:px-8 bg-[#FAF8F5]/80 backdrop-blur-xl border-b border-[#E4DED5]/70 shadow-[0_1px_12px_rgba(15,23,42,0.04)]">
        {/* Brand */}
        <Link to="/" className="lg:w-56 shrink-0 flex items-center gap-2.5 group">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white text-sm font-black tracking-tight shadow-md shadow-slate-900/20 transition-transform group-hover:scale-105">
            N
          </span>
          <span className="font-extrabold text-xl tracking-tight text-slate-900 transition-colors group-hover:text-slate-600">
            Nish<span className="text-blue-600"> RW</span>
          </span>
        </Link>

        {/* Search */}
        <div className="flex-1 flex justify-center min-w-0">
          <div className="w-full max-w-xl">
            <AdminSearch />
          </div>
        </div>

        {/* Actions */}
        <div className="lg:w-56 shrink-0 flex justify-end items-center gap-3">
          <button
            onClick={() => setIsNotifOpen(true)}
            aria-label="Open notifications"
            className="relative flex h-11 w-11 items-center justify-center rounded-full border border-[#E4DED5] bg-[#FAF8F5] text-slate-600 shadow-sm transition-all hover:border-slate-300 hover:bg-[#F4F1EC] hover:text-slate-900 hover:shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
          >
            <Bell className="h-5 w-5" />
            {count > 0 && (
              <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white ring-2 ring-[#FAF8F5]">
                {count > 9 ? "9+" : count}
              </span>
            )}
          </button>
        </div>
      </header>

      <NotificationDrawer
        isOpen={isNotifOpen}
        onClose={() => setIsNotifOpen(false)}
        notifications={notifications}
        onRefresh={fetchNotifications}
      />
    </>
  );
}