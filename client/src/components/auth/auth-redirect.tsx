"use client";

import { useEffect, useState } from "react";
import { ButtonLink } from "@/components/ui/button";
import {
  fetchAuthenticatedUser,
  roleDashboardPaths,
} from "@/lib/auth-redirect";
import { useRouter } from "next/navigation";

function AuthRedirect() {
  const router = useRouter();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;

    fetchAuthenticatedUser()
      .then((user) => {
        if (active) {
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
  }, [router]);

  if (failed) {
    return (
      <div className="grid min-h-[45vh] place-items-center px-4">
        <div className="max-w-md text-center">
          <h1 className="text-xl font-semibold">Sign-in could not be verified</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Please return to login and try again.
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
