import type { Metadata } from "next";
import { PublicLayout } from "@/components/public/public-layout";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "Privacy information for the EcoCollect assignment project.",
};

export default function PrivacyPolicyPage() {
  return (
    <PublicLayout>
      <main className="mx-auto min-h-[60vh] w-full max-w-3xl px-4 py-14 sm:px-6 sm:py-20">
        <p className="text-xs font-bold uppercase tracking-[0.15em] text-primary">
          EcoCollect · Project information
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
          Privacy policy
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
          This site is an assignment project. Its final privacy practices have
          not been established for a public service, so this page is not a
          substitute for a production privacy notice.
        </p>
        <div className="mt-8 grid gap-6 text-sm leading-relaxed text-muted-foreground">
          <section>
            <h2 className="font-semibold text-foreground">
              Information and account features
            </h2>
            <p className="mt-2">
              If account registration or sign-in is enabled in your environment,
              information submitted through those forms is handled by the
              configured authentication and database services. The project
              operator should document the exact information collected, its
              purpose, retention period, and applicable user rights before
              production.
            </p>
          </section>
          <section>
            <h2 className="font-semibold text-foreground">
              Category and service information
            </h2>
            <p className="mt-2">
              Waste-category information is retrieved from the configured
              EcoCollect API. Contact details and social profile links are
              optional public configuration values supplied by the site
              operator.
            </p>
          </section>
          <section>
            <h2 className="font-semibold text-foreground">
              Before using this project
            </h2>
            <p className="mt-2">
              Do not submit sensitive personal information. Before this project
              is used as a public service, its operator must publish a complete
              privacy notice that reflects the deployed services and applicable
              law.
            </p>
          </section>
        </div>
      </main>
    </PublicLayout>
  );
}
