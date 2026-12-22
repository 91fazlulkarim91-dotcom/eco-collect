"use client";

import { Bell, Menu, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type DashboardHeaderProps = {
  title: string;
  description?: string;
  onMenuClick: () => void;
};

function DashboardHeader({
  title,
  description,
  onMenuClick,
}: DashboardHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur-xl">
      <div className="flex min-h-[76px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            aria-label="Open dashboard navigation"
            className="md:hidden"
            onClick={onMenuClick}
          >
            <Menu aria-hidden="true" />
          </Button>
          <div className="min-w-0">
            <h1 className="truncate text-lg font-semibold tracking-tight text-foreground">
              {title}
            </h1>
            {description ? (
              <p className="hidden truncate text-xs text-muted-foreground sm:block">
                {description}
              </p>
            ) : null}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <label className="relative hidden w-52 lg:block">
            <span className="sr-only">Search workspace</span>
            <Search
              aria-hidden="true"
              className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              type="search"
              placeholder="Search"
              className="h-10 rounded-xl pl-9"
            />
          </label>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Notifications"
            className="relative"
          >
            <Bell aria-hidden="true" />
            <span className="absolute right-2 top-2 size-1.5 rounded-full bg-emerald ring-2 ring-background" />
          </Button>
          <span
            aria-label="Workspace profile"
            className="grid size-9 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground"
          >
            EC
          </span>
        </div>
      </div>
    </header>
  );
}

export { DashboardHeader };
