import { useCallback, useEffect, useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  Bell,
  BellOff,
  ChevronLeft,
  ExternalLink,
  Boxes,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  MessageSquare,
  Scissors,
  Settings,
  ShoppingBag,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { ADMIN_TABLES, useRealtimeSync } from "@/lib/realtime";
import { AdminNotificationsProvider, useAdminNotifications } from "@/contexts/AdminNotificationsContext";
import { AdminSearch } from "./AdminSearch";
import { NotificationDrawer } from "./NotificationDrawer";
import { NishAI } from "./NishAI";

const NAV_SECTIONS = [
  {
    title: "Overview",
    items: [{ name: "Dashboard", icon: LayoutDashboard, path: "/admin/dashboard", badge: null }],
  },
  {
    title: "Management",
    items: [
      { name: "Manage", icon: Boxes, path: "/admin/manage", badge: null },
      { name: "Orders", icon: ShoppingBag, path: "/admin/orders", badge: "order" },
      { name: "Custom Orders", icon: Scissors, path: "/admin/custom-orders", badge: "custom" },
      { name: "Messages", icon: MessageSquare, path: "/admin/messages", badge: "message" },
      { name: "Settings", icon: Settings, path: "/admin/settings", badge: null },
    ],
  },
] as const;

const COLLAPSE_KEY = "nish-admin-sidebar-collapsed";

/** Layout for every logged-in admin page: sidebar, top bar, live data and alerts. */
export function AdminShell() {
  return (
    <AdminNotificationsProvider>
      <AdminFrame />
    </AdminNotificationsProvider>
  );
}

function AdminFrame() {
  useRealtimeSync(ADMIN_TABLES, "admin-live-data");
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const closeAi = useCallback(() => setAiOpen(false), []);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(COLLAPSE_KEY) === "1";
    } catch {
      return false;
    }
  });

  const toggleCollapsed = () =>
    setCollapsed((c) => {
      try {
        localStorage.setItem(COLLAPSE_KEY, c ? "0" : "1");
      } catch {
        /* storage unavailable */
      }
      return !c;
    });

  // Close the mobile menu whenever the page changes.
  useEffect(() => setMenuOpen(false), [location.pathname]);

  // Ctrl/Cmd + J opens or closes Nish AI from anywhere in the admin.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "j") {
        e.preventDefault();
        setAiOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="min-h-dvh bg-background">
      {/* Desktop sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 hidden border-r border-dashed border-line bg-card transition-[width] duration-300 lg:flex ${
          collapsed ? "w-[88px]" : "w-[264px]"
        }`}
      >
        <SidebarContent collapsed={collapsed} />
        <button
          onClick={toggleCollapsed}
          className="absolute -right-3.5 top-6 flex h-7 w-7 items-center justify-center rounded-full border border-dashed border-line bg-card text-slate-500 shadow-sm transition-colors hover:text-slate-900"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          <ChevronLeft className={`h-4 w-4 transition-transform duration-300 ${collapsed ? "rotate-180" : ""}`} />
        </button>
      </aside>

      {/* Mobile / tablet drawer */}
      {menuOpen && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <div className="overlay" onClick={() => setMenuOpen(false)} />
          <aside className="relative flex h-full w-[264px] max-w-[85vw] animate-slide-in-left bg-card shadow-2xl">
            <button onClick={() => setMenuOpen(false)} className="icon-btn absolute right-3 top-4" aria-label="Close menu">
              <X className="h-5 w-5" />
            </button>
            <SidebarContent collapsed={false} />
          </aside>
        </div>
      )}

      <div className={`min-w-0 transition-[padding] duration-300 ${collapsed ? "lg:pl-[88px]" : "lg:pl-[264px]"}`}>
        <TopBar onMenu={() => setMenuOpen(true)} onBell={() => setNotifOpen(true)} onAi={() => setAiOpen(true)} />
        <main key={location.pathname} className="animate-fade-up">
          <Outlet />
        </main>
      </div>

      <NotificationDrawer isOpen={notifOpen} onClose={() => setNotifOpen(false)} />
      <NishAI open={aiOpen} onClose={closeAi} />
    </div>
  );
}

