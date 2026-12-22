import { CustomerProfile } from "@/components/customer/customer-profile";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default function CustomerProfilePage() {
  return (
    <DashboardShell
      title="Profile"
      description="Your EcoCollect customer account"
    >
      <CustomerProfile />
    </DashboardShell>
  );
}
