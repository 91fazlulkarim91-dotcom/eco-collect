"use client";

import {
  ArrowDownRight,
  ArrowRight,
  Check,
  Leaf,
  Recycle,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { useState } from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DataTable, type TableColumn } from "@/components/ui/data-table";
import { FormField } from "@/components/ui/input";
import { ConfirmationDialog, Modal } from "@/components/ui/modal";
import { Pagination } from "@/components/ui/pagination";
import { Skeleton, TableSkeleton } from "@/components/ui/skeleton";

const palette = [
  { name: "Forest", value: "#166534", usage: "Primary actions" },
  { name: "Emerald", value: "#10B981", usage: "Highlights" },
  { name: "Off white", value: "#F8FAFC", usage: "Page background" },
  { name: "Dark slate", value: "#0F172A", usage: "Primary text" },
];

type ExampleRow = {
  id: string;
  component: string;
  purpose: string;
};

const columns: TableColumn<ExampleRow>[] = [
  { id: "component", header: "Component", cell: (row) => row.component },
  { id: "purpose", header: "Purpose", cell: (row) => row.purpose },
];

function SectionHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <div className="mb-7 max-w-2xl">
      <p className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-primary">
        {eyebrow}
      </p>
      <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
        {title}
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
        {description}
      </p>
    </div>
  );
}

