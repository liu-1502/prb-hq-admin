import { useState } from "react";
import { Link } from "react-router";
import type { Route } from "./+types/forgot";

import { AuthCard } from "~/components/auth-card";
import { StateResult } from "~/components/state-illustration";
import { Button } from "~/components/ui/button";
import { Field } from "~/components/ui/field";
import { Input } from "~/components/ui/input";
import { usePending } from "~/lib/pending";

export const meta: Route.MetaFunction = () => [
  { title: "Reset your password · PRB HQ Admin" },
];

export default function Forgot() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [sent, setSent] = useState(false);
  const [pending, run] = usePending();

  const error =
    submitted && !email.includes("@") ? "Enter your email." : null;

  return (
    <AuthCard
      title="Reset your password"
      description="We send a link to set a new password."
    >
      {sent ? (
        <StateResult kind="success">
          If an account uses that email, a reset link is on its way. The link
          works once.
        </StateResult>
      ) : (
        <form
          noValidate
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            setSubmitted(true);
            if (email.includes("@")) run(() => setSent(true));
          }}
        >
          <Field label="Email" error={error}>
            {({ id, describedBy, invalid }) => (
              <Input
                placeholder="name@company.com"
                id={id}
                type="email"
                autoComplete="username"
                autoFocus
                value={email}
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
                onChange={(e) => setEmail(e.target.value)}
              />
            )}
          </Field>
          <Button type="submit" disabled={pending}>
            {pending ? "Sending…" : "Send reset link"}
          </Button>
        </form>
      )}
      <p className="mt-4 text-center text-sm">
        <Link to="/login" className="font-medium text-accent-700 underline underline-offset-2">
          Back to sign in
        </Link>
      </p>
    </AuthCard>
  );
}
