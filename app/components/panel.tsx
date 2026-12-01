import { cn } from "~/lib/cn";

export function Panel({
  title = null,
  description = null,
  actions = null,
  divided = false,
  className,
  children,
}: {
  title?: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  /** A rule under the header, for a panel whose body is not a form. */
  divided?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      className={cn("rounded-2xl border border-line-hair bg-surface p-5", className)}
    >
      {(title !== null || actions !== null) && (
        <div
          className={cn(
            "mb-4 flex items-start justify-between gap-3",
            divided && "flex-wrap border-b border-line-hair pb-4",
          )}
        >
          <div className="min-w-0">
            {title !== null && (
              <h2 className="text-base font-semibold text-ink-heading">
                {title}
              </h2>
            )}
            {description !== null && (
              <p className="mt-0.5 text-sm text-ink-secondary">
                {description}
              </p>
            )}
          </div>
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}
