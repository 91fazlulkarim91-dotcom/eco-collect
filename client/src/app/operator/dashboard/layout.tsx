import type { ReactNode } from "react";
import { RoleGuard } from "@/components/auth/role-guard";
import { PublicLayout } from "@/components/public/public-layout";

export default function OperatorDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <PublicLayout>
      <RoleGuard role="OPERATOR">{children}</RoleGuard>
    </PublicLayout>
  );
}
