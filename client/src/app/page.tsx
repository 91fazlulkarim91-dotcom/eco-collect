import type { Metadata } from "next";
import { HomePage } from "@/components/public/home-page";
import { PublicLayout } from "@/components/public/public-layout";

export const metadata: Metadata = {
  title: "Smart Waste Collection & Recycling",
  description:
    "Discover clear waste collection information, active waste categories, and practical recycling guidance with EcoCollect.",
};

export default function Page() {
  return (
    <PublicLayout>
      <HomePage />
    </PublicLayout>
  );
}
