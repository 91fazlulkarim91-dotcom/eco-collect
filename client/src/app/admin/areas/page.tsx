import { AreaManagement } from "@/components/admin/area-management";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default function AdminAreasPage() {
  return (
    <DashboardShell
      title="Collection areas"
      description="Service locations and availability"
    >
      <AreaManagement />
    </DashboardShell>
  );
}
