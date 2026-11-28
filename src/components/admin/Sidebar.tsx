import { useState } from "react";
import { LayoutDashboard, MessageSquare, Settings, LogOut, ShoppingBag, Loader2 } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";

const navItems = [
  { name: "Dashboard", icon: LayoutDashboard, path: "/admin/dashboard" },
  { name: "Orders", icon: ShoppingBag, path: "/admin/orders" },
  { name: "Messages", icon: MessageSquare, path: "/admin/messages" },
  { name: "Settings", icon: Settings, path: "/admin/settings" },
];

// On short windows everything shrinks so all menu items stay visible
const SHORT = "[@media(max-height:820px)]";

export function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    const { error } = await supabase.auth.signOut();
    setLoggingOut(false);
    if (error) toast.error(error.message);
    else {
      toast.success("Logged out successfully");
      navigate("/admin");
    }
  };

  const isActive = (path: string) =>
    location.pathname === path || location.pathname.startsWith(path + "/");

  return (
    <aside className="fixed bottom-0 left-0 top-20 z-40 hidden w-64 flex-col border-r border-[#E4DED5]/80 bg-[#FAF8F5] lg:flex">
      {/* Profile */}
      <div className={`flex shrink-0 flex-col items-center px-6 pb-6 pt-8 ${SHORT}:pb-3 ${SHORT}:pt-4`}>
        <div className="relative">
          <div className="rounded-full bg-gradient-to-br from-[#E4DED5] via-[#FAF8F5] to-[#E4DED5] p-1 shadow-sm">
            <img
              src="/nish_logo.jpeg"
              alt="Nish Rw"
              className={`h-20 w-20 rounded-full object-cover ring-2 ring-[#FAF8F5] ${SHORT}:h-12 ${SHORT}:w-12`}
            />
          </div>
          <span className="absolute bottom-1 right-1 h-4 w-4 rounded-full border-2 border-[#FAF8F5] bg-emerald-500" />
        </div>
        <h2 className={`mt-4 text-base font-semibold tracking-tight text-slate-900 ${SHORT}:mt-2 ${SHORT}:text-sm`}>
          Nish Rw
        </h2>
        <span className={`mt-1.5 inline-flex items-center rounded-full bg-[#E9E4DC] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-slate-500 ${SHORT}:hidden`}>
          Administrator
        </span>
      </div>

      <div className="mx-6 h-px shrink-0 bg-gradient-to-r from-transparent via-[#E4DED5] to-transparent" />

      {/* Navigation */}
      <nav className={`no-scrollbar flex-1 overflow-y-auto px-4 py-6 ${SHORT}:py-3`}>
        <p className={`mb-3 px-3 text-[11px] font-semibold uppercase tracking-widest text-slate-400 ${SHORT}:hidden`}>
          Menu
        </p>
        <ul className="space-y-1">
          {navItems.map((item) => {
            const active = isActive(item.path);
            const Icon = item.icon;
            return (
              <li key={item.name}>
                <Link
                  to={item.path}
                  className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 ${SHORT}:py-1.5 ${
                    active
                      ? "bg-slate-900 text-white shadow-lg shadow-slate-900/15"
                      : "text-slate-600 hover:bg-[#F4F1EC] hover:text-slate-900"
                  }`}
                >
                  <span
                    className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                      active
                        ? "bg-white/10 text-white"
                        : "bg-[#E9E4DC] text-slate-500 group-hover:bg-[#FAF8F5] group-hover:text-slate-900 group-hover:shadow-sm"
                    }`}
                  >
                    <Icon className="h-[18px] w-[18px]" />
                  </span>
                  <span className="flex-1">{item.name}</span>
                  {active && <span className="h-1.5 w-1.5 rounded-full bg-blue-400" />}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Logout */}
      <div className={`shrink-0 border-t border-[#ECE7DF] p-4 ${SHORT}:p-3`}>
        <button
          onClick={handleLogout}
          disabled={loggingOut}
          className="group flex w-full items-center justify-center gap-2 rounded-xl border border-[#E4DED5] bg-[#FAF8F5] px-4 py-2.5 text-sm font-semibold text-slate-700 transition-all hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loggingOut ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <LogOut className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
          )}
          {loggingOut ? "Logging out..." : "Log Out"}
        </button>
        <p className={`mt-3 text-center text-[11px] text-slate-400 ${SHORT}:hidden`}>© 2026 Nish Rw</p>
      </div>
    </aside>
  );
}