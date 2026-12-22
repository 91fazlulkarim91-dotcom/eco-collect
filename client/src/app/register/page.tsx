import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";
import { PublicLayout } from "@/components/public/public-layout";

export const metadata: Metadata = {
  title: "Create an account",
  robots: { index: false, follow: false },
};

export default function RegisterPage() {
  return (
    <PublicLayout>
      <main className="grid min-h-[65vh] place-items-center bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-emerald-50 via-background to-background px-4 py-14">
        <AuthForm mode="register" />
      </main>
    </PublicLayout>
  );
}