function TopBar({ onMenu, onBell, onAi }: { onMenu: () => void; onBell: () => void; onAi: () => void }) {
  const { unreadCount, muted, toggleMuted } = useAdminNotifications();
  const [ringKey, setRingKey] = useState(0);
  const [lastCount, setLastCount] = useState(unreadCount);

  // Wiggle the bell whenever a new unread notification arrives.
  if (unreadCount > lastCount) {
    setLastCount(unreadCount);
    setRingKey((k) => k + 1);
  } else if (unreadCount < lastCount) {
    setLastCount(unreadCount);
  }

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-2 bg-background/80 px-3 backdrop-blur-xl sm:gap-3 sm:px-6 lg:h-[72px] lg:px-10">
      <button onClick={onMenu} className="icon-btn lg:hidden" aria-label="Open menu">
        <Menu className="h-5 w-5" />
      </button>

      <Link to="/" target="_blank" className="hidden items-center gap-2 rounded-lg px-2 py-1.5 transition-colors hover:bg-sand-strong sm:flex" title="Open the store">
        <img src="/nish_logo.jpeg" alt="" className="h-6 w-6 rounded-md object-cover" />
        <span className="text-sm font-semibold text-slate-900">Nish RW</span>
        <span className="rounded-md bg-accent/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-accent-dark">Store</span>
        <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
      </Link>

      <div className="ml-auto flex min-w-0 flex-1 items-center justify-end gap-1 sm:gap-2">
        <div className="w-full min-w-0 max-w-xs">
          <AdminSearch />
        </div>
        <button
          onClick={toggleMuted}
          className="icon-btn hidden shrink-0 sm:inline-flex"
          title={muted ? "Sound off: click to turn on" : "Sound on: click to mute"}
          aria-label={muted ? "Unmute notification sound" : "Mute notification sound"}
        >
          {muted ? <VolumeX className="h-[18px] w-[18px]" /> : <Volume2 className="h-[18px] w-[18px]" />}
        </button>
        <button
          onClick={onBell}
          aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
          className="icon-btn relative shrink-0"
        >
          <span key={ringKey} className={ringKey ? "animate-ring" : ""}>
            {muted ? <BellOff className="h-5 w-5" /> : <Bell className="h-5 w-5" />}
          </span>
          {unreadCount > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white ring-2 ring-background">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </button>
        <AiButton onClick={onAi} />
      </div>
    </header>
  );
}

/** The avatar in the top-right corner opens Nish AI. */
function AiButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="group relative ml-1 shrink-0 rounded-full p-0.5 transition-transform hover:scale-105"
      aria-label="Open Nish AI assistant"
      title="Ask Nish AI (Ctrl + J)"
    >
      <span className="absolute inset-0 animate-[spin_6s_linear_infinite] rounded-full bg-[conic-gradient(from_0deg,#C6A87C,#1C2733,#D9C29F,#A88B5E,#C6A87C)]" />
      <span className="relative block rounded-full bg-background p-[2px]">
        <img src="/nish_logo.jpeg" alt="" className="h-9 w-9 rounded-full object-cover" />
      </span>
      <span className="absolute -bottom-0.5 -right-0.5 flex h-[18px] w-[18px] items-center justify-center rounded-full bg-accent text-navy ring-2 ring-background">
        <Sparkles className="h-2.5 w-2.5" />
      </span>
    </button>
  );
}

