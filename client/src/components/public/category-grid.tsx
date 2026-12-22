"use client";

import { AlertCircle, ArrowRight, Recycle } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useWasteCategories } from "@/hooks/use-waste-categories";
import { CategoryCard } from "./category-card";

type CategoryGridProps = {
  limit?: number;
  showAllLink?: boolean;
};

function CategoryGrid({ limit, showAllLink = false }: CategoryGridProps) {
  const { status, categories, retry } = useWasteCategories();
  const visibleCategories =
    limit === undefined ? categories : categories.slice(0, limit);

  if (status === "loading") {
    return (
      <div
        role="status"
        aria-label="Loading active waste categories"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        {Array.from({ length: limit ?? 6 }, (_, index) => (
          <Skeleton
            key={index}
            className="min-h-64 rounded-2xl sm:min-h-72"
          />
        ))}
      </div>
    );
  }

  if (status === "error") {
    return (
      <Card className="flex flex-col items-center px-6 py-10 text-center">
        <span className="grid size-12 place-items-center rounded-2xl bg-amber-50 text-amber-700">
          <AlertCircle aria-hidden="true" className="size-5" />
        </span>
        <h3 className="mt-4 text-base font-semibold">Categories aren’t available right now</h3>
        <p className="mt-1 max-w-md text-sm leading-relaxed text-muted-foreground">
          We couldn’t reach the waste categories service. Please try again in a moment.
        </p>
        <Button type="button" variant="outline" size="sm" className="mt-5" onClick={retry}>
          Try again
        </Button>
      </Card>
    );
  }

  if (visibleCategories.length === 0) {
    return (
      <Card className="flex flex-col items-center px-6 py-10 text-center">
        <span className="grid size-12 place-items-center rounded-2xl bg-secondary text-primary">
          <Recycle aria-hidden="true" className="size-5" />
        </span>
        <h3 className="mt-4 text-base font-semibold">No active categories yet</h3>
        <p className="mt-1 max-w-md text-sm leading-relaxed text-muted-foreground">
          Check back soon for local sorting guidance.
        </p>
      </Card>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {visibleCategories.map((category) => (
        <CategoryCard key={category.id} category={category} />
      ))}
      {showAllLink ? (
        <ButtonLink
          href="/waste-categories"
          variant="outline"
          className="min-h-64 flex-col gap-3 rounded-2xl border-dashed text-center sm:min-h-72"
        >
          <span className="grid size-11 place-items-center rounded-full bg-secondary text-primary">
            <ArrowRight aria-hidden="true" className="size-5" />
          </span>
          <span>Explore all categories</span>
        </ButtonLink>
      ) : null}
    </div>
  );
}

export { CategoryGrid };
