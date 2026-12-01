import { useNavigate, useSearchParams } from "react-router";
import type { Route } from "./+types/invite";

import { AuthCard } from "~/components/auth-card";
import { IncompleteLink, PasswordForm } from "~/components/password-form";
import { useAuth } from "~/lib/auth-store";
import { usePending } from "~/lib/pending";

export const meta: Route.MetaFunction = () => [
  { title: "Set your password · PRB HQ Admin" },
];

export default function Invite() {
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const navigate = useNavigate();
  const signIn = useAuth((s) => s.signIn);
  const [pending, run] = usePending();

  return (
    <AuthCard
      title="Set your password"
      description="You were invited to the HQ console. Choose a password to finish."
    >
      {token === "" ? (
        <IncompleteLink />
      ) : (
        <PasswordForm
          submitLabel="Set password and sign in"
          pendingLabel="Saving…"
          pending={pending}
          error={null}
          onSubmit={() =>
            run(() => {
              signIn();
              navigate("/", { replace: true });
            })
          }
        />
      )}
    </AuthCard>
  );
}
