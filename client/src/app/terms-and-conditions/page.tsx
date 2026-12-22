import type { Metadata } from "next";
import { PublicLayout } from "@/components/public/public-layout";

export const metadata: Metadata = {
  title: "Terms and conditions",
  description: "Terms information for the EcoCollect assignment project.",
};

export default function TermsAndConditionsPage() {
  return (
    <PublicLayout>
      <main className="mx-auto min-h-[60vh] w-full max-w-3xl px-4 py-14 sm:px-6 sm:py-20">
        <p className="text-xs font-bold uppercase tracking-[0.15em] text-primary">
          EcoCollect · Project information
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
          Terms and conditions
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
          EcoCollect is an assignment project, and these notes are not final
          terms for a commercial or municipal service. The project operator
          should have complete terms reviewed and published before public
          launch.
        </p>
        <div className="mt-8 grid gap-6 text-sm leading-relaxed text-muted-foreground">
          <section>
            <h2 className="font-semibold text-foreground">
              Informational content
            </h2>
            <p className="mt-2">
              Category descriptions and recycling guidance are provided for
              general information. Accepted materials, preparation rules, and
              collection schedules may differ by location. Follow the
              instructions from your local waste authority or service provider.
            </p>
          </section>
          <section>
            <h2 className="font-semibold text-foreground">
              Service availability
            </h2>
            <p className="mt-2">
              Displayed services and categories depend on the project’s
              configuration and may change or be unavailable. The public site
              does not guarantee collection, recycling, or recovery of any
              particular material.
            </p>
          </section>
          <section>
            <h2 className="font-semibold text-foreground">
              Responsible use
            </h2>
            <p className="mt-2">
              Use account features only with information you are authorized to
              provide, and do not interfere with the operation or security of
              the project.
            </p>
          </section>
        </div>
      </main>
    </PublicLayout>
  );
}
