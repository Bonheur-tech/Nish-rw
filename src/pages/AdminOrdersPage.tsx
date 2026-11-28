import React, { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { Sidebar } from "@/components/admin/Sidebar";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { toast } from "sonner";
import { Search, ChevronDown, Trash2, MapPin, ShoppingBag } from "lucide-react";

const statusStyles: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700 ring-amber-600/20",
  paid: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
};

export function AdminOrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);

  const fetchOrders = async () => {
    const { data: ordersData } = await supabase.from("orders").select("*").order("created_at", { ascending: false });
    const { data: itemsData } = await supabase.from("order_items").select("*");
    const { data: productsData } = await supabase.from("products").select("*");

    if (ordersData) {
      const fullOrders = ordersData.map((order) => {
        const orderItems = itemsData
          ?.filter((item) => item.order_id === order.id)
          .map((item) => {
            const product = productsData?.find((p) => p.id === item.product_id);
            return { ...item, product_name: product?.name || "Unknown", product_image: product?.images?.[0] || "" };
          });
        return { ...order, items: orderItems || [] };
      });
      setOrders(fullOrders);
    }
  };

  useEffect(() => {
    fetchOrders();
    const sub = supabase
      .channel("orders-list")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, fetchOrders)
      .subscribe();
    return () => {
      supabase.removeChannel(sub);
    };
  }, []);

  const handleStatusChange = async (orderId: string, newStatus: string) => {
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o)));
    const { error } = await supabase.from("orders").update({ status: newStatus }).eq("id", orderId);
    if (error) {
      toast.error("Failed to update status");
      fetchOrders();
    } else {
      toast.success(newStatus === "paid" ? "Marked as paid. Stock updated." : "Marked as pending. Stock restored.");
    }
  };

  const handleDelete = async (e: React.MouseEvent, orderId: string) => {
    e.stopPropagation();
    if (!confirm("Delete this order?")) return;
    await supabase.from("order_items").delete().eq("order_id", orderId);
    const { error } = await supabase.from("orders").delete().eq("id", orderId);
    if (error) toast.error("Failed to delete order");
    else {
      toast.success("Order deleted");
      setOrders((prev) => prev.filter((o) => o.id !== orderId));
    }
  };

  const term = searchTerm.toLowerCase();
  const filteredOrders = orders.filter(
    (o) => (o.customer_name || "").toLowerCase().includes(term) || (o.phone || "").includes(searchTerm)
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
                <h1 className="text-2xl font-semibold tracking-tight text-slate-900">All Orders</h1>
                <span className="rounded-full bg-[#FAF8F5] px-2.5 py-0.5 text-xs font-semibold text-slate-600 shadow-sm ring-1 ring-[#E4DED5]">
                  {filteredOrders.length}
                </span>
              </div>
              <p className="mt-1 text-sm text-slate-500">Track, update and manage customer orders.</p>
            </div>
            <div className="flex w-full items-center rounded-full border border-[#E4DED5] bg-[#FAF8F5] px-4 py-2.5 shadow-sm transition-all focus-within:border-blue-400 focus-within:ring-4 focus-within:ring-blue-500/10 md:w-80">
              <Search className="h-4 w-4 shrink-0 text-slate-400" />
              <input
                type="text"
                placeholder="Search name or phone..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full border-none bg-transparent px-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400"
              />
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-[#E4DED5]/80 bg-[#FAF8F5] shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-[#F4F1EC]/80">
                  <tr className="text-[11px] uppercase tracking-widest text-slate-400">
                    <th className="w-10 px-4 py-3"></th>
                    <th className="px-4 py-3 font-semibold">Customer</th>
                    <th className="px-4 py-3 font-semibold">Phone</th>
                    <th className="px-4 py-3 font-semibold">Total</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECE7DF]">
                  {filteredOrders.map((o) => {
                    const open = expandedOrder === o.id;
                    return (
                      <React.Fragment key={o.id}>
                        <tr
                          className={`cursor-pointer transition-colors hover:bg-[#F4F1EC]/70 ${open ? "bg-[#F4F1EC]/70" : ""}`}
                          onClick={() => setExpandedOrder(open ? null : o.id)}
                        >
                          <td className="px-4 py-3.5 text-slate-400">
                            <ChevronDown className={`h-5 w-5 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-3">
                              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E9E4DC] text-xs font-bold uppercase text-slate-600">
                                {o.customer_name?.charAt(0) || "?"}
                              </span>
                              <span className="text-sm font-medium text-slate-900">{o.customer_name}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-sm text-slate-600">{o.phone}</td>
                          <td className="px-4 py-3.5 text-sm font-semibold text-slate-900">
                            {Number(o.total_amount).toLocaleString()} <span className="font-normal text-slate-400">RWF</span>
                          </td>
                          <td className="px-4 py-3.5" onClick={(e) => e.stopPropagation()}>
                            <select
                              value={o.status}
                              onChange={(e) => handleStatusChange(o.id, e.target.value)}
                              className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold capitalize outline-none ring-1 ring-inset ${
                                statusStyles[o.status] || statusStyles.pending
                              }`}
                            >
                              <option value="pending">Pending</option>
                              <option value="paid">Paid</option>
                            </select>
                          </td>
                          <td className="px-4 py-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                            <button
                              onClick={(e) => handleDelete(e, o.id)}
                              aria-label="Delete order"
                              className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>

                        {open && (
                          <tr className="bg-[#F4F1EC]/60">
                            <td colSpan={6} className="px-6 py-5">
                              <h4 className="mb-3 text-[11px] font-semibold uppercase tracking-widest text-slate-400">
                                Order Items
                              </h4>
                              <div className="grid gap-3">
                                {o.items.length === 0 && <p className="text-sm text-slate-400">No items found for this order.</p>}
                                {o.items.map((item: any) => (
                                  <div
                                    key={item.id}
                                    className="flex items-center gap-4 rounded-xl border border-[#ECE7DF] bg-[#FAF8F5] p-3 shadow-sm"
                                  >
                                    {item.product_image ? (
                                      <img
                                        src={item.product_image}
                                        alt={item.product_name}
                                        className="h-20 w-16 rounded-lg object-cover"
                                      />
                                    ) : (
                                      <div className="flex h-20 w-16 items-center justify-center rounded-lg bg-[#E9E4DC] text-slate-400">
                                        <ShoppingBag className="h-5 w-5" />
                                      </div>
                                    )}
                                    <div className="min-w-0 flex-1">
                                      <p className="truncate text-sm font-medium text-slate-900">{item.product_name}</p>
                                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                                        <span className="rounded-md bg-[#E9E4DC] px-2 py-0.5 text-xs text-slate-600">
                                          Size: {item.size}
                                        </span>
                                        <span className="rounded-md bg-[#E9E4DC] px-2 py-0.5 text-xs text-slate-600">
                                          Color: {item.color}
                                        </span>
                                      </div>
                                    </div>
                                    <div className="text-right">
                                      <p className="text-xs text-slate-500">Qty: {item.quantity}</p>
                                      <p className="text-sm font-semibold text-slate-900">
                                        {(item.price * item.quantity).toLocaleString()} RWF
                                      </p>
                                    </div>
                                  </div>
                                ))}
                              </div>
                              <div className="mt-4 flex items-start gap-2 rounded-xl bg-[#FAF8F5] px-4 py-3 text-sm text-slate-600 ring-1 ring-[#ECE7DF]">
                                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                                <span>
                                  <span className="font-medium text-slate-800">Delivery address:</span> {o.address}
                                </span>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                  {filteredOrders.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-16 text-center">
                        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-[#E9E4DC] text-slate-400">
                          <ShoppingBag className="h-6 w-6" />
                        </div>
                        <p className="text-sm font-medium text-slate-700">No orders found</p>
                        <p className="mt-1 text-xs text-slate-400">Try a different search term.</p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}