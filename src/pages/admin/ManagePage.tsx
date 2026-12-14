import { Boxes } from "lucide-react";
import { PageHero } from "@/components/admin/ui";
import { ManageProducts } from "@/components/admin/ManageProducts";

/** Products organised by category: pick one, then add, edit or delete its products. */
export function AdminManagePage() {
  return (
    <div className="space-y-6">
      <PageHero eyebrow="Inventory" title="Manage products" icon={Boxes}>
        Choose a category, then add, edit or delete its products. Changes show on the shop instantly.
      </PageHero>
      <ManageProducts />
    </div>
  );
}
