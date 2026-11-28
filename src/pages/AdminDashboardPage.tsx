import { useState, useEffect } from "react";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { Sidebar } from "@/components/admin/Sidebar";
import { CategoryBar } from "@/components/admin/CategoryBar";
import { KPICards } from "@/components/admin/KPICards";
import { UsersStatus } from "@/components/admin/UsersStatus";
import { MainChart } from "@/components/admin/MainChart";
import { DataTable } from "@/components/admin/DataTable";
import { ProductManager } from "@/components/admin/ProductManager";
import { CategoryBarChart } from "@/components/admin/CategoryBarChart";
import { supabase } from "@/lib/supabase";

export function AdminDashboardPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [activeCategory, setActiveCategory] = useState("All");

  const fetchOrders = async () => {
    const { data } = await supabase.from("orders").select("*").order("created_at", { ascending: false });
    if (data) setOrders(data);
  };

  useEffect(() => {
    fetchOrders();
    const subscription = supabase
      .channel("public:orders")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => {
        fetchOrders();
      })
      .subscribe();
    return () => {
      supabase.removeChannel(subscription);
    };
  }, []);

  const paidOrders = orders.filter((o) => o.status === "paid" || o.status === "shipped" || o.status === "delivered");
  const pendingOrders = orders.filter((o) => o.status === "pending");

  const totalRevenue = paidOrders.reduce((sum, order) => sum + Number(order.total_amount), 0);
  const pendingAmount = pendingOrders.reduce((sum, order) => sum + Number(order.total_amount), 0);

  return (
    <div className="min-h-screen bg-[#F0ECE6]">
      <AdminHeader />

      <div className="flex pt-20">
        <Sidebar />
        <main className="h-[calc(100vh-5rem)] w-full flex-1 overflow-y-auto lg:ml-64">
          <div className="sticky top-0 z-30 bg-[#F0ECE6]/90 px-4 pt-4 backdrop-blur lg:px-8 lg:pt-6">
            <CategoryBar activeCategory={activeCategory} onSelectCategory={setActiveCategory} />
          </div>

          <div className="px-4 pb-8 lg:px-8">
            {activeCategory !== "All" ? (
              <ProductManager category={activeCategory} />
            ) : (
              <>
                <KPICards totalOrders={orders.length} totalRevenue={totalRevenue} pendingAmount={pendingAmount} />
                <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
                  <UsersStatus totalOrders={orders.length} pendingOrders={pendingOrders.length} />
                  <MainChart totalRevenue={totalRevenue} />
                </div>

                <div className="mb-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
                  <CategoryBarChart />
                  <div className="lg:col-span-2">
                    <DataTable orders={orders} />
                  </div>
                </div>

                <ProductManager category="All" />
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}