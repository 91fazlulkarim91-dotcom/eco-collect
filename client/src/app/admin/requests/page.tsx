import { RequestManagement } from "@/components/admin/request-management";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default function AdminRequestsPage() {
  return (
    <DashboardShell
      title="Collection requests"
      description="Review, assign, and track collection work"
    >
      <RequestManagement />
    </DashboardShell>
  );
}
