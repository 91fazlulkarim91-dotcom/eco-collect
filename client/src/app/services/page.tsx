import type { Metadata } from "next";
import {
  ArrowRight,
  ClipboardCheck,
  Compass,
  Recycle,
  UsersRound,
} from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PageHero } from "@/components/public/page-hero";
import { PublicLayout } from "@/components/public/public-layout";
import { SectionHeading } from "@/components/public/section-heading";
import { CategoryGrid } from "@/components/public/category-grid";

export const metadata: Metadata = {
  title: "Waste Collection & Recycling Services",
  description:
    "Explore EcoCollect’s approach to collection information, category guidance, and community recycling.",
};

const services = [
  {
    icon: ClipboardCheck,
    title: "Collection information",
    description:
      "Find a clear starting point for understanding collection preparation and service information.",
    label: "Collection guidance",
  },
  {
    icon: Recycle,
    title: "Sorting and recycling",
    description:
      "Browse active material categories and follow local instructions for preparing recyclables.",
    label: "Material guidance",
  },
  {
    icon: Compass,
    title: "Local service discovery",
    description:
      "Explore service-area information as it becomes available for your community.",
    label: "Community focused",
  },
  {
    icon: UsersRound,
    title: "Community awareness",
    description:
      "Share practical habits that can help people reduce avoidable waste in everyday life.",
    label: "Shared progress",
  },
];

function ServicesPage() {
  return (
    <PublicLayout>
      <main>
        <PageHero
          compact
          eyebrow="EcoCollect services"
          imageUrl="https://images.pexels.com/photos/802221/pexels-photo-802221.jpeg?auto=compress&cs=tinysrgb&w=1600"
          title={
            <>
              Helpful guidance
              <br />
              for a circular future.
            </>
          }
          description="Explore the ways EcoCollect helps people find collection information, sort materials, and build more sustainable everyday habits."
        >
          <ButtonLink href="/waste-categories" size="lg">
            Browse waste categories
            <ArrowRight aria-hidden="true" />
          </ButtonLink>
        </PageHero>

        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <SectionHeading
            eyebrow="What you can explore"
            title="Practical support for everyday decisions"
            description="EcoCollect’s public services are designed to make information easier to understand. Availability and collection rules can vary by location."
          />
          <div className="grid gap-4 sm:grid-cols-2">
            {services.map(({ icon: Icon, title, description, label }) => (
              <Card
                key={title}
                className="group shadow-none transition duration-300 hover:-translate-y-1 hover:shadow-lg"
              >
                <CardContent className="flex h-full flex-col p-6 sm:p-7">
                  <div className="flex items-start justify-between gap-4">
                    <span className="grid size-12 place-items-center rounded-2xl bg-secondary text-primary">
                      <Icon aria-hidden="true" className="size-5" />
                    </span>
                    <span className="rounded-full bg-muted px-3 py-1 text-[11px] font-semibold text-muted-foreground">
                      {label}
                    </span>
                  </div>
                  <h2 className="mt-6 text-xl font-semibold tracking-tight">
                    {title}
                  </h2>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
                    {description}
                  </p>
                  <ButtonLink
                    href="/waste-categories"
                    variant="link"
                    className="mt-5 w-fit px-0"
                  >
                    Explore guidance
                    <ArrowRight
                      aria-hidden="true"
                      className="transition-transform group-hover:translate-x-1"
                    />
                  </ButtonLink>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        <section className="bg-white py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <SectionHeading
              eyebrow="Available materials"
              title="Browse active collection categories"
              description="See current accepted materials and rates loaded from EcoCollect’s category service. Battery and electronic items require careful handling; damaged or leaking hazardous items need specialist local guidance."
            />
            <CategoryGrid limit={12} />
          </div>
        </section>

        <section className="bg-[#eaf5ee] py-16 sm:py-20">
          <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-[1fr_auto] lg:items-center lg:px-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.15em] text-primary">
                Start with one change
              </p>
              <h2 className="mt-2 max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">
                The right information can make a good habit stick.
              </h2>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                Find the categories and guidance available through EcoCollect.
              </p>
            </div>
            <ButtonLink href="/register" size="lg">
              Join EcoCollect
              <ArrowRight aria-hidden="true" />
            </ButtonLink>
          </div>
        </section>
      </main>
    </PublicLayout>
  );
}

export default ServicesPage;
