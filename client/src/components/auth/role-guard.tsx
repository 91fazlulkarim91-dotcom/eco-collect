"use client";

import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import {
  fetchAuthenticatedUser,
  roleDashboardPaths,
  type UserRole,
} from "@/lib/auth-redirect";

function RoleGuard({
  role,
  children,
}: {
  role: UserRole;
  children: ReactNode;
}) {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [authorizedUser, setAuthorizedUser] = useState<{
    id: string;
    role: UserRole;
  } | null>(null);
  const sessionUserId = session?.user.id;

  useEffect(() => {
    if (isPending) {
      return;
    }

    if (!sessionUserId) {
      router.replace("/login");
      return;
    }

    let active = true;

    fetchAuthenticatedUser()
      .then((user) => {
        if (!active) {
          return;
        }

        if (user.role !== role) {
          router.replace(roleDashboardPaths[user.role]);
          return;
        }

        setAuthorizedUser({ id: user.id, role: user.role });
      })
      .catch(() => {
        if (active) {
          router.replace("/login");
        }
      });

    return () => {
      active = false;
    };
  }, [isPending, role, router, sessionUserId]);

  if (
    isPending ||
    !sessionUserId ||
    authorizedUser?.id !== sessionUserId ||
    authorizedUser.role !== role
  ) {
    return (
      <main className="grid min-h-[50vh] place-items-center px-4">
        <p role="status" className="text-sm text-muted-foreground">
          Verifying your account and access…
        </p>
      </main>
    );
  }

  return children;
}

export { RoleGuard };
