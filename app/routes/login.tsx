import { EyeIcon, EyeOffIcon, LockIcon, MailIcon } from "lucide-react";
import { useState } from "react";
import { Link, redirect, useNavigate } from "react-router";
import type { Route } from "./+types/login";

import { AuthCard } from "~/components/auth-card";
import { Button } from "~/components/ui/button";
import { Field } from "~/components/ui/field";
import { Input, InputGroup, InputPrefix } from "~/components/ui/input";
import { useAuth } from "~/lib/auth-store";
import { usePending } from "~/lib/pending";

export const meta: Route.MetaFunction = () => [
  { title: "Sign in · PRB HQ Admin" },
];

export function clientLoader() {
  if (useAuth.getState().signedIn) throw redirect("/");
  return null;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Login() {
  const navigate = useNavigate();
  const signIn = useAuth((s) => s.signIn);
  const [email, setEmail] = useState("admin@example.com");
  const [password, setPassword] = useState("");
  const [shown, setShown] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [pending, run] = usePending();

  const emailError = !submitted
    ? null
    : email.trim() === ""
      ? "Enter your work email."
      : EMAIL.test(email.trim())
        ? null
        : "Enter an email like name@company.com.";
  const passwordError =
    submitted && password === "" ? "Enter your password." : null;

  // Caps Lock turns a right password wrong without a sign: say so as it happens.
  const watchCaps = (event: React.KeyboardEvent<HTMLInputElement>) =>
    setCapsLock(event.getModifierState("CapsLock"));

  return (
    <AuthCard
      title="Sign in"
      description="Use your work email and password."
    >
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          setSubmitted(true);
          if (email.trim() === "" || !EMAIL.test(email.trim()) || password === "")
            return;
          run(() => {
            signIn();
            navigate("/", { replace: true });
          });
        }}
      >
        <Field label="Email" error={emailError}>
          {({ id, describedBy, invalid }) => (
            <InputGroup>
              <InputPrefix>
                <MailIcon aria-hidden="true" />
              </InputPrefix>
              <Input
                id={id}
                type="email"
                inputMode="email"
                autoComplete="username"
                placeholder="name@company.com"
                value={email}
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
                onChange={(e) => setEmail(e.target.value)}
              />
            </InputGroup>
          )}
        </Field>
        <div className="flex flex-col gap-2">
          <Field
            label="Password"
            error={passwordError}
            hint={
              capsLock ? (
                <span className="font-medium text-warning-text">
                  Caps Lock is on.
                </span>
              ) : null
            }
          >
            {({ id, describedBy, invalid }) => (
              <div className="relative">
                <InputGroup>
                  <InputPrefix>
                    <LockIcon aria-hidden="true" />
                  </InputPrefix>
                  <Input
                    id={id}
                    type={shown ? "text" : "password"}
                    clearable={false}
                    autoComplete="current-password"
                    placeholder="Your password"
                    // The email is filled in on this demo: start on the password.
                    autoFocus
                    className="pr-11"
                    value={password}
                    aria-invalid={invalid || undefined}
                    aria-describedby={describedBy}
                    onChange={(e) => setPassword(e.target.value)}
                    onKeyDown={watchCaps}
                    onKeyUp={watchCaps}
                    onBlur={() => setCapsLock(false)}
                  />
                </InputGroup>
                <button
                  type="button"
                  aria-label={shown ? "Hide password" : "Show password"}
                  aria-pressed={shown}
                  onClick={() => setShown((s) => !s)}
                  className="absolute top-1/2 right-2 flex size-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-ink-muted transition-control hover:bg-fill-active hover:text-ink focus-visible:focus-ring"
                >
                  {shown ? (
                    <EyeOffIcon size={16} aria-hidden="true" />
                  ) : (
                    <EyeIcon size={16} aria-hidden="true" />
                  )}
                </button>
              </div>
            )}
          </Field>
          <Link
            to="/forgot-password"
            className="self-end rounded-xs text-sm font-medium text-accent-700 underline underline-offset-2 focus-visible:focus-ring"
          >
            Forgot password?
          </Link>
        </div>
        <Button type="submit" disabled={pending} className="mt-2 w-full">
          {pending ? "Signing in…" : "Sign in"}
        </Button>
      </form>
    </AuthCard>
  );
}
