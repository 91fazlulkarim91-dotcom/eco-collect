import { OperatorManagement } from "@/components/admin/operator-management";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default function AdminOperatorsPage() {
  return (
    <DashboardShell
      title="Operators"
      description="Operator accounts and access"
    >
      <OperatorManagement />
    </DashboardShell>
  );
}
