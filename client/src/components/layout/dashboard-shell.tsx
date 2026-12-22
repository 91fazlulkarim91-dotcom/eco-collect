"use client";

import { useState, type ReactNode } from "react";
import { DashboardHeader } from "@/components/layout/dashboard-header";
import { DashboardSidebar } from "@/components/layout/dashboard-sidebar";

type DashboardShellProps = {
  title: string;
  description?: string;
  children: ReactNode;
};

function DashboardShell({
  title,
  description,
  children,
}: DashboardShellProps) {
  const [mobileNavigationOpen, setMobileNavigationOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-background">
      <DashboardSidebar
        mobileOpen={mobileNavigationOpen}
        onMobileOpenChange={setMobileNavigationOpen}
      />
      <div className="min-w-0 flex-1">
        <DashboardHeader
          title={title}
          description={description}
          onMenuClick={() => setMobileNavigationOpen(true)}
        />
        <main className="mx-auto w-full max-w-[1440px] p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}

export { DashboardShell };
