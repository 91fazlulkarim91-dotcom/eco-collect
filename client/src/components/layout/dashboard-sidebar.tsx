"use client";

import { Dialog } from "@base-ui/react/dialog";
import {
  CircleHelp,
  ClipboardList,
  CreditCard,
  LayoutDashboard,
  Leaf,
  MapPin,
  PackagePlus,
  Settings2,
  Tags,
  Truck,
  Users,
  UserRound,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Brand } from "./navbar";

const customerNavigationGroups = [
  {
    label: "Workspace",
    items: [
      { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
      { label: "Request a pickup", href: "/dashboard/request-pickup", icon: PackagePlus },
      { label: "My requests", href: "/dashboard/requests", icon: Truck },
      { label: "Payments", href: "/dashboard/payments", icon: CreditCard },
      { label: "Profile", href: "/dashboard/profile", icon: UserRound },
    ],
  },
];

function SidebarNavigation({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const navigationGroups = pathname.startsWith("/admin")
    ? [
        {
          label: "Overview",
          items: [
            {
              label: "Dashboard",
              href: "/admin/dashboard",
              icon: LayoutDashboard,
            },
          ],
        },
        {
          label: "Management",
          items: [
            { label: "Categories", href: "/admin/categories", icon: Tags },
            { label: "Operators", href: "/admin/operators", icon: Users },
            { label: "Customers", href: "/admin/customers", icon: UserRound },
            { label: "Service areas", href: "/admin/areas", icon: MapPin },
            {
              label: "Requests",
              href: "/admin/requests",
              icon: ClipboardList,
            },
          ],
        },
      ]
    : customerNavigationGroups;

  return (
    <nav aria-label="Dashboard navigation" className="grid gap-7">
      {navigationGroups.map((group) => (
        <div key={group.label}>
          <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            {group.label}
          </p>
          <ul className="grid gap-1">
            {group.items.map(({ label, href, icon: Icon }) => {
              const active =
                pathname === href ||
                (href !== "/dashboard" && pathname.startsWith(href));

              return (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex min-h-10 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors",
                      active
                        ? "bg-secondary text-primary"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    <Icon aria-hidden="true" className="size-[18px]" />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col px-4 py-5">
      <div className="mb-9 px-2">
        <Brand />
      </div>
      <SidebarNavigation onNavigate={onNavigate} />
      <div className="mt-auto grid gap-1 border-t border-border pt-4">
        <Link
          href="/settings"
          onClick={onNavigate}
          className="flex min-h-10 items-center gap-3 rounded-xl px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <Settings2 aria-hidden="true" className="size-[18px]" />
          Settings
        </Link>
        <Link
          href="/help"
          onClick={onNavigate}
          className="flex min-h-10 items-center gap-3 rounded-xl px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <CircleHelp aria-hidden="true" className="size-[18px]" />
          Help center
        </Link>
        <div className="mt-4 flex items-center gap-3 rounded-2xl bg-moss p-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white text-primary">
            <Leaf aria-hidden="true" className="size-[18px]" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-foreground">Small steps,</p>
            <p className="truncate text-xs text-muted-foreground">lasting impact.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

type DashboardSidebarProps = {
  mobileOpen: boolean;
  onMobileOpenChange: (open: boolean) => void;
};

function DashboardSidebar({
  mobileOpen,
  onMobileOpenChange,
}: DashboardSidebarProps) {
  return (
    <>
      <aside className="sticky top-0 hidden h-screen w-[264px] shrink-0 border-r border-border bg-card md:block">
        <SidebarContent />
      </aside>
      <Dialog.Root open={mobileOpen} onOpenChange={onMobileOpenChange}>
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-[2px] data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 md:hidden" />
          <Dialog.Viewport className="fixed inset-0 z-50 flex md:hidden">
            <Dialog.Popup className="h-full w-[min(84vw,300px)] bg-card shadow-2xl outline-none data-[ending-style]:-translate-x-4 data-[ending-style]:opacity-0 data-[starting-style]:-translate-x-4 data-[starting-style]:opacity-0">
              <Dialog.Title className="sr-only">
                Dashboard navigation
              </Dialog.Title>
              <div className="flex items-center justify-end px-4 pt-3">
                <Dialog.Close
                  aria-label="Close dashboard navigation"
                  className="grid size-9 place-items-center rounded-lg text-muted-foreground hover:bg-muted"
                >
                  <X aria-hidden="true" className="size-4" />
                </Dialog.Close>
              </div>
              <SidebarContent onNavigate={() => onMobileOpenChange(false)} />
            </Dialog.Popup>
          </Dialog.Viewport>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}

export { DashboardSidebar };
