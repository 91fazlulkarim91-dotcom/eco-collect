
"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowUpRight,
  ChevronDown,
  Leaf,
  LogOut,
  Menu,
  UserRound,
  X,
} from "lucide-react";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

import { authClient } from "@/lib/auth-client";
import { fetchAuthenticatedUser, roleDashboardPaths, type UserRole } from "@/lib/auth-redirect";
import { Button } from "@/components/ui/button";
import { RoleSelectionModal } from "@/components/auth/role-selection-modal";
import type { AuthEntry } from "@/lib/auth-role";
import { cn } from "@/lib/utils";

const links = [
  { label: "Home", href: "/" },
  { label: "About Us", href: "/about" },
  { label: "Services", href: "/services" },
  { label: "Categories", href: "/waste-categories" },
];

function Brand() {
  return (
    <Link
      href="/"
      aria-label="EcoCollect home"
      className="inline-flex items-center gap-2.5 rounded-lg outline-none focus-visible:ring-4 focus-visible:ring-emerald/20"
    >
      <span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground">
        <Leaf aria-hidden="true" className="size-5" />
      </span>

      <span className="text-[17px] font-bold tracking-tight text-foreground">
        eco<span className="text-emerald">collect</span>
      </span>
    </Link>
  );
}

function AccountMenu({
  name,
  email,
  dashboardHref,
  profileHref,
  onSignOut,
}: {
  name: string;
  email: string;
  dashboardHref: string;
  profileHref: string;
  onSignOut: () => void;
}) {
  return (
    <details className="group relative">
      <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 rounded-xl px-3 text-sm font-medium text-foreground outline-none transition hover:bg-secondary focus-visible:ring-4 focus-visible:ring-ring/20 [&::-webkit-details-marker]:hidden">
        <span className="grid size-7 place-items-center rounded-full bg-moss text-primary">
          <UserRound aria-hidden="true" className="size-4" />
        </span>

        <span className="max-w-28 truncate">{name}</span>

        <ChevronDown
          aria-hidden="true"
          className="size-4 text-muted-foreground transition group-open:rotate-180"
        />
      </summary>

      <div className="absolute right-0 top-full z-50 mt-2 w-60 rounded-2xl border border-border bg-card p-2 shadow-xl">
        <div className="border-b border-border px-3 py-2.5">
          <p className="truncate text-sm font-semibold text-foreground">
            {name}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {email}
          </p>
        </div>

        <Link
          href={dashboardHref}
          className="mt-1 flex min-h-10 items-center rounded-xl px-3 text-sm text-foreground transition hover:bg-muted"
        >
          Dashboard
        </Link>

        <Link
          href={profileHref}
          className="flex min-h-10 items-center rounded-xl px-3 text-sm text-foreground transition hover:bg-muted"
        >
          Profile
        </Link>

        <button
          type="button"
          onClick={onSignOut}
          className="flex min-h-10 w-full items-center gap-2 rounded-xl px-3 text-left text-sm text-muted-foreground transition hover:bg-red-50 hover:text-red-700"
        >
          <LogOut aria-hidden="true" className="size-4" />
          Sign out
        </button>
      </div>
    </details>
  );
}

