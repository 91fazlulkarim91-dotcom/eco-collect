import { RequestPickupForm } from "@/components/customer/request-pickup-form";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default function RequestPickupPage() {
  return (
    <DashboardShell
      title="Request a pickup"
      description="Schedule a collection for your recyclable waste"
    >
      <RequestPickupForm />
    </DashboardShell>
  );
}
