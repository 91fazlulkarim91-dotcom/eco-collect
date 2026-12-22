import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

function Skeleton({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      className={cn("animate-pulse rounded-lg bg-muted", className)}
      {...props}
    />
  );
}

function TableSkeleton({
  rows = 4,
  columns = 4,
}: {
  rows?: number;
  columns?: number;
}) {
  return (
    <div
      role="status"
      aria-label="Loading table"
      className="overflow-hidden rounded-2xl border border-border bg-card"
    >
      <div className="flex gap-4 border-b border-border bg-muted/50 px-5 py-4">
        {Array.from({ length: columns }, (_, index) => (
          <Skeleton
            key={`heading-${index}`}
            className="h-3 flex-1"
            style={{ maxWidth: index === 0 ? 120 : 84 }}
          />
        ))}
      </div>
      <div className="divide-y divide-border">
        {Array.from({ length: rows }, (_, row) => (
          <div key={row} className="flex gap-4 px-5 py-5">
            {Array.from({ length: columns }, (_, column) => (
              <Skeleton
                key={`${row}-${column}`}
                className="h-4 flex-1"
                style={{ maxWidth: column === 0 ? 160 : 96 }}
              />
            ))}
          </div>
        ))}
      </div>
      <span className="sr-only">Loading content</span>
    </div>
  );
}

export { Skeleton, TableSkeleton };
