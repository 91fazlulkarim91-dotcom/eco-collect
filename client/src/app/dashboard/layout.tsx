import type { ReactNode } from "react";
import { RoleGuard } from "@/components/auth/role-guard";
import { PublicLayout } from "@/components/public/public-layout";

export default function CustomerDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <PublicLayout>
      <RoleGuard role="CUSTOMER">{children}</RoleGuard>
    </PublicLayout>
  );
}
