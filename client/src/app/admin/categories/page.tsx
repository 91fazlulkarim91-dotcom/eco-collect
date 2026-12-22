import { CategoryManagement } from "@/components/admin/category-management";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default function AdminCategoriesPage() {
  return (
    <DashboardShell
      title="Waste categories"
      description="Category catalogue and pricing"
    >
      <CategoryManagement />
    </DashboardShell>
  );
}
