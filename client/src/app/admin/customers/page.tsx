import { CustomerManagement } from "@/components/admin/customer-management";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default function AdminCustomersPage() {
  return <DashboardShell title="Customers" description="Manage EcoCollect customer account access"><CustomerManagement /></DashboardShell>;
}
