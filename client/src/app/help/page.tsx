import type { Metadata } from "next";
import { HelpPage } from "@/components/public/help-page";
import { PublicLayout } from "@/components/public/public-layout";

export const metadata: Metadata = {
  title: "Help",
  description: "EcoCollect support information and frequently asked questions.",
};

export default function HelpRoute() {
  return (
    <PublicLayout>
      <HelpPage />
    </PublicLayout>
  );
}