// Navigation component: usePathname stays inside Suspense boundary.
function NavigationLinks({
  mobile = false,
  onNavigate,
}: {
  mobile?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();

  return (
    <nav
      aria-label={mobile ? "Mobile navigation" : "Main navigation"}
      className={
        mobile
          ? "grid gap-1"
          : "hidden items-center gap-7 md:flex"
      }
    >
      {links.map((link) => {
        const active = pathname === link.href;

        return (
          <Link
            key={link.href}
            href={link.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              mobile
                ? "rounded-xl px-3 py-3 text-sm font-medium transition-colors hover:bg-secondary"
                : "text-sm font-medium transition-colors hover:text-primary",
              active
                ? "text-primary"
                : mobile
                  ? "text-foreground"
                  : "text-muted-foreground",
            )}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [authError, setAuthError] = useState("");
  const [roleModalEntry, setRoleModalEntry] = useState<AuthEntry | null>(null);

  const router = useRouter();
  const reduceMotion = useReducedMotion();

  const { data: session, isPending } = authClient.useSession();
  const [verifiedUser, setVerifiedUser] = useState<{ id: string; role: UserRole } | null>(null);

  const transition = reduceMotion
    ? { duration: 0 }
    : { duration: 0.2 };

  const user = session?.user;
  const sessionUserId = user?.id;
  const verifiedRole = verifiedUser && verifiedUser.id === sessionUserId
    ? verifiedUser.role
    : null;

  useEffect(() => {
    if (!sessionUserId) return;
    let active = true;
    void fetchAuthenticatedUser()
      .then((currentUser) => {
        if (active) setVerifiedUser({ id: sessionUserId, role: currentUser.role });
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [sessionUserId]);

  async function handleSignOut() {
    setAuthError("");

    try {
      const { error } = await authClient.signOut();

      if (error) {
        setAuthError("We couldn’t sign you out. Please try again.");
        return;
      }

      setMenuOpen(false);
      setVerifiedUser(null);
      router.refresh();
    } catch {
      setAuthError("We couldn’t sign you out. Please try again.");
    }
  }

  function closeMenu() {
    setMenuOpen(false);
  }

  function openRoleModal(entry: AuthEntry) {
    setMenuOpen(false);
    setRoleModalEntry(entry);
  }

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/95 backdrop-blur-xl">
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Brand />

        {/* Desktop Navigation */}
        <Suspense
          fallback={
            <nav
              aria-label="Main navigation"
              className="hidden items-center gap-7 md:flex"
            />
          }
        >
          <NavigationLinks />
        </Suspense>

        {/* Desktop Account */}
        <div className="hidden items-center gap-2 md:flex">
          {isPending ? (
            <span
              aria-label="Checking your account"
              className="h-9 w-28 animate-pulse rounded-xl bg-muted"
            />
          ) : user ? (
            <AccountMenu
              name={user.name || "Your account"}
              email={user.email}
              dashboardHref={verifiedRole ? roleDashboardPaths[verifiedRole] : "/dashboard"}
              profileHref={verifiedRole === "CUSTOMER" ? "/dashboard/profile" : roleDashboardPaths[verifiedRole ?? "CUSTOMER"]}
              onSignOut={() => void handleSignOut()}
            />
          ) : (
            <>
              <Button type="button" variant="ghost" size="sm" onClick={() => openRoleModal("login")}>
                Login
              </Button>

              <Button type="button" size="sm" onClick={() => openRoleModal("register")}>
                Register
                <ArrowUpRight aria-hidden="true" />
              </Button>
            </>
          )}
        </div>

        {/* Mobile Menu Button */}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={
            menuOpen
              ? "Close navigation menu"
              : "Open navigation menu"
          }
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          className="md:hidden"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X /> : <Menu />}
        </Button>
      </div>

      {/* Authentication Error */}
      {authError ? (
        <p
          role="status"
          className="mx-auto max-w-7xl px-4 pb-2 text-xs text-destructive sm:px-6 lg:px-8"
        >
          {authError}
        </p>
      ) : null}

      {/* Mobile Navigation */}
      <AnimatePresence initial={false}>
        {menuOpen ? (
          <motion.nav
            id="mobile-navigation"
            aria-label="Mobile navigation"
            initial={
              reduceMotion ? false : { opacity: 0, height: 0 }
            }
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={transition}
            className="overflow-hidden border-t border-border bg-background md:hidden"
          >
            <div className="mx-auto grid max-w-7xl gap-1 px-4 py-3 sm:px-6">
              <Suspense fallback={<div className="h-10" />}>
                <NavigationLinks
                  mobile
                  onNavigate={closeMenu}
                />
              </Suspense>

              {isPending ? (
                <span
                  aria-label="Checking your account"
                  className="m-2 h-10 animate-pulse rounded-xl bg-muted"
                />
              ) : user ? (
                <>
                  <Link
                    href={verifiedRole ? roleDashboardPaths[verifiedRole] : "/dashboard"}
                    onClick={closeMenu}
                    className="rounded-xl px-3 py-3 text-sm font-medium hover:bg-secondary"
                  >
                    Dashboard
                  </Link>

                  <Link
                    href={verifiedRole === "CUSTOMER" ? "/dashboard/profile" : roleDashboardPaths[verifiedRole ?? "CUSTOMER"]}
                    onClick={closeMenu}
                    className="rounded-xl px-3 py-3 text-sm font-medium hover:bg-secondary"
                  >
                    Profile
                  </Link>

                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => void handleSignOut()}
                  >
                    <LogOut aria-hidden="true" />
                    Sign out
                  </Button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => openRoleModal("login")}
                  >
                    Login
                  </Button>

                  <Button
                    type="button"
                    onClick={() => openRoleModal("register")}
                  >
                    Register
                  </Button>
                </div>
              )}
            </div>
          </motion.nav>
        ) : null}
      </AnimatePresence>
      <RoleSelectionModal
        open={roleModalEntry !== null}
        onOpenChange={(open) => {
          if (!open) setRoleModalEntry(null);
        }}
        entry={roleModalEntry ?? "login"}
      />
    </header>
  );
}

export { Brand, Navbar };
