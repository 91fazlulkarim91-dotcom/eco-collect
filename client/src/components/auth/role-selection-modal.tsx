"use client";

import { ShieldCheck, UserRound, Wrench } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Modal } from "@/components/ui/modal";
import {
  buildRoleAuthRoute,
  type AuthEntry,
  type AuthRole,
} from "@/lib/auth-role";

type RoleSelectionModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entry: AuthEntry;
};

const roleOptions = [
  {
    role: "CUSTOMER" as const,
    label: "Customer",
    description: "Request pickups, review invoices, and manage your account.",
    icon: UserRound,
  },
  {
    role: "OPERATOR" as const,
    label: "Operator",
    description: "Sign in to manage assigned collection requests.",
    icon: Wrench,
  },
  {
    role: "ADMIN" as const,
    label: "Admin",
    description: "Sign in to manage EcoCollect operations and users.",
    icon: ShieldCheck,
  },
];

function RoleSelectionModal({
  open,
  onOpenChange,
  entry,
}: RoleSelectionModalProps) {
  const router = useRouter();
  const [navigatingRole, setNavigatingRole] = useState<AuthRole | null>(null);

  function handleRole(role: AuthRole, action: AuthEntry) {
    setNavigatingRole(role);
    onOpenChange(false);
    router.push(buildRoleAuthRoute(action, role));
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Choose your account role"
      description={
        entry === "login"
          ? "Select the role for the account you want to use."
          : "Customer registration is public. Operator and Admin accounts require authorized access."
      }
    >
      <div className="grid gap-3 sm:grid-cols-3">
        {roleOptions.map(({ role, label, description, icon: Icon }) => (
          <div
            key={role}
            className="group grid min-h-40 gap-3 rounded-2xl border border-border bg-background p-4 text-left transition hover:-translate-y-0.5 hover:border-primary/40 hover:bg-secondary/40"
          >
            <span className="grid size-11 place-items-center rounded-xl bg-secondary text-primary transition group-hover:bg-primary group-hover:text-primary-foreground">
              <Icon aria-hidden="true" className="size-5" />
            </span>
            <span>
              <span className="block font-semibold text-foreground">{label}</span>
              <span className="mt-1 block text-xs leading-5 text-muted-foreground">
                {description}
              </span>
            </span>
            <div className="mt-auto grid gap-2">
              {role !== "ADMIN" ? (
                <button
                  type="button"
                  disabled={navigatingRole !== null}
                  onClick={() => handleRole(role, "register")}
                  aria-label={`Register as ${label}`}
                  className="inline-flex min-h-9 items-center justify-center rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/20 disabled:pointer-events-none disabled:opacity-60"
                >
                  {navigatingRole === role ? "Opening…" : "Register"}
                </button>
              ) : null}
              <button
                type="button"
                disabled={navigatingRole !== null}
                onClick={() => handleRole(role, "login")}
                aria-label={`Sign in as ${label}`}
                className="inline-flex min-h-9 items-center justify-center rounded-lg border border-border bg-card px-3 text-xs font-semibold text-primary transition hover:border-primary/40 hover:bg-secondary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/20 disabled:pointer-events-none disabled:opacity-60"
              >
                {navigatingRole === role ? "Opening…" : "Sign in"}
              </button>
            </div>
          </div>
        ))}
      </div>
    </Modal>
  );
}

export { RoleSelectionModal };
