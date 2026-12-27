import {
  BatteryCharging,
  Box,
  CupSoda,
  Leaf,
  Recycle,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import type { CSSProperties } from "react";
import { ButtonLink } from "@/components/ui/button";
import type { WasteCategory } from "@/services/categories";

function getSafeImageUrl(value?: string): string | undefined {
  if (!value) return undefined;
  if (/^\/category-images\/[a-z0-9-]+\.svg$/.test(value)) return value;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : undefined;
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
    ? { backgroundImage: `url("${imageUrl}")` }
    : undefined;

  return (
    <article id={category.slug} className="group relative flex min-h-72 flex-col overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-emerald-50 via-white to-lime-50 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg">
      {imageUrl ? (
        <div aria-hidden="true" className="absolute inset-0 bg-cover bg-center opacity-55 transition-transform duration-500 group-hover:scale-105" style={imageStyle} />
      ) : (
        <div aria-hidden="true" className="absolute -right-7 -top-7 grid size-40 place-items-center rounded-full bg-white/75 text-primary shadow-sm transition-transform duration-500 group-hover:scale-110">
          <Icon className="size-16 stroke-[1.25]" />
        </div>
      )}
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/65 to-slate-950/10" />
      <div className="relative z-10 mt-auto p-5">
        <span className="mb-3 inline-grid size-9 place-items-center rounded-xl bg-white/15 text-white ring-1 ring-white/20 backdrop-blur">
          <Icon aria-hidden="true" className="size-[18px]" />
        </span>
        <h3 className="text-lg font-semibold tracking-tight text-white">{category.name}</h3>
        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-white/80">{category.description}</p>
        {category.acceptedWasteExamples?.length ? <p className="mt-2 line-clamp-1 text-xs text-white/70">Examples: {category.acceptedWasteExamples.join(", ")}</p> : null}
        <p className="mt-3 text-sm font-bold text-white">৳{(category.unitPrice ?? 0).toLocaleString("en-BD")} / kg</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <ButtonLink href={`/waste-categories#${encodeURIComponent(category.slug)}`} size="sm" variant="outline" className="border-white/40 bg-white/10 text-white hover:bg-white/20 hover:text-white">Learn more</ButtonLink>
          <ButtonLink href="/dashboard/request-pickup" size="sm" className="bg-white text-primary hover:bg-emerald-50">Request pickup</ButtonLink>
        </div>
      </div>
    </article>
  );
}

export { CategoryCard };
