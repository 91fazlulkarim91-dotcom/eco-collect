import { RequestDetail } from "@/components/customer/request-detail";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export const instant = false;

export default async function CustomerRequestPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <DashboardShell
      title="Request details"
      description="Your collection request and status timeline"
    >
      <RequestDetail requestId={id} />
    </DashboardShell>
  );
}
