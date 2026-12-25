import { ArrowLeft, ArrowRight, XCircle } from "lucide-react";
import { PublicLayout } from "@/components/public/public-layout";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata = {
  title: "Payment Cancelled",
  description: "Your EcoCollect Premium checkout was cancelled.",
};

function CancelPage() {
  return (
    <PublicLayout>
      <main className="mx-auto flex w-full max-w-7xl flex-1 items-center px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        <Card className="mx-auto w-full max-w-xl shadow-[0_24px_60px_-36px_rgba(15,23,42,0.22)]">
          <CardHeader className="items-center px-6 pt-10 text-center sm:px-8">
            <span className="mb-2 grid size-16 place-items-center rounded-2xl bg-amber-50 text-amber-700">
              <XCircle aria-hidden="true" className="size-8" />
            </span>
            <Badge variant="warning">Checkout cancelled</Badge>
            <CardTitle className="mt-3 text-2xl sm:text-3xl">
              Your payment was cancelled
            </CardTitle>
            <CardDescription className="max-w-md">
              No charges were made to your card, and your account has not been
              upgraded to Premium. You can return to the pricing page whenever
              you&apos;re ready to try again.
            </CardDescription>
          </CardHeader>

          <CardContent className="px-6 sm:px-8">
            <div className="rounded-xl border border-border bg-muted/40 px-4 py-3 text-center text-xs leading-relaxed text-muted-foreground">
              You can continue using your Standard EcoCollect account for free.
              If you experienced an issue during checkout, please try again or
              contact support.
            </div>
          </CardContent>

          <CardFooter className="flex flex-col gap-3 px-6 py-5 sm:flex-row sm:justify-center sm:px-8">
            <ButtonLink href="/pricing" size="lg">
              <ArrowLeft aria-hidden="true" />
              Return to pricing
            </ButtonLink>
            <ButtonLink href="/dashboard" variant="outline" size="lg">
              Go to dashboard
              <ArrowRight aria-hidden="true" />
            </ButtonLink>
          </CardFooter>
        </Card>
      </main>
    </PublicLayout>
  );
}

export default CancelPage;
