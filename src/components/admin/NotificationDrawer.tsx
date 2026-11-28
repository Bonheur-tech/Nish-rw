import { X, Bell, ShoppingBag, MessageSquare, Trash2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";

export function NotificationDrawer({
  isOpen,
  onClose,
  notifications,
  onRefresh,
}: {
  isOpen: boolean;
  onClose: () => void;
  notifications: any[];
  onRefresh: () => void;
}) {
  if (!isOpen) return null;

  const handleClearAll = async () => {
    if (!confirm("Are you sure you want to clear all notifications? (Your messages will be kept safe)")) return;

    // Delete everything EXCEPT messages
    const { error } = await supabase.from("notifications").delete().neq("type", "message");

    if (error) {
      toast.error("Failed to clear notifications");
    } else {
      toast.success("Notifications cleared");
      onRefresh();
      onClose();
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-[60] bg-slate-900/40 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
      <aside className="fixed right-0 top-0 z-[70] flex h-full w-full max-w-sm flex-col bg-[#FAF8F5] shadow-2xl animate-in slide-in-from-right duration-300">
        <div className="flex items-center justify-between border-b border-[#ECE7DF] px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white">
              <Bell className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-semibold tracking-tight text-slate-900">Notifications</h2>
              <p className="text-xs text-slate-400">{notifications.length} total</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-2 text-slate-500 transition-colors hover:bg-[#E9E4DC] hover:text-slate-900"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
          {notifications.length === 0 ? (
            <div className="mt-20 flex flex-col items-center text-center">
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-[#E9E4DC] text-slate-400">
                <Bell className="h-6 w-6" />
              </div>
              <p className="text-sm font-medium text-slate-700">You're all caught up</p>
              <p className="mt-1 text-xs text-slate-400">No new notifications.</p>
            </div>
          ) : (
            notifications.map((notif) => {
              const isOrder = notif.type === "order";
              return (
                <div
                  key={notif.id}
                  className="flex items-start gap-3 rounded-xl border border-[#ECE7DF] bg-[#FAF8F5] p-4 shadow-sm transition-colors hover:bg-[#F4F1EC]"
                >
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      isOrder ? "bg-blue-50 text-blue-600" : "bg-purple-50 text-purple-600"
                    }`}
                  >
                    {isOrder ? <ShoppingBag className="h-4 w-4" /> : <MessageSquare className="h-4 w-4" />}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900">{notif.title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{notif.message}</p>
                    <p className="mt-2 text-[11px] text-slate-400">{new Date(notif.created_at).toLocaleString()}</p>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {notifications.length > 0 && (
          <div className="border-t border-[#ECE7DF] p-4">
            <button
              onClick={handleClearAll}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-100 bg-red-50 py-2.5 text-sm font-semibold text-red-600 transition-colors hover:bg-red-100"
            >
              <Trash2 className="h-4 w-4" /> Clear All Notifications
            </button>
          </div>
        )}
      </aside>
    </>
  );
}