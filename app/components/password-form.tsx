import { useState } from "react";
import { Link } from "react-router";
import { Button } from "~/components/ui/button";
import { Field } from "~/components/ui/field";
import { Input } from "~/components/ui/input";
import { StateResult } from "~/components/state-illustration";

export function PasswordForm({
  submitLabel,
  pendingLabel,
  pending,
  error,
  onSubmit,
}: {
  submitLabel: string;
  pendingLabel: string;
  pending: boolean;
  error: string | null;
  onSubmit: (password: string) => void;
}) {
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const passwordError =
    submitted && password === "" ? "Enter a password." : null;
  const againError =
    submitted && password !== "" && again !== password
      ? "The two passwords are not the same."
      : null;

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        setSubmitted(true);
        if (password !== "" && again === password) onSubmit(password);
      }}
    >
      <Field label="New password" error={passwordError}>
        {({ id, describedBy, invalid }) => (
          <Input
            placeholder="Enter a new password"
            id={id}
            type="password"
            autoComplete="new-password"
            autoFocus
            value={password}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            onChange={(e) => setPassword(e.target.value)}
          />
        )}
      </Field>
      <Field label="New password again" error={againError}>
        {({ id, describedBy, invalid }) => (
          <Input
            placeholder="Type the new password again"
            id={id}
            type="password"
            autoComplete="new-password"
            value={again}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            onChange={(e) => setAgain(e.target.value)}
          />
        )}
      </Field>
      {error !== null && (
        <p
          role="alert"
          className="rounded-xl border border-error-line bg-error-bg-soft px-3 py-2 text-sm text-error-text"
        >
          {error}
        </p>
      )}
      <Button type="submit" disabled={pending}>
        {pending ? pendingLabel : submitLabel}
      </Button>
    </form>
  );
}

export function IncompleteLink() {
  return (
    <StateResult
      kind="fail"
      role="alert"
      actions={
        <Link
          to="/login"
          className="font-medium text-accent-700 underline underline-offset-2"
        >
          Go to sign in
        </Link>
      }
    >
      This link is not complete. Open the link from the email again, or ask for
      a new one.
    </StateResult>
  );
}
