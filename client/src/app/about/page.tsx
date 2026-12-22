import type { Metadata } from "next";
import { ArrowRight, Earth, HeartHandshake, Leaf, Recycle } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PageHero } from "@/components/public/page-hero";
import { PublicLayout } from "@/components/public/public-layout";
import { SectionHeading } from "@/components/public/section-heading";

export const metadata: Metadata = {
  title: "About EcoCollect",
  description:
    "Learn about EcoCollect’s community-focused approach to waste collection and recycling.",
};

const principles = [
  {
    icon: HeartHandshake,
    title: "People first",
    description:
      "Make useful information easier to find and services simpler to understand.",
  },
  {
    icon: Recycle,
    title: "Circular by design",
    description:
      "Support habits that keep materials in use and reduce avoidable waste.",
  },
  {
    icon: Earth,
    title: "Community minded",
    description:
      "Recognize that local knowledge and local collection guidance matter.",
  },
];

function AboutPage() {
  return (
    <PublicLayout>
      <main>
        <PageHero
          compact
          eyebrow="About EcoCollect"
          imageUrl="https://images.pexels.com/photos/1108572/pexels-photo-1108572.jpeg?auto=compress&cs=tinysrgb&w=1600"
          title={
            <>
              Better waste habits,
              <br />
              built together.
            </>
          }
          description="EcoCollect is designed to make waste collection and recycling information more approachable for the people and communities who use it."
        >
          <ButtonLink href="/services" size="lg">
            Explore our services
            <ArrowRight aria-hidden="true" />
          </ButtonLink>
        </PageHero>

        <section className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[1fr_0.85fr] lg:items-center lg:px-8">
          <div>
            <SectionHeading
              eyebrow="Our purpose"
              title="Make the responsible choice easier to find"
              description="Waste systems can feel complicated. EcoCollect brings clear category information and service guidance into one approachable public experience."
            />
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
              Our focus is clarity: help people understand what can be collected,
              how materials should be prepared, and where to find community
              information. Local rules vary, so EcoCollect is designed to make
              that local guidance easier to surface.
            </p>
          </div>
          <Card className="overflow-hidden border-0 bg-[#eaf5ee] shadow-none">
            <CardContent className="p-6 sm:p-8">
              <span className="grid size-12 place-items-center rounded-2xl bg-white text-primary shadow-sm">
                <Leaf aria-hidden="true" className="size-6" />
              </span>
              <p className="mt-6 text-2xl font-semibold leading-snug tracking-tight text-foreground sm:text-3xl">
                “A cleaner community starts with small, informed steps.”
              </p>
              <p className="mt-4 text-sm text-muted-foreground">
                The EcoCollect approach
              </p>
            </CardContent>
          </Card>
        </section>

        <section className="bg-white py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <SectionHeading
              eyebrow="What guides us"
              title="Thoughtful by nature"
              description="Our public experience is built around a few simple principles."
              centered
            />
            <div className="grid gap-4 md:grid-cols-3">
              {principles.map(({ icon: Icon, title, description }) => (
                <Card key={title} className="shadow-none">
                  <CardContent className="p-6">
                    <span className="grid size-11 place-items-center rounded-xl bg-secondary text-primary">
                      <Icon aria-hidden="true" className="size-5" />
                    </span>
                    <h2 className="mt-5 text-lg font-semibold">{title}</h2>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {description}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="flex flex-col gap-6 rounded-3xl bg-primary p-6 text-white sm:flex-row sm:items-center sm:justify-between sm:p-9">
            <div>
              <p className="text-sm font-semibold text-emerald-100">
                Make a difference close to home
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
                Find the information your community needs.
              </h2>
            </div>
            <ButtonLink
              href="/waste-categories"
              variant="outline"
              size="lg"
              className="shrink-0 border-white/30 bg-white/10 text-white hover:bg-white/15 hover:text-white"
            >
              Browse categories
              <ArrowRight aria-hidden="true" />
            </ButtonLink>
          </div>
        </section>
      </main>
    </PublicLayout>
  );
}

export default AboutPage;
