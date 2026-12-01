import { useState } from "react";
import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import { Field } from "~/components/ui/field";
import { Input } from "~/components/ui/input";
import { toast } from "~/components/ui/toast";
import { usePending } from "~/lib/pending";

const MIN_LENGTH = 8;

export function ChangePasswordDialog({ onClose }: { onClose: () => void }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [pending, run] = usePending();

  const errors = {
    current: current === "" ? "Enter your current password." : null,
    next:
      next === ""
        ? "Enter a new password."
        : next.length < MIN_LENGTH
          ? `Use at least ${MIN_LENGTH} characters.`
          : next === current
            ? "Use a password different from the current one."
            : null,
    again: next !== "" && again !== next ? "The two passwords are not the same." : null,
  };

  const errorFor = (key: keyof typeof errors) => (submitted ? errors[key] : null);

  function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (errors.current || errors.next || errors.again) return;
    run(() => {
      toast.success("Password changed", {
        description:
          "You stay signed in here. Your other HQ sessions are signed out.",
      });
      onClose();
    });
  }

  const fields = [
    { label: "Current password", placeholder: "Your current password", autoComplete: "current-password", value: current, set: setCurrent, error: errorFor("current"), autoFocus: true },
    { label: "New password", placeholder: "At least 8 characters", autoComplete: "new-password", value: next, set: setNext, error: errorFor("next"), autoFocus: false },
    { label: "New password again", placeholder: "Type the new password again", autoComplete: "new-password", value: again, set: setAgain, error: errorFor("again"), autoFocus: false },
  ];

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-[440px]">
        <form onSubmit={onSubmit} noValidate>
          <DialogHeader>
            <DialogTitle>Change password</DialogTitle>
            <DialogDescription>
              You stay signed in here. Every other HQ session of yours is signed
              out.
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="gap-4">
            {fields.map((field) => (
              <Field
                key={field.label}
                label={field.label}
                error={field.error}
                hint={
                  field.label === "New password"
                    ? `At least ${MIN_LENGTH} characters.`
                    : null
                }
              >
                {({ id, describedBy, invalid }) => (
                  <Input
                    id={id}
                    type="password"
                    placeholder={field.placeholder}
                    autoComplete={field.autoComplete}
                    autoFocus={field.autoFocus}
                    value={field.value}
                    aria-invalid={invalid || undefined}
                    aria-describedby={describedBy}
                    onChange={(e) => field.set(e.target.value)}
                  />
                )}
              </Field>
            ))}
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="plain" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Changing…" : "Change password"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