function SidebarContent({ collapsed }: { collapsed: boolean }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { notifications } = useAdminNotifications();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    const { error } = await supabase.auth.signOut();
    setLoggingOut(false);
    if (error) return void toast.error(error.message);
    toast.success("Logged out");
    navigate("/admin");
  };

  const unreadByType = notifications.reduce<Record<string, number>>((acc, n) => {
    if (!n.is_read) acc[n.type] = (acc[n.type] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="flex h-full w-full flex-col overflow-hidden">
      <Link to="/admin/dashboard" className={`flex h-[72px] shrink-0 items-center gap-2.5 ${collapsed ? "justify-center" : "px-6"}`}>
        <img src="/nish_logo.jpeg" alt="Nish Rw" className="h-9 w-9 rounded-xl object-cover" />
        {!collapsed && (
          <span className="text-lg font-extrabold tracking-tight text-slate-900">
            Nish<span className="text-accent"> RW</span>
          </span>
        )}
      </Link>

      <nav className={`no-scrollbar flex-1 overflow-y-auto pb-6 ${collapsed ? "px-2" : "px-4"}`}>
        {NAV_SECTIONS.map((section) => (
          <div key={section.title} className="mt-4 first:mt-2">
            {!collapsed && (
              <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">{section.title}</p>
            )}
            <ul className="space-y-1">
              {section.items.map((item) => {
                const active = location.pathname === item.path || location.pathname.startsWith(item.path + "/");
                const Icon = item.icon;
                const count = item.badge ? unreadByType[item.badge] || 0 : 0;
                return (
                  <li key={item.path}>
                    <Link
                      to={item.path}
                      title={collapsed ? item.name : undefined}
                      aria-current={active ? "page" : undefined}
                      className={`relative flex items-center rounded-lg text-sm font-medium transition-colors ${
                        collapsed ? "flex-col gap-1 px-1 py-2.5 text-[10px]" : "gap-3 px-3 py-2.5"
                      } ${active ? "bg-accent/15 font-semibold text-accent-dark" : "text-slate-600 hover:bg-sand hover:text-slate-900"}`}
                    >
                      <Icon className={collapsed ? "h-[22px] w-[22px]" : "h-5 w-5"} />
                      <span className={collapsed ? "w-full truncate text-center" : "flex-1"}>{item.name}</span>
                      {count > 0 && (
                        <span
                          className={`flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1.5 text-[10px] font-bold text-white ${
                            collapsed ? "absolute right-2 top-1" : ""
                          }`}
                        >
                          {count}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {collapsed ? (
        <button
          onClick={handleLogout}
          disabled={loggingOut}
          title="Log out"
          aria-label="Log out"
          className="mx-auto mb-5 flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600"
        >
          {loggingOut ? <Loader2 className="h-5 w-5 animate-spin" /> : <LogOut className="h-5 w-5" />}
        </button>
      ) : (
        <div className="m-4 rounded-2xl bg-navy p-4 text-center">
          <img src="/nish_logo.jpeg" alt="" className="mx-auto h-12 w-12 rounded-full object-cover ring-2 ring-accent" />
          <p className="mt-2 text-sm font-semibold text-white">Nish Rw</p>
          <p className="text-xs text-slate-400">Administrator</p>
          <Link to="/" target="_blank" className="btn-accent mt-3 w-full !py-2 text-xs">
            <ExternalLink className="h-3.5 w-3.5" /> View store
          </Link>
          <button
            onClick={handleLogout}
            disabled={loggingOut}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl py-2 text-xs font-semibold text-slate-300 transition-colors hover:bg-white/10 hover:text-red-300 disabled:opacity-60"
          >
            {loggingOut ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <LogOut className="h-3.5 w-3.5" />}
            {loggingOut ? "Logging out..." : "Log out"}
          </button>
        </div>
      )}
    </div>
  );
}

/** Page title block used at the top of admin pages. */
export function AdminPageHeader({
  title,
  description,
  count,
  actions,
}: {
  title: string;
  description?: string;
  count?: number;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div>
        <div className="flex items-center gap-2.5">
          <h1 className="font-sans text-3xl font-bold tracking-tight text-slate-900">{title}</h1>
          {count !== undefined && (
            <span className="rounded-full bg-card px-2.5 py-0.5 text-xs font-semibold text-slate-600 shadow-sm ring-1 ring-line">{count}</span>
          )}
        </div>
        {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
      </div>
      {actions && <div className="flex w-full flex-col gap-2 sm:flex-row md:w-auto">{actions}</div>}
    </div>
  );
}
