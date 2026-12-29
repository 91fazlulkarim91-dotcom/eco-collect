import { CircleHelp, Mail, MessageCircle } from "lucide-react";
import { publicContact } from "@/lib/public-site";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const faqs = [
  {
    question: "How do I request a waste pickup?",
    answer: "Sign in, open Request a pickup, select the waste categories and service area, review the estimated fee, then submit your request.",
  },
  {
    question: "Where can I see my payment status?",
    answer: "Open My requests or Payments from your customer dashboard. Payment status is shown from the backend payment record.",
  },
  {
    question: "Why is a payment still pending?",
    answer: "Stripe checkout can take time to confirm. Keep the request page open or reload after the webhook has been processed.",
  },
  {
    question: "Can I retry a failed or unpaid checkout?",
    answer: "When the request payment is unpaid or failed, open the request detail page and use the secure Stripe checkout button.",
  },
];

function HelpPage() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-8">
        <p className="text-sm font-semibold text-primary">EcoCollect support</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Help & FAQs</h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          Find answers about requests, payments, account access, and collection status.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <div className="grid gap-4">
          {faqs.map((faq) => (
            <Card key={faq.question}>
              <CardHeader><CardTitle className="flex items-center gap-2"><CircleHelp aria-hidden="true" />{faq.question}</CardTitle></CardHeader>
              <CardContent><p className="text-sm leading-6 text-muted-foreground">{faq.answer}</p></CardContent>
            </Card>
          ))}
        </div>
        <div className="grid gap-4">
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><MessageCircle aria-hidden="true" />Account help</CardTitle></CardHeader>
            <CardContent className="grid gap-3 text-sm text-muted-foreground">
              <p>Sign in to access your dashboard, requests, payments, and profile.</p>
              <ButtonLink href="/login" variant="outline">Sign in</ButtonLink>
              <ButtonLink href="/dashboard" variant="outline">Open dashboard</ButtonLink>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><Mail aria-hidden="true" />Contact</CardTitle></CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              {publicContact.email ? (
                <a href={`mailto:${publicContact.email}`} className="font-semibold text-primary hover:underline">{publicContact.email}</a>
              ) : (
                <p>No public support email is configured. Use your account dashboard or sign in for account-specific help.</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}

export { HelpPage };
