import {
  ArrowRight,
  CalendarCheck2,
  CheckCircle2,
  Earth,
  Leaf,
  MapPin,
  Recycle,
  ShieldCheck,
  Sprout,
  UsersRound,
} from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CategoryGrid } from "@/components/public/category-grid";
import { PageHero } from "@/components/public/page-hero";
import { SectionHeading } from "@/components/public/section-heading";

const environmentalImage =
  "https://images.pexels.com/photos/802221/pexels-photo-802221.jpeg?auto=compress&cs=tinysrgb&w=1600";

const reasons = [
  {
    icon: CalendarCheck2,
    title: "Collection made clear",
    description:
      "Understand the collection process and know what to prepare before pickup.",
  },
  {
    icon: Recycle,
    title: "Better sorting guidance",
    description:
      "Find practical guidance that helps keep reusable materials in circulation.",
  },
  {
    icon: MapPin,
    title: "Designed around communities",
    description:
      "A clear starting point for connecting residents with local waste services.",
  },
];

const steps = [
  {
    number: "01",
    icon: UsersRound,
    title: "Get connected",
    description:
      "Create an account to find the collection and recycling information available to your community.",
  },
  {
    number: "02",
    icon: Leaf,
    title: "Sort with confidence",
    description:
      "Check the active waste categories and follow local guidance for preparing materials.",
  },
  {
    number: "03",
    icon: Recycle,
    title: "Keep resources moving",
    description:
      "Separate recyclable materials so they have a better chance of being recovered and reused.",
  },
];

