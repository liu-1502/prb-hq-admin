import { useState } from "react";
import { Link, redirect, useNavigate } from "react-router";
import type { Route } from "./+types/login";

import { AuthCard } from "~/components/auth-card";
import { Button } from "~/components/ui/button";
import { Field } from "~/components/ui/field";
import { Input } from "~/components/ui/input";
import { useAuth } from "~/lib/auth-store";
import { usePending } from "~/lib/pending";

export const meta: Route.MetaFunction = () => [
  { title: "Sign in · PRB HQ Admin" },
];

export function clientLoader() {
  if (useAuth.getState().signedIn) throw redirect("/");
  return null;
}

export default function Login() {
  const navigate = useNavigate();
  const signIn = useAuth((s) => s.signIn);
  const [email, setEmail] = useState("admin@example.com");
  const [password, setPassword] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [pending, run] = usePending();

  const emailError =
    submitted && email.trim() === "" ? "Enter your email." : null;
  const passwordError =
    submitted && password === "" ? "Enter your password." : null;

  return (
    <AuthCard title="Sign in">
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          setSubmitted(true);
          if (email.trim() === "" || password === "") return;
          run(() => {
            signIn();
            navigate("/", { replace: true });
          });
        }}
      >
        <Field label="Email" error={emailError}>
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
        <Field label="Password" error={passwordError}>
          {({ id, describedBy, invalid }) => (
            <Input
              placeholder="Your password"
              id={id}
              type="password"
              autoComplete="current-password"
              value={password}
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
              onChange={(e) => setPassword(e.target.value)}
            />
          )}
        </Field>
        <Button type="submit" disabled={pending}>
          {pending ? "Signing in…" : "Sign in"}
        </Button>
      </form>
      <p className="mt-4 text-center text-sm">
        <Link
          to="/forgot-password"
          className="font-medium text-accent-700 hover:underline"
        >
          Forgot your password?
        </Link>
      </p>
    </AuthCard>
  );
}
