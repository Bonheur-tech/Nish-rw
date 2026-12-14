import { lazy, Suspense } from "react";
import { BrowserRouter, Link, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { Toaster } from "sonner";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { ContactWidget } from "@/components/layout/ContactWidget";
import { ScrollToTop } from "@/components/layout/ScrollToTop";
import { ProtectedRoute } from "@/components/admin/ProtectedRoute";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { PUBLIC_TABLES, useRealtimeSync } from "@/lib/realtime";
import { HomePage } from "@/pages/store/HomePage";

// The homepage ships in the main bundle so the first visit paints fast.
// Every other page loads on demand, and admin code never reaches shoppers.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const named = <T extends Record<string, any>>(load: () => Promise<T>, name: keyof T) =>
  lazy(() => load().then((m) => ({ default: m[name] as React.ComponentType })));

const ShopPage = named(() => import("@/pages/store/ShopPage"), "ShopPage");
const ProductPage = named(() => import("@/pages/store/ProductPage"), "ProductPage");
const CartPage = named(() => import("@/pages/store/CartPage"), "CartPage");
const CheckoutPage = named(() => import("@/pages/store/CheckoutPage"), "CheckoutPage");
const CustomizePage = named(() => import("@/pages/store/CustomizePage"), "CustomizePage");

const AdminShell = named(() => import("@/components/admin/AdminShell"), "AdminShell");
const LoginPage = named(() => import("@/pages/admin/LoginPage"), "AdminLoginPage");
const DashboardPage = named(() => import("@/pages/admin/DashboardPage"), "AdminDashboardPage");
const ProductEditPage = named(() => import("@/pages/admin/ProductEditPage"), "AdminProductOverview");
const OrdersPage = named(() => import("@/pages/admin/OrdersPage"), "AdminOrdersPage");
const CustomOrdersPage = named(() => import("@/pages/admin/CustomOrdersPage"), "AdminCustomOrdersPage");
const MessagesPage = named(() => import("@/pages/admin/MessagesPage"), "AdminMessagesPage");
const ManagePage = named(() => import("@/pages/admin/ManagePage"), "AdminManagePage");
const SettingsPage = named(() => import("@/pages/admin/SettingsPage"), "AdminSettingsPage");

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Realtime keeps the cache fresh; these are a safety net if the live connection drops.
      staleTime: 1000 * 60 * 5,
      gcTime: 1000 * 60 * 30,
      refetchOnWindowFocus: true,
      retry: 1,
    },
  },
});

function PageLoader() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <span className="h-8 w-8 animate-spin rounded-full border-2 border-line border-t-accent" aria-label="Loading" />
    </div>
  );
}

function NotFound() {
  return (
    <div className="mx-auto flex max-w-7xl flex-col items-center px-4 py-32 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Error 404</p>
      <h1 className="mt-3 text-4xl">Page not found</h1>
      <p className="mt-2 text-sm text-slate-500">The page you are looking for does not exist or was moved.</p>
      <Link to="/" className="btn-primary mt-8 rounded-full px-8 py-3">
        Back to home
      </Link>
    </div>
  );
}

/** Shopper-facing layout: navbar, page, footer, cart drawer and live catalogue updates. */
function StoreLayout() {
  useRealtimeSync(PUBLIC_TABLES, "store-live-data");
  const { pathname } = useLocation();
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <Navbar />
      <main className="flex-1">
        <Suspense fallback={<PageLoader />}>
          <div key={pathname} className="animate-fade-up">
            <Outlet />
          </div>
        </Suspense>
      </main>
      <Footer />
      <CartDrawer />
      <ContactWidget />
    </div>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <BrowserRouter>
          <ScrollToTop />
          <Toaster position="bottom-right" richColors closeButton />
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/admin" element={<LoginPage />} />
              <Route element={<ProtectedRoute />}>
                <Route element={<AdminShell />}>
                  <Route path="/admin/dashboard" element={<DashboardPage />} />
                  <Route path="/admin/product/:id" element={<ProductEditPage />} />
                  <Route path="/admin/manage" element={<ManagePage />} />
                  <Route path="/admin/orders" element={<OrdersPage />} />
                  <Route path="/admin/custom-orders" element={<CustomOrdersPage />} />
                  <Route path="/admin/messages" element={<MessagesPage />} />
                  <Route path="/admin/settings" element={<SettingsPage />} />
                </Route>
              </Route>

              <Route element={<StoreLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/shop" element={<ShopPage />} />
                <Route path="/product/:id" element={<ProductPage />} />
                <Route path="/cart" element={<CartPage />} />
                <Route path="/checkout" element={<CheckoutPage />} />
                <Route path="/customize" element={<CustomizePage />} />
                <Route path="*" element={<NotFound />} />
              </Route>
            </Routes>
          </Suspense>
        </BrowserRouter>
      </LanguageProvider>
    </QueryClientProvider>
  );
}