function DesignSystemShowcase() {
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [page, setPage] = useState(1);
  const reduceMotion = useReducedMotion();

  return (
    <main>
      <section
        id="approach"
        className="mx-auto grid max-w-7xl gap-10 px-4 pb-16 pt-12 sm:px-6 sm:pb-20 sm:pt-16 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:px-8 lg:pb-24 lg:pt-20"
      >
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.45, ease: "easeOut" }}
        >
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-100 bg-white px-3 py-1.5 text-xs font-semibold text-primary shadow-sm">
            <Sparkles aria-hidden="true" className="size-3.5 text-emerald" />
            EcoCollect design system
          </div>
          <h1 className="max-w-2xl text-balance text-4xl font-semibold leading-[1.08] tracking-[-0.045em] text-foreground sm:text-5xl lg:text-6xl">
            A cleaner future,
            <span className="block text-primary">thoughtfully designed.</span>
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            A calm, consistent interface foundation for better collection
            experiences and more sustainable communities.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <ButtonLink href="#design-system" size="lg">
              Explore the system
              <ArrowRight aria-hidden="true" />
            </ButtonLink>
            <ButtonLink href="#dashboard-preview" variant="outline" size="lg">
              View dashboard shell
              <ArrowDownRight aria-hidden="true" />
            </ButtonLink>
          </div>
          <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs font-medium text-muted-foreground">
            <span className="inline-flex items-center gap-2">
              <Check aria-hidden="true" className="size-4 text-emerald" />
              Accessible by default
            </span>
            <span className="inline-flex items-center gap-2">
              <Check aria-hidden="true" className="size-4 text-emerald" />
              Responsive at every size
            </span>
          </div>
        </motion.div>

        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: reduceMotion ? 0 : 0.5,
            delay: reduceMotion ? 0 : 0.08,
            ease: "easeOut",
          }}
          className="relative"
        >
          <div className="absolute -left-4 top-8 hidden size-20 rounded-full border border-emerald-200/70 sm:block" />
          <Card className="relative overflow-hidden border-emerald-950/10 bg-[#124c2a] text-white shadow-[0_30px_70px_-35px_rgba(22,101,52,0.65)]">
            <div className="absolute -right-20 -top-20 size-64 rounded-full border border-white/10" />
            <div className="absolute -right-8 -top-8 size-40 rounded-full border border-white/10" />
            <CardHeader className="relative gap-8 p-6 sm:p-8">
              <div className="flex items-center justify-between">
                <span className="grid size-11 place-items-center rounded-2xl bg-white/10 text-emerald-200 ring-1 ring-white/15">
                  <Recycle aria-hidden="true" className="size-5" />
                </span>
                <span className="rounded-full border border-white/15 px-3 py-1 text-[11px] font-medium text-white/75">
                  DESIGN PRINCIPLES
                </span>
              </div>
              <div>
                <p className="text-sm font-medium text-emerald-200">
                  Small actions add up
                </p>
                <p className="mt-3 max-w-md text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
                  Make the sustainable choice the simple one.
                </p>
              </div>
              <div className="flex items-center justify-between gap-4 border-t border-white/15 pt-5">
                <div className="flex -space-x-2">
                  {["bg-emerald-300", "bg-lime-300", "bg-teal-300"].map(
                    (color, index) => (
                      <span
                        key={color}
                        aria-hidden="true"
                        className={`grid size-8 place-items-center rounded-full border-2 border-[#124c2a] ${color}`}
                      >
                        {index === 0 ? (
                          <Leaf className="size-3.5 text-[#124c2a]" />
                        ) : (
                          <span className="size-2 rounded-full bg-[#124c2a]/70" />
                        )}
                      </span>
                    ),
                  )}
                </div>
                <span className="text-xs text-white/70">
                  Clear · considered · community-first
                </span>
              </div>
            </CardHeader>
          </Card>
          <div className="absolute -bottom-5 right-5 hidden items-center gap-2 rounded-xl border border-border bg-white px-3 py-2.5 text-xs font-semibold text-foreground shadow-lg sm:flex">
            <ShieldCheck aria-hidden="true" className="size-4 text-primary" />
            Built for clarity
          </div>
        </motion.div>
      </section>

      <section className="border-y border-border bg-white/70">
        <div className="mx-auto grid max-w-7xl gap-5 px-4 py-8 sm:grid-cols-3 sm:px-6 lg:grid-cols-[1.2fr_repeat(3,1fr)] lg:px-8">
          <div className="flex flex-col justify-center">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground">
              Our approach
            </p>
            <p className="mt-1 text-sm font-semibold text-foreground">
              Useful, never noisy.
            </p>
          </div>
          {[
            ["01", "Clear by default", "Give every action a clear next step."],
            ["02", "Built to include", "Design for all screens and abilities."],
            ["03", "Light on the planet", "Keep interfaces purposeful and fast."],
          ].map(([number, title, description]) => (
            <div key={number} className="flex gap-3 border-t border-border pt-4 sm:border-t-0 sm:pt-0">
              <span className="pt-0.5 text-xs font-semibold text-emerald">
                {number}
              </span>
              <div>
                <p className="text-sm font-semibold text-foreground">{title}</p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section
        id="design-system"
        className="mx-auto max-w-7xl scroll-mt-24 px-4 py-16 sm:px-6 sm:py-20 lg:px-8"
      >
        <SectionHeading
          eyebrow="Foundation"
          title="A considered visual language"
          description="A small set of purposeful tokens keeps every touchpoint familiar, accessible, and easy to use."
        />
        <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
          <Card>
            <CardHeader>
              <CardTitle>Color palette</CardTitle>
              <CardDescription>
                Forest and emerald bring clarity without overwhelming the page.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {palette.map((color) => (
                  <div key={color.name} className="min-w-0">
                    <div
                      aria-label={`${color.name}, ${color.value}`}
                      className="h-16 rounded-xl border border-black/5 sm:h-20"
                      style={{ backgroundColor: color.value }}
                    />
                    <p className="mt-2 truncate text-xs font-semibold text-foreground">
                      {color.name}
                    </p>
                    <p className="mt-0.5 truncate font-mono text-[10px] text-muted-foreground">
                      {color.value}
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Typography & spacing</CardTitle>
              <CardDescription>
                Comfortable reading sizes and a steady rhythm across screens.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-5">
              <div>
                <p className="text-2xl font-semibold tracking-tight text-foreground">
                  Clear at a glance
                </p>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  Body text uses generous line-height and readable contrast.
                </p>
              </div>
              <div className="flex flex-wrap items-end gap-2">
                {[4, 8, 12, 16, 24, 32].map((size) => (
                  <div key={size} className="flex flex-col items-center gap-1">
                    <span
                      className="rounded bg-emerald/15"
                      style={{ width: size, height: size }}
                    />
                    <span className="text-[10px] text-muted-foreground">
                      {size}
                    </span>
                  </div>
                ))}
                <span className="ml-auto rounded-lg bg-muted px-2.5 py-1.5 text-xs font-medium text-muted-foreground">
                  14px radius
                </span>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="mt-12 grid gap-5 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Buttons & status</CardTitle>
              <CardDescription>
                Clear hierarchy for primary, supporting, and destructive actions.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-6">
              <div className="flex flex-wrap items-center gap-2.5">
                <Button>Primary action</Button>
                <Button variant="secondary">Secondary</Button>
                <Button variant="outline">Outline</Button>
                <Button variant="ghost">Quiet</Button>
                <Button variant="destructive">Destructive</Button>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge variant="success">Ready</Badge>
                <Badge variant="secondary">In progress</Badge>
                <Badge variant="warning">Needs attention</Badge>
                <Badge variant="destructive">Unavailable</Badge>
                <Badge variant="outline">Neutral</Badge>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Inputs</CardTitle>
              <CardDescription>
                Labels, hints, and errors stay connected to their controls.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <FormField
                label="Email address"
                type="email"
                placeholder="name@example.com"
                hint="Use an address you can access."
              />
              <FormField
                label="Postcode"
                placeholder="e.g. 10001"
                error="Enter a valid postcode."
                defaultValue="10"
              />
            </CardContent>
          </Card>
        </div>

        <div className="mt-12">
          <SectionHeading
            eyebrow="Patterns"
            title="Components that work together"
            description="Responsive cards, data surfaces, loading states, and clear decisions form the building blocks for future product screens."
          />
          <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
            <Card>
              <CardHeader>
                <CardTitle>Cards</CardTitle>
                <CardDescription>
                  Use surface and spacing to make related content easy to scan.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-border bg-background p-4">
                  <span className="grid size-9 place-items-center rounded-xl bg-secondary text-primary">
                    <Leaf aria-hidden="true" className="size-4" />
                  </span>
                  <p className="mt-3 text-sm font-semibold">Quiet surface</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    Subtle elevation keeps content in focus.
                  </p>
                </div>
                <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-4">
                  <span className="grid size-9 place-items-center rounded-xl bg-white text-emerald">
                    <Recycle aria-hidden="true" className="size-4" />
                  </span>
                  <p className="mt-3 text-sm font-semibold">Helpful emphasis</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    A soft tint distinguishes supporting information.
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Loading states</CardTitle>
                <CardDescription>
                  Reserve the page shape while content is loading.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-4">
                <div className="flex items-center gap-3 rounded-xl border border-border p-3.5">
                  <Skeleton className="size-10 rounded-xl" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-3 w-1/3" />
                    <Skeleton className="h-3 w-2/3" />
                  </div>
                  <Skeleton className="h-7 w-16 rounded-full" />
                </div>
                <TableSkeleton rows={2} columns={3} />
              </CardContent>
            </Card>
          </div>
        </div>

        <Card className="mt-5 overflow-hidden">
          <CardHeader className="pb-4">
            <CardTitle>Table & pagination</CardTitle>
            <CardDescription>
              A flexible, horizontally scrollable table with an intentional empty state.
            </CardDescription>
          </CardHeader>
          <CardContent className="pb-0">
            <DataTable
              label="Design system component examples"
              columns={columns}
              rows={[]}
              getRowId={(row) => row.id}
              emptyMessage="No example records. This is a reusable table pattern, not product data."
            />
          </CardContent>
          <Pagination page={page} pageCount={3} onPageChange={setPage} />
        </Card>

        <Card className="mt-5">
          <CardHeader>
            <CardTitle>Dialogs</CardTitle>
            <CardDescription>
              Focus-managed modal and confirmation patterns with keyboard dismissal.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Button type="button" onClick={() => setModalOpen(true)}>
              Open modal
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmOpen(true)}
            >
              Open confirmation
            </Button>
          </CardContent>
        </Card>
      </section>

      <section
        id="dashboard-preview"
        className="scroll-mt-20 border-y border-border bg-white/65 py-14 sm:py-18"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Application shell"
            title="Ready for every workspace"
            description="A responsive navigation shell that adapts from a persistent desktop sidebar to an accessible mobile drawer."
          />
          <div className="overflow-hidden rounded-2xl border border-border shadow-[0_20px_60px_-40px_rgba(15,23,42,0.4)]">
            <DashboardShell
              title="Dashboard shell"
              description="Reusable header, sidebar, and responsive content region"
            >
              <div className="grid gap-4 sm:grid-cols-3">
                {["Navigation", "Workspace", "Components"].map((item) => (
                  <Card key={item} className="shadow-none">
                    <CardContent className="p-4">
                      <Skeleton className="mb-4 size-9 rounded-xl" />
                      <Skeleton className="h-3 w-2/3" />
                      <Skeleton className="mt-2 h-3 w-full" />
                    </CardContent>
                  </Card>
                ))}
                <Card className="sm:col-span-3">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="space-y-2">
                        <Skeleton className="h-4 w-36" />
                        <Skeleton className="h-3 w-52" />
                      </div>
                      <Skeleton className="h-9 w-24 rounded-xl" />
                    </div>
                    <div className="mt-5">
                      <TableSkeleton rows={2} columns={4} />
                    </div>
                  </CardContent>
                </Card>
              </div>
            </DashboardShell>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 8 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: reduceMotion ? 0 : 0.3 }}
          className="flex flex-col gap-5 rounded-2xl bg-primary p-6 text-primary-foreground sm:flex-row sm:items-center sm:justify-between sm:p-8"
        >
          <div>
            <p className="text-sm font-semibold text-emerald-100">
              A thoughtful foundation
            </p>
            <p className="mt-1 text-xl font-semibold tracking-tight sm:text-2xl">
              Designed to make room for what matters.
            </p>
          </div>
          <Link
            href="#design-system"
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-primary transition hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/30"
          >
            Back to the system
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </motion.div>
      </section>

      <Modal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title="A calm, clear dialog"
        description="Use a modal for focused details or a short interaction that belongs in the current context."
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={() => setModalOpen(false)}
            >
              Close
            </Button>
            <Button type="button" onClick={() => setModalOpen(false)}>
              Got it
            </Button>
          </>
        }
      >
        <div className="rounded-xl bg-secondary p-4 text-sm leading-relaxed text-secondary-foreground">
          Modals keep attention on one task. Keep the content concise and always
          provide a clear way to close.
        </div>
      </Modal>
      <ConfirmationDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Confirm this action?"
        description="Confirmation dialogs should clearly explain the consequence before a user proceeds."
        confirmLabel="Continue"
        onConfirm={() => setConfirmOpen(false)}
      />
    </main>
  );
}

export { DesignSystemShowcase };
