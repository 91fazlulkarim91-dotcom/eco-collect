import { RequestList } from "@/components/customer/request-list";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default function CustomerRequestsPage() {
  return (
    <DashboardShell
      title="My requests"
      description="Track and manage your collection requests"
    >
      <RequestList />
    </DashboardShell>
  );
}
