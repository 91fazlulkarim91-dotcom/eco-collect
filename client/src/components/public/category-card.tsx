import {
  BatteryCharging,
  Box,
  CupSoda,
  Leaf,
  Recycle,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import type { CSSProperties } from "react";
import type { WasteCategory } from "@/services/categories";

function getSafeImageUrl(value?: string): string | undefined {
  if (!value) {
    return undefined;
  }

  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:"
      ? url.toString()
      : undefined;
  } catch {
    return undefined;
  }
}

const iconByName: Record<string, LucideIcon> = {
  battery: BatteryCharging,
  box: Box,
  compost: Leaf,
  container: CupSoda,
  recycle: Recycle,
  waste: Trash2,
};

function CategoryCard({ category }: { category: WasteCategory }) {
  const Icon = iconByName[category.icon?.toLowerCase() ?? ""] ?? Recycle;
  const imageUrl = getSafeImageUrl(category.imageUrl);
  const imageStyle: CSSProperties | undefined = imageUrl
    ? {
        backgroundImage: `linear-gradient(180deg, rgb(15 23 42 / 5%) 0%, rgb(15 23 42 / 52%) 100%), url("${imageUrl}")`,
      }
    : undefined;

  return (
    <Link
      id={category.slug}
      href={`/waste-categories#${encodeURIComponent(category.slug)}`}
      className="group relative flex min-h-64 flex-col justify-end overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-emerald-50 via-white to-lime-50 p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/25 sm:min-h-72"
    >
      {category.imageUrl ? (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-105"
          style={imageStyle}
        />
      ) : (
        <div
          aria-hidden="true"
          className="absolute -right-7 -top-7 grid size-40 place-items-center rounded-full bg-white/75 text-primary shadow-sm transition-transform duration-500 group-hover:scale-110"
        >
          <Icon className="size-16 stroke-[1.25]" />
        </div>
      )}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/10 to-transparent"
      />
      <div className="relative z-10">
        <span className="mb-3 inline-grid size-9 place-items-center rounded-xl bg-white/15 text-white ring-1 ring-white/20 backdrop-blur">
          <Icon aria-hidden="true" className="size-[18px]" />
        </span>
        <h3 className="text-lg font-semibold tracking-tight text-white">
          {category.name}
        </h3>
        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-white/80">
          {category.description}
        </p>
        <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-white">
          Sorting guidance
          <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">
            →
          </span>
        </span>
      </div>
    </Link>
  );
}

export { CategoryCard };
