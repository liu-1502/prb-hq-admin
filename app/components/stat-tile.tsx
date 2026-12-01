import { cn } from "~/lib/cn";
import { formatPercent } from "~/lib/format";

export function StatTile({
  label,
  value,
  delta = null,
  hint = null,
  tone = "default",
}: {
  label: React.ReactNode;
  value: React.ReactNode;
  delta?: number | null;
  hint?: React.ReactNode;
  tone?: "default" | "error";
}) {
  return (
    <div className="rounded-2xl border border-line-hair bg-surface p-4">
      <p className="text-sm text-ink-secondary">{label}</p>
      <p
        className={cn(
          "mt-1.5 font-mono text-2xl font-semibold tracking-tight tabular-nums",
          tone === "error" ? "text-error-text" : "text-ink-heading",
        )}
      >
        {value}
      </p>
      <div className="mt-1 flex items-center gap-2 text-xs">
        {delta !== null && (
          <span
            className={cn(
              "font-medium tabular-nums",
              delta > 0 && "text-success-text",
              delta < 0 && "text-error-text",
              delta === 0 && "text-ink-secondary",
            )}
          >
            {formatPercent(delta, { signed: true })}
          </span>
        )}
        {hint !== null && (
          <span className={tone === "error" ? "text-error-text" : "text-ink-muted"}>
            {hint}
          </span>
        )}
      </div>
    </div>
  );
}
