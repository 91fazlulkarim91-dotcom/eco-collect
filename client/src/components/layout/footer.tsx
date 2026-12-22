"use client";

import { Leaf, Mail, MapPin, Phone } from "lucide-react";
import Link from "next/link";
import { useWasteCategories } from "@/hooks/use-waste-categories";
import { publicContact, publicSocialLinks } from "@/lib/public-site";

function FooterCategories() {
  const { status, categories } = useWasteCategories();

  if (status === "loading") {
    return <p className="text-sm text-white/55">Loading categories…</p>;
  }

  if (status !== "success" || categories.length === 0) {
    return (
      <Link
        href="/waste-categories"
        className="text-sm text-white/70 transition hover:text-white"
      >
        Browse all categories
      </Link>
    );
  }

  return (
    <ul className="grid gap-2.5">
      {categories.slice(0, 5).map((category) => (
        <li key={category.id}>
          <Link
            href={`/waste-categories#${encodeURIComponent(category.slug)}`}
            className="text-sm text-white/70 transition hover:text-white"
          >
            {category.name}
          </Link>
        </li>
      ))}
      <li>
        <Link
          href="/waste-categories"
          className="text-sm font-medium text-emerald-200 transition hover:text-white"
        >
          All categories
        </Link>
      </li>
    </ul>
  );
}

function Footer() {
  return (
    <footer className="bg-[#102d1e] text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 sm:py-14 lg:grid-cols-[1.4fr_0.8fr_0.9fr_1.1fr] lg:px-8">
        <div>
          <Link
            href="/"
            aria-label="EcoCollect home"
            className="inline-flex items-center gap-2.5"
          >
            <span className="grid size-9 place-items-center rounded-xl bg-emerald-400 text-emerald-950">
              <Leaf aria-hidden="true" className="size-5" />
            </span>
            <span className="text-lg font-bold tracking-tight">
              eco<span className="text-emerald-300">collect</span>
            </span>
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/65">
            Making responsible waste collection and recycling easier for every
            household and community.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            {publicSocialLinks.map((social) => {
              return (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`EcoCollect on ${social.label}`}
                  className="grid size-10 place-items-center rounded-xl border border-white/15 text-white/75 transition hover:border-emerald-300/50 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-300/30"
                >
                  <span aria-hidden="true" className="text-xs font-bold">
                    {social.label === "LinkedIn"
                      ? "in"
                      : social.label === "Instagram"
                        ? "ig"
                        : "f"}
                  </span>
                </a>
              );
            })}
            {publicSocialLinks.length === 0 ? (
              <span className="text-xs text-white/45">
                Social profiles will appear here.
              </span>
            ) : null}
          </div>
        </div>

        <div>
          <h2 className="text-sm font-semibold">Quick links</h2>
          <ul className="mt-4 grid gap-2.5">
            {[
              ["Home", "/"],
              ["About us", "/about"],
              ["Services", "/services"],
              ["Waste categories", "/waste-categories"],
            ].map(([label, href]) => (
              <li key={href}>
                <Link
                  href={href}
                  className="text-sm text-white/70 transition hover:text-white"
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="text-sm font-semibold">Waste categories</h2>
          <div className="mt-4">
            <FooterCategories />
          </div>
        </div>

        <div>
          <h2 className="text-sm font-semibold">Contact</h2>
          <ul className="mt-4 grid gap-3">
            {publicContact.email ? (
              <li>
                <a
                  href={`mailto:${publicContact.email}`}
                  className="flex items-start gap-2.5 text-sm text-white/70 transition hover:text-white"
                >
                  <Mail aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-emerald-300" />
                  <span className="break-all">{publicContact.email}</span>
                </a>
              </li>
            ) : null}
            {publicContact.phone ? (
              <li>
                <a
                  href={`tel:${publicContact.phone.replace(/[^\d+]/g, "")}`}
                  className="flex items-start gap-2.5 text-sm text-white/70 transition hover:text-white"
                >
                  <Phone aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-emerald-300" />
                  <span>{publicContact.phone}</span>
                </a>
              </li>
            ) : null}
            {publicContact.address ? (
              <li className="flex items-start gap-2.5 text-sm text-white/70">
                <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-emerald-300" />
                <span>{publicContact.address}</span>
              </li>
            ) : null}
            {!publicContact.email && !publicContact.phone && !publicContact.address ? (
              <li className="max-w-xs text-sm leading-relaxed text-white/55">
                Contact details can be configured for your EcoCollect organization.
              </li>
            ) : null}
          </ul>
          <div className="mt-6 flex gap-4 text-xs text-white/55">
            <Link className="transition hover:text-white" href="/privacy-policy">
              Privacy policy
            </Link>
            <Link className="transition hover:text-white" href="/terms-and-conditions">
              Terms & conditions
            </Link>
          </div>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-4 text-xs text-white/50 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <span>EcoCollect · A cleaner future, collected.</span>
          <span>Small steps. Cleaner communities.</span>
        </div>
      </div>
    </footer>
  );
}

export { Footer };
