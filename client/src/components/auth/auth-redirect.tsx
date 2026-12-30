"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ButtonLink } from "@/components/ui/button";
import {
  fetchAuthenticatedUser,
  roleDashboardPaths,
} from "@/lib/auth-redirect";
import {
  getRoleMismatchMessage,
  parseAuthRole,
} from "@/lib/auth-role";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

function AuthRedirect() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const selectedRole = parseAuthRole(searchParams.get("role"));
  const [failed, setFailed] = useState(false);
  const [failureMessage, setFailureMessage] = useState("");

  useEffect(() => {
    let active = true;

    fetchAuthenticatedUser()
      .then((user) => {
        if (active) {
          if (selectedRole && user.role !== selectedRole) {
            void authClient.signOut();
            setFailureMessage(
              getRoleMismatchMessage(user.role, selectedRole) ??
                "This account does not match the selected role.",
            );
            setFailed(true);
            return;
          }
          router.replace(roleDashboardPaths[user.role]);
        }
      })
      .catch(() => {
        if (active) {
          setFailed(true);
        }
      });

    return () => {
      active = false;
    };
  }, [router, selectedRole]);

  if (failed) {
    return (
      <div className="grid min-h-[45vh] place-items-center px-4">
        <div className="max-w-md text-center">
          <h1 className="text-xl font-semibold">Sign-in could not be verified</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {failureMessage || "Please return to login and try again."}
          </p>
          <ButtonLink href="/login" className="mt-5">
            Return to login
          </ButtonLink>
        </div>
      </div>
    );
  }

  return (
    <div className="grid min-h-[45vh] place-items-center px-4">
      <p role="status" className="text-sm text-muted-foreground">
        Completing secure sign-in…
      </p>
    </div>
  );
}

export { AuthRedirect };
