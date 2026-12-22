import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/button";
import { CategoryGrid } from "@/components/public/category-grid";
import { PageHero } from "@/components/public/page-hero";
import { PublicLayout } from "@/components/public/public-layout";

export const metadata: Metadata = {
  title: "Waste Categories & Sorting Guide",
  description:
    "Explore active EcoCollect waste categories and find practical guidance for sorting recyclable materials.",
};

function WasteCategoriesPage() {
  return (
    <PublicLayout>
      <main>
        <PageHero
          compact
          eyebrow="Waste categories"
          imageUrl="https://images.pexels.com/photos/2409022/pexels-photo-2409022.jpeg?auto=compress&cs=tinysrgb&w=1600"
          title={
            <>
              Sort with more
              <br />
              confidence.
            </>
          }
          description="Browse the active waste categories provided by EcoCollect. Always check local collection guidance, as accepted materials vary by area."
        >
          <ButtonLink href="/services" variant="outline" size="lg" className="border-white/30 bg-white/10 text-white hover:bg-white/15 hover:text-white">
            View services
          </ButtonLink>
        </PageHero>

        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-18 lg:px-8">
          <div className="mb-8 max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.15em] text-primary">
              Active categories
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
              Find guidance for the materials you have
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
              This list is loaded from the EcoCollect categories service and
              includes only categories currently marked active.
            </p>
          </div>
          <CategoryGrid />
        </section>
      </main>
    </PublicLayout>
  );
}

export default WasteCategoriesPage;
