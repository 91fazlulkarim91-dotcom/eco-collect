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

  function handleRole(role: AuthRole) {
    setNavigatingRole(role);
    onOpenChange(false);
    router.push(buildRoleAuthRoute(entry, role));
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
          <button
            key={role}
            type="button"
            disabled={navigatingRole !== null}
            onClick={() => handleRole(role)}
            aria-label={`${entry === "login" ? "Sign in" : "Continue"} as ${label}`}
            className="group grid min-h-40 gap-3 rounded-2xl border border-border bg-background p-4 text-left transition hover:-translate-y-0.5 hover:border-primary/40 hover:bg-secondary/40 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/20 disabled:pointer-events-none disabled:opacity-60"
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
            <span className="mt-auto text-xs font-semibold text-primary">
              {navigatingRole === role
                ? "Opening…"
                : entry === "login"
                  ? "Sign in"
                  : role === "CUSTOMER"
                    ? "Register"
                    : "Sign in"}
            </span>
          </button>
        ))}
      </div>
    </Modal>
  );
}

export { RoleSelectionModal };
