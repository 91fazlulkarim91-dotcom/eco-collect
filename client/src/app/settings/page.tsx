import type { Metadata } from "next";
import { SettingsPage } from "@/components/public/settings-page";
import { PublicLayout } from "@/components/public/public-layout";

export const metadata: Metadata = {
  title: "Settings",
  description: "Manage your EcoCollect account preferences.",
};

export default function SettingsRoute() {
  return (
    <PublicLayout>
      <SettingsPage />
    </PublicLayout>
  );
}
