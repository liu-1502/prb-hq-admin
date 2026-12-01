import { useId } from "react";

type Render = (props: {
  id: string;
  errorId: string;
  describedBy: string | undefined;
  invalid: boolean;
}) => React.ReactNode;

export function Field({
  label,
  error = null,
  hint = null,
  children,
}: {
  label: React.ReactNode;
  error?: string | null;
  hint?: React.ReactNode;
  children: Render;
}) {
  const uid = useId();
  const errorId = `${uid}-error`;
  const hintId = `${uid}-hint`;

  return (
    <div data-slot="field" className="flex flex-col gap-1.5">
      <label htmlFor={uid} className="text-sm font-semibold text-ink">
        {label}
      </label>
      {children({
        id: uid,
        errorId,
        describedBy: error === null ? (hint === null ? undefined : hintId) : errorId,
        invalid: error !== null,
      })}
      {error === null ? (
        hint !== null && (
          <p id={hintId} className="text-xs text-ink-muted">
            {hint}
          </p>
        )
      ) : (
        <p id={errorId} className="text-xs font-medium text-error-text">
          {error}
        </p>
      )}
    </div>
  );
}
