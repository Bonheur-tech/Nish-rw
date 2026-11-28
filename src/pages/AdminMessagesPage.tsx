import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { Sidebar } from "@/components/admin/Sidebar";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { MessageSquare, Search, Mail, Trash2, Inbox } from "lucide-react";
import { toast } from "sonner";

export function AdminMessagesPage() {
  const [messages, setMessages] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState("");

  const fetchMessages = async () => {
    const { data } = await supabase
      .from("notifications")
      .select("*")
      .eq("type", "message")
      .order("created_at", { ascending: false });
    if (data) setMessages(data);
  };

  useEffect(() => {
    fetchMessages();
    const sub = supabase
      .channel("messages-list")
      .on("postgres_changes", { event: "*", schema: "public", table: "notifications" }, fetchMessages)
      .subscribe();
    return () => {
      supabase.removeChannel(sub);
    };
  }, []);

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this message?")) return;
    const { error } = await supabase.from("notifications").delete().eq("id", id);
    if (error) toast.error("Failed to delete message");
    else {
      toast.success("Message deleted");
      setMessages((prev) => prev.filter((m) => m.id !== id));
    }
  };

  const handleDeleteAll = async () => {
    if (!confirm("Are you sure you want to delete ALL messages? This cannot be undone.")) return;
    const { error } = await supabase.from("notifications").delete().eq("type", "message");
    if (error) toast.error("Failed to delete messages");
    else {
      toast.success("All messages deleted");
      setMessages([]);
    }
  };

  const term = searchTerm.toLowerCase();
  const filteredMessages = messages.filter(
    (m) => (m.title || "").toLowerCase().includes(term) || (m.message || "").toLowerCase().includes(term)
  );

  return (
    <div className="min-h-screen bg-[#F0ECE6]">
      <AdminHeader />
      <div className="flex pt-20">
        <Sidebar />
        <main className="h-[calc(100vh-5rem)] w-full flex-1 overflow-y-auto p-4 lg:ml-64 lg:p-8">
          <div className="mb-6 flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Messages</h1>
                <span className="rounded-full bg-[#FAF8F5] px-2.5 py-0.5 text-xs font-semibold text-slate-600 shadow-sm ring-1 ring-[#E4DED5]">
                  {filteredMessages.length}
                </span>
              </div>
              <p className="mt-1 text-sm text-slate-500">Messages sent by customers from your store.</p>
            </div>

            <div className="flex w-full items-center gap-3 md:w-auto">
              <div className="flex flex-1 items-center rounded-full border border-[#E4DED5] bg-[#FAF8F5] px-4 py-2.5 shadow-sm transition-all focus-within:border-blue-400 focus-within:ring-4 focus-within:ring-blue-500/10 md:w-72 md:flex-none">
                <Search className="h-4 w-4 shrink-0 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search messages..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full border-none bg-transparent px-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400"
                />
              </div>

              {messages.length > 0 && (
                <button
                  onClick={handleDeleteAll}
                  className="flex items-center gap-2 whitespace-nowrap rounded-full border border-red-100 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-600 transition-colors hover:bg-red-100"
                >
                  <Trash2 className="h-4 w-4" /> Delete All
                </button>
              )}
            </div>
          </div>

          <div className="grid gap-4">
            {filteredMessages.length === 0 ? (
              <div className="flex flex-col items-center rounded-2xl border border-[#E4DED5]/80 bg-[#FAF8F5] py-16 text-center shadow-sm">
                <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-[#E9E4DC] text-slate-400">
                  <Inbox className="h-6 w-6" />
                </div>
                <p className="text-sm font-medium text-slate-700">No messages found</p>
                <p className="mt-1 text-xs text-slate-400">New customer messages will show up here.</p>
              </div>
            ) : (
              filteredMessages.map((m) => (
                <div
                  key={m.id}
                  className="group relative flex gap-4 rounded-2xl border border-[#E4DED5]/80 bg-[#FAF8F5] p-5 shadow-sm transition-all hover:shadow-md"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
                    <MessageSquare className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1 pr-10">
                    <h3 className="font-semibold text-slate-900">{m.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{m.message}</p>
                    <div className="mt-4 flex flex-wrap items-center gap-3">
                      {m.customer_email && (
                        <a
                          href={`mailto:${m.customer_email}`}
                          className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-600 transition-colors hover:bg-blue-100"
                        >
                          <Mail className="h-3.5 w-3.5" />
                          {m.customer_email}
                        </a>
                      )}
                      <span className="text-xs text-slate-400">{new Date(m.created_at).toLocaleString()}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => handleDelete(m.id)}
                    aria-label="Delete message"
                    className="absolute right-4 top-4 rounded-lg p-2 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </main>
      </div>
    </div>
  );
}