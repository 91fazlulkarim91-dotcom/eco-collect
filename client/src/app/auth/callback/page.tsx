import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthRedirect } from "@/components/auth/auth-redirect";
import { PublicLayout } from "@/components/public/public-layout";

export const metadata: Metadata = {
  title: "Completing sign-in",
  robots: { index: false, follow: false },
};

export default function AuthCallbackPage() {
  return (
    <PublicLayout>
      <main>
        <Suspense fallback={<div className="grid min-h-[45vh] place-items-center text-sm text-muted-foreground">Completing secure sign-in…</div>}>
          <AuthRedirect />
        </Suspense>
      </main>
    </PublicLayout>
  );
}
