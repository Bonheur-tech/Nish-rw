import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";
import { playNotificationSound, unlockAudio } from "@/lib/sound";
import { useNotificationsQuery } from "@/hooks/useAdminData";
import type { AppNotification } from "@/types";

type Ctx = {
  notifications: AppNotification[];
  unreadCount: number;
  muted: boolean;
  toggleMuted: () => void;
  markAllRead: () => Promise<void>;
  markRead: (id: string) => Promise<void>;
  clearAll: () => Promise<void>;
  /** Where clicking a notification should take the admin. */
  linkFor: (n: Pick<AppNotification, "type">) => string;
};

const AdminNotificationsContext = createContext<Ctx | null>(null);
const MUTE_KEY = "nish-admin-muted";
const BASE_TITLE = "Nish Rw | Admin";

const linkFor = (n: Pick<AppNotification, "type">) =>
  n.type === "message" ? "/admin/messages" : n.type === "custom" ? "/admin/custom-orders" : "/admin/orders";

/**
 * Listens for new rows in `notifications` (created on checkout, contact form and custom orders)
 * and alerts the admin instantly: chime, toast, unread badge, tab title and a desktop notification
 * when the tab is in the background.
 */
export function AdminNotificationsProvider({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { notifications } = useNotificationsQuery();
  const [muted, setMuted] = useState(() => localStorage.getItem(MUTE_KEY) === "1");
  const mutedRef = useRef(muted);
  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  // Browsers block audio until the user interacts with the page once.
  useEffect(() => {
    const unlock = () => unlockAudio();
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  useEffect(() => {
    const channel = supabase
      .channel("admin-notification-alerts")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications" }, (payload) => {
        const n = payload.new as AppNotification;

        // Show it right away, before the list refetch finishes.
        queryClient.setQueryData<AppNotification[]>(["notifications"], (old = []) =>
          old.some((x) => x.id === n.id) ? old : [n, ...old]
        );

        if (!mutedRef.current) playNotificationSound(n.type);

        toast(n.title || "New notification", {
          description: n.message,
          duration: 8000,
          action: { label: "View", onClick: () => navigate(linkFor(n)) },
        });

        if (document.hidden && "Notification" in window && Notification.permission === "granted") {
          const desktop = new Notification(n.title || "Nish Rw", { body: n.message, icon: "/nish_logo.jpeg", tag: n.id });
          desktop.onclick = () => {
            window.focus();
            navigate(linkFor(n));
            desktop.close();
          };
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [navigate, queryClient]);

  // Ask once for desktop notification permission (only works after a user gesture in some browsers).
  useEffect(() => {
    if (!("Notification" in window) || Notification.permission !== "default") return;
    const ask = () => Notification.requestPermission().catch(() => {});
    window.addEventListener("pointerdown", ask, { once: true });
    return () => window.removeEventListener("pointerdown", ask);
  }, []);

  const unreadCount = useMemo(() => notifications.filter((n) => !n.is_read).length, [notifications]);

  // "(3) Nish Rw | Admin" in the browser tab while there are unread notifications.
  useEffect(() => {
    document.title = unreadCount > 0 ? `(${unreadCount}) ${BASE_TITLE}` : BASE_TITLE;
    return () => {
      document.title = "Nish Rw | Modern Fashion";
    };
  }, [unreadCount]);

  const toggleMuted = useCallback(() => {
    setMuted((m) => {
      const next = !m;
      localStorage.setItem(MUTE_KEY, next ? "1" : "0");
      if (!next) {
        unlockAudio();
        playNotificationSound("message");
      }
      return next;
    });
  }, []);

  const setAllRead = (ids?: string[]) =>
    queryClient.setQueryData<AppNotification[]>(["notifications"], (old = []) =>
      old.map((n) => (!ids || ids.includes(n.id) ? { ...n, is_read: true } : n))
    );

  const markAllRead = useCallback(async () => {
    if (unreadCount === 0) return;
    setAllRead();
    const { error } = await supabase.from("notifications").update({ is_read: true }).eq("is_read", false);
    if (error) {
      toast.error("Could not mark notifications as read");
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    }
  }, [unreadCount, queryClient]);

  const markRead = useCallback(
    async (id: string) => {
      setAllRead([id]);
      await supabase.from("notifications").update({ is_read: true }).eq("id", id);
    },
    [queryClient]
  );

  const clearAll = useCallback(async () => {
    // Contact messages live in this table too; keep them for the Messages page.
    const { error } = await supabase.from("notifications").delete().neq("type", "message");
    if (error) return void toast.error("Failed to clear notifications");
    await supabase.from("notifications").update({ is_read: true }).eq("type", "message").eq("is_read", false);
    queryClient.invalidateQueries({ queryKey: ["notifications"] });
    toast.success("Notifications cleared");
  }, [queryClient]);

  const value = useMemo(
    () => ({ notifications, unreadCount, muted, toggleMuted, markAllRead, markRead, clearAll, linkFor }),
    [notifications, unreadCount, muted, toggleMuted, markAllRead, markRead, clearAll]
  );

  return <AdminNotificationsContext.Provider value={value}>{children}</AdminNotificationsContext.Provider>;
}

export function useAdminNotifications() {
  const ctx = useContext(AdminNotificationsContext);
  if (!ctx) throw new Error("useAdminNotifications must be used inside AdminNotificationsProvider");
  return ctx;
}
