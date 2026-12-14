import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { ProductForm } from "@/components/admin/ProductForm";
import type { Product } from "@/types";

/** Edit one product (opened from the dashboard's product list). */
export function AdminProductOverview() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [loading, setLoading] = useState(true);
  const [product, setProduct] = useState<Product | null>(null);

  useEffect(() => {
    supabase
      .from("products")
      .select("*")
      .eq("id", id)
      .single()
      .then(({ data }) => {
        setProduct((data as Product) ?? null);
        setLoading(false);
      });
  }, [id]);

  const back = () => (window.history.length > 1 ? navigate(-1) : navigate("/admin/dashboard"));

  if (loading)
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
      </div>
    );

  if (!product)
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-2 text-center">
        <p className="text-sm font-medium text-slate-700">Product not found.</p>
        <Link to="/admin/dashboard" className="text-sm font-semibold text-accent-dark hover:underline">
          Go back to dashboard
        </Link>
      </div>
    );

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <ProductForm
        product={product}
        onCancel={back}
        onSaved={() => {
          queryClient.invalidateQueries({ queryKey: ["products"] });
          back();
        }}
      />
    </div>
  );
}
