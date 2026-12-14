import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";
import { Bell, CheckCheck, MessageSquare, Scissors, ShoppingBag, Trash2, X } from "lucide-react";
import { useAdminNotifications } from "@/contexts/AdminNotificationsContext";

const TYPE_STYLE: Record<string, { icon: typeof Bell; className: string }> = {
  order: { icon: ShoppingBag, className: "bg-blue-50 text-blue-600" },
  custom: { icon: Scissors, className: "bg-amber-50 text-amber-700" },
  message: { icon: MessageSquare, className: "bg-purple-50 text-purple-600" },
};

export function NotificationDrawer({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const { notifications, unreadCount, markAllRead, markRead, clearAll, linkFor } = useAdminNotifications();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleClear = async () => {
    if (!confirm("Clear all notifications? Your contact messages are kept on the Messages page.")) return;
    await clearAll();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[70]">
      <div className="overlay" onClick={onClose} aria-hidden="true" />
      <aside
        role="dialog"
        aria-label="Notifications"
        className="absolute right-0 top-0 flex h-full w-full max-w-sm animate-slide-in-right flex-col bg-card shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-line-soft px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink text-white">
              <Bell className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-sans font-semibold tracking-tight text-slate-900">Notifications</h2>
              <p className="text-xs text-slate-400">
                {unreadCount > 0 ? `${unreadCount} unread` : "All caught up"} · {notifications.length} total
              </p>
            </div>
          </div>
          <button onClick={onClose} className="icon-btn" aria-label="Close notifications">
            <X className="h-5 w-5" />
          </button>
        </div>

        {unreadCount > 0 && (
          <button
            onClick={markAllRead}
            className="flex items-center justify-center gap-1.5 border-b border-line-soft bg-sand/60 py-2.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-sand hover:text-slate-900"
          >
            <CheckCheck className="h-4 w-4" /> Mark all as read
          </button>
        )}

        <div className="flex-1 space-y-2 overflow-y-auto p-3">
          {notifications.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-sand-strong text-slate-400">
                <Bell className="h-6 w-6" />
              </div>
              <p className="text-sm font-medium text-slate-700">You're all caught up</p>
              <p className="mt-1 text-xs text-slate-400">New orders and messages appear here instantly.</p>
            </div>
          ) : (
            notifications.map((n) => {
              const style = TYPE_STYLE[n.type] || TYPE_STYLE.message;
              const Icon = style.icon;
              return (
                <button
                  key={n.id}
                  onClick={() => {
                    if (!n.is_read) markRead(n.id);
                    navigate(linkFor(n));
                    onClose();
                  }}
                  className={`relative flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition-all hover:shadow-sm ${
                    n.is_read ? "border-line-soft bg-card hover:bg-sand/60" : "border-accent/40 bg-accent/[0.07] hover:bg-accent/10"
                  }`}
                >
                  <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${style.className}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className={`text-sm text-slate-900 ${n.is_read ? "font-medium" : "font-semibold"}`}>{n.title}</p>
                    <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-slate-500">{n.message}</p>
                    <p className="mt-1.5 text-[11px] text-slate-400">
                      {formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}
                    </p>
                  </div>
                  {!n.is_read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-accent" />}
                </button>
              );
            })
          )}
        </div>

        {notifications.some((n) => n.type !== "message") && (
          <div className="border-t border-line-soft p-4">
            <button onClick={handleClear} className="btn-danger w-full">
              <Trash2 className="h-4 w-4" /> Clear notifications
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
