import { ArrowRight } from "lucide-react";
import { PageHero } from "@/components/public/page-hero";
import { PricingPlans } from "@/components/public/pricing-plans";
import { PublicLayout } from "@/components/public/public-layout";
import { SectionHeading } from "@/components/public/section-heading";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export const metadata = {
  title: "Pricing & Subscription Plans",
  description:
    "Upgrade to EcoCollect Premium for priority pickups, unlimited collection requests, and detailed recycling insights.",
};

const faqs = [
  {
    question: "How does billing work?",
    answer:
      "Premium is billed on a recurring monthly cycle through Stripe Checkout. You will see the exact verified price and billing summary before confirming payment.",
  },
  {
    question: "Can I cancel my subscription anytime?",
    answer:
      "Yes. You can manage or cancel your subscription at any time. Your Premium benefits remain available through the end of your current billing period.",
  },
  {
    question: "Do I need an account before subscribing?",
    answer:
      "Yes. Subscriptions are securely linked to your EcoCollect account so your benefits and billing history stay private to you.",
  },
  {
    question: "Are individual pickup fees separate?",
    answer:
      "Existing pickup invoices remain tracked in your Payments dashboard. Your Premium subscription unlocks enhanced scheduling, analytics, and priority support.",
  },
];

function PricingPage() {
  return (
    <PublicLayout>
      <main>
        <PageHero
          compact
          eyebrow="Simple, transparent pricing"
          imageUrl="https://images.pexels.com/photos/3735218/pexels-photo-3735218.jpeg?auto=compress&cs=tinysrgb&w=1600"
          title={
            <>
              Make every pickup
              <br />
              effortless and smarter.
            </>
          }
          description="Start free with EcoCollect Standard, or upgrade to Premium for priority scheduling, recycling analytics, and dedicated sustainability tools."
        />

        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <SectionHeading
            eyebrow="Subscription plans"
            title="Choose the plan that fits your routine"
            description="Straightforward plans with secure Stripe Checkout and zero hidden fees. The final amount is always verified on the server by Stripe."
          />
          <PricingPlans />
        </section>

        <section className="border-t border-border/70 bg-card/60 py-16 sm:py-20">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <SectionHeading
              eyebrow="Common questions"
              title="Everything you should know"
              description="Quick answers about EcoCollect Premium subscriptions and Stripe billing."
            />
            <div className="grid gap-4 sm:grid-cols-2">
              {faqs.map(({ question, answer }) => (
                <Card key={question} className="shadow-none">
                  <CardContent className="p-6">
                    <h3 className="text-base font-semibold tracking-tight text-foreground">
                      {question}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {answer}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-[#eaf5ee] py-16 sm:py-20">
          <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-[1fr_auto] lg:items-center lg:px-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.15em] text-primary">
                Questions about EcoCollect?
              </p>
              <h2 className="mt-2 max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">
                Explore our services before you upgrade.
              </h2>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                Review active waste categories and community recycling guidance
                available in your area.
              </p>
            </div>
            <ButtonLink href="/services" size="lg" variant="outline">
              Explore services
              <ArrowRight aria-hidden="true" />
            </ButtonLink>
          </div>
        </section>
      </main>
    </PublicLayout>
  );
}

export default PricingPage;
