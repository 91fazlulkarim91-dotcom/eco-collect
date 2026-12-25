import { Suspense } from "react";
import {
  CheckoutSuccess,
  CheckoutSuccessFallback,
} from "@/components/public/checkout-success";
import { PublicLayout } from "@/components/public/public-layout";

export const metadata = {
  title: "Payment Status",
  description: "Verify your EcoCollect Premium Stripe Checkout session status.",
};

function SuccessPage() {
  return (
    <PublicLayout>
      <main className="mx-auto flex w-full max-w-7xl flex-1 items-center px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        <Suspense fallback={<CheckoutSuccessFallback />}>
          <CheckoutSuccess />
        </Suspense>
      </main>
    </PublicLayout>
  );
}

export default SuccessPage;
