import { PaymentHistory } from "@/components/customer/payment-history";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default function CustomerPaymentsPage() {
  return (
    <DashboardShell
      title="Payments"
      description="Your collection invoices and payment history"
    >
      <PaymentHistory />
    </DashboardShell>
  );
}
