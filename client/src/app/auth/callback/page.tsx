import type { Metadata } from "next";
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
        <AuthRedirect />
      </main>
    </PublicLayout>
  );
}
