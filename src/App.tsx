import { BrowserRouter, Routes, Route, useLocation, Link } from "react-router-dom";
import { Toaster } from "sonner";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { HomePage } from "@/pages/HomePage";
import { ShopPage } from "@/pages/ShopPage";
import { ProductPage } from "@/pages/ProductPage";
import { CartPage } from "@/pages/CartPage";
import { AdminLoginPage } from "@/pages/AdminLoginPage";
import { AdminDashboardPage } from "@/pages/AdminDashboardPage";
import { AdminProductOverview } from "@/pages/AdminProductOverview";
import { AdminOrdersPage } from "@/pages/AdminOrdersPage";
import { AdminMessagesPage } from "@/pages/AdminMessagesPage";
import { AdminSettingsPage } from "@/pages/AdminSettingsPage";
import { CheckoutPage } from "@/pages/CheckoutPage";
import { ScrollToTop } from "@/components/layout/ScrollToTop";
import { ProtectedRoute } from "@/components/admin/ProtectedRoute";
import { LanguageProvider } from "@/contexts/LanguageContext";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // fresh for 5 minutes
      gcTime: 1000 * 60 * 30, // keep in memory for 30 minutes
      refetchOnWindowFocus: false,
    },
  },
});

function NotFound() {
  return (
    <div className="mx-auto flex max-w-7xl flex-col items-center px-4 py-32 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">Error 404</p>
      <h1 className="mt-3 font-serif text-4xl">Page not found</h1>
      <p className="mt-2 text-sm text-slate-500">The page you are looking for does not exist or was moved.</p>
      <Link
        to="/"
        className="mt-8 rounded-full bg-slate-900 px-8 py-3 text-sm font-semibold text-white shadow-lg shadow-slate-900/15 transition-colors hover:bg-slate-800"
      >
        Back to home
      </Link>
    </div>
  );
}

function Layout() {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith("/admin");

  if (isAdminRoute) {
    return (
      <Routes>
        <Route path="/admin" element={<AdminLoginPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
          <Route path="/admin/product/:id" element={<AdminProductOverview />} />
          <Route path="/admin/orders" element={<AdminOrdersPage />} />
          <Route path="/admin/messages" element={<AdminMessagesPage />} />
          <Route path="/admin/settings" element={<AdminSettingsPage />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-background selection:bg-accent/30 selection:text-foreground">
      <Navbar />
      <main className="animate-fade-up flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/shop" element={<ShopPage />} />
          <Route path="/product/:id" element={<ProductPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
      <CartDrawer />
    </div>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <BrowserRouter>
          <ScrollToTop />
          <Toaster position="bottom-right" richColors />
          <Layout />
        </BrowserRouter>
      </LanguageProvider>
    </QueryClientProvider>
  );
}