function HomePage() {
  return (
    <main>
      <PageHero
        eyebrow="A cleaner way forward"
        imageUrl={environmentalImage}
        title={
          <>
            Waste less.
            <br />
            Live more{" "}
            <span className="text-emerald-300">sustainably.</span>
          </>
        }
        description="EcoCollect brings collection and recycling guidance together, helping people make small, more responsible choices every day."
      >
        <ButtonLink href="/register" size="lg" className="bg-white text-primary hover:bg-emerald-50">
          Get started
          <ArrowRight aria-hidden="true" />
        </ButtonLink>
        <ButtonLink
          href="/waste-categories"
          size="lg"
          variant="outline"
          className="border-white/30 bg-white/10 text-white hover:bg-white/15 hover:text-white"
        >
          Explore waste categories
        </ButtonLink>
      </PageHero>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <SectionHeading
            eyebrow="Know what goes where"
            title="Make sorting feel simple"
            description="Explore the active waste categories available through EcoCollect and learn how to sort with more confidence."
          />
          <Link
            href="/waste-categories"
            className="mb-8 inline-flex shrink-0 items-center gap-2 text-sm font-semibold text-primary transition hover:gap-3"
          >
            View all categories
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </div>
        <CategoryGrid limit={3} showAllLink />
      </section>

      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Why EcoCollect"
            title="Good systems make good habits easier"
            description="A more useful waste experience starts with clear information, thoughtful services, and a shared sense of responsibility."
            centered
          />
          <div className="grid gap-4 md:grid-cols-3">
            {reasons.map(({ icon: Icon, title, description }) => (
              <Card
                key={title}
                className="group border-transparent bg-background shadow-none transition duration-300 hover:-translate-y-1 hover:border-border hover:bg-white hover:shadow-lg"
              >
                <CardContent className="p-6 sm:p-7">
                  <span className="grid size-12 place-items-center rounded-2xl bg-secondary text-primary transition group-hover:bg-primary group-hover:text-white">
                    <Icon aria-hidden="true" className="size-5" />
                  </span>
                  <h3 className="mt-5 text-lg font-semibold tracking-tight">
                    {title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:px-8">
        <div>
          <SectionHeading
            eyebrow="How it works"
            title="A few thoughtful steps can go a long way"
            description="EcoCollect is designed to make it easier to find information and take part in more responsible waste habits."
          />
          <ButtonLink href="/services" variant="outline">
            Explore our services
            <ArrowRight aria-hidden="true" />
          </ButtonLink>
        </div>
        <div className="grid gap-3">
          {steps.map(({ number, icon: Icon, title, description }) => (
            <div
              key={number}
              className="flex gap-4 rounded-2xl border border-border bg-white p-4 sm:p-5"
            >
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-moss text-primary">
                <Icon aria-hidden="true" className="size-5" />
              </span>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-emerald">
                  Step {number}
                </p>
                <h3 className="mt-1 text-base font-semibold">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  {description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-[#eaf5ee] py-16 sm:py-20">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-2 lg:items-center lg:px-8">
          <div
            role="img"
            aria-label="Reusable materials prepared for recycling"
            className="min-h-72 rounded-3xl bg-cover bg-center shadow-lg sm:min-h-96"
            style={{
              backgroundImage: `linear-gradient(180deg, rgb(15 23 42 / 5%), rgb(15 23 42 / 25%)), url("${environmentalImage}")`,
            }}
          />
          <div className="lg:pl-7">
            <Badge variant="success" className="mb-4">
              <Sprout aria-hidden="true" />
              Recycling awareness
            </Badge>
            <h2 className="text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
              Recycling starts with a better-informed choice.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground">
              Keeping materials clean and correctly separated helps make them
              easier to recover. Local rules can vary, so check the guidance
              available in your area before setting items out.
            </p>
            <div className="mt-6 grid gap-3">
              {[
                "Check local collection guidance",
                "Keep recyclable materials clean and dry",
                "Separate items by the accepted category",
              ].map((text) => (
                <p key={text} className="flex items-start gap-2.5 text-sm font-medium">
                  <CheckCircle2
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0 text-primary"
                  />
                  {text}
                </p>
              ))}
            </div>
            <Link
              href="/waste-categories"
              className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-primary transition hover:gap-3"
            >
              Learn about waste categories
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="rounded-3xl bg-[#102d1e] px-5 py-10 text-white sm:px-8 lg:px-12 lg:py-12">
          <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-200">
                The global challenge
              </p>
              <h2 className="mt-3 text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
                Progress begins with understanding the scale.
              </h2>
              <p className="mt-3 max-w-lg text-sm leading-relaxed text-white/65">
                These global estimates show why accessible waste services and
                thoughtful recycling habits matter.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                ["2.01B", "tonnes of municipal solid waste generated globally each year"],
                ["33%", "of global waste is not managed in an environmentally safe way"],
                ["3.40B", "tonnes of annual waste projected globally by 2050"],
              ].map(([value, description]) => (
                <div
                  key={value}
                  className="rounded-2xl border border-white/10 bg-white/[0.06] p-4 sm:p-5"
                >
                  <p className="text-3xl font-semibold tracking-tight text-emerald-200">
                    {value}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-white/70">
                    {description}
                  </p>
                </div>
              ))}
            </div>
          </div>
          <p className="mt-6 text-xs text-white/50">
            Source: World Bank,{" "}
            <a
              href="https://datatopics.worldbank.org/what-a-waste/"
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-4 transition hover:text-white"
            >
              What a Waste 2.0
            </a>
            . Global estimates, not EcoCollect service metrics.
          </p>
        </div>
      </section>

      <section className="px-4 pb-16 sm:px-6 sm:pb-20 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-7 overflow-hidden rounded-3xl border border-emerald-950/10 bg-white p-6 shadow-sm sm:p-9 lg:flex-row lg:items-center lg:justify-between lg:p-12">
          <div className="max-w-2xl">
            <span className="mb-4 grid size-11 place-items-center rounded-2xl bg-secondary text-primary">
              <Earth aria-hidden="true" className="size-5" />
            </span>
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Let’s make better habits part of everyday life.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
              Find guidance for your community and take the next step toward a
              cleaner, more circular future.
            </p>
          </div>
          <div className="flex shrink-0 flex-col gap-3 sm:flex-row">
            <ButtonLink href="/register" size="lg">
              Join EcoCollect
              <ArrowRight aria-hidden="true" />
            </ButtonLink>
            <ButtonLink href="/about" variant="outline" size="lg">
              About our mission
              <ShieldCheck aria-hidden="true" />
            </ButtonLink>
          </div>
        </div>
      </section>
    </main>
  );
}

export { HomePage };
