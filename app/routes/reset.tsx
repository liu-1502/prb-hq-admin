import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import type { Route } from "./+types/reset";

import { AuthCard } from "~/components/auth-card";
import { StateResult } from "~/components/state-illustration";
import { usePending } from "~/lib/pending";
import { IncompleteLink, PasswordForm } from "~/components/password-form";

export const meta: Route.MetaFunction = () => [
  { title: "Choose a new password · PRB HQ Admin" },
];

export default function Reset() {
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const [done, setDone] = useState(false);
  const [pending, run] = usePending();

  return (
    <AuthCard title="Choose a new password">
      {token === "" ? (
        <IncompleteLink />
      ) : done ? (
        <StateResult
          kind="success"
          actions={
            <Link
              to="/login"
              className="font-medium text-accent-700 underline underline-offset-2"
            >
              Go to sign in
            </Link>
          }
        >
          Your password is changed. Sign in with the new password.
        </StateResult>
      ) : (
        <PasswordForm
          submitLabel="Change password"
          pendingLabel="Saving…"
          pending={pending}
          error={null}
          onSubmit={() => run(() => setDone(true))}
        />
      )}
    </AuthCard>
  );
}
