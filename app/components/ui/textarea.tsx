import { cn } from "~/lib/cn";

export function Textarea({
  className,
  ...props
}: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "w-full min-w-0 resize-y rounded-xl border border-line-input bg-surface px-3 py-2 font-sans text-sm leading-6 font-normal text-ink transition-control outline-none placeholder:text-ink-muted hover:border-line-input-hover focus-visible:border-accent-500 disabled:cursor-not-allowed disabled:resize-none disabled:border-disabled-line disabled:bg-fill-hover disabled:text-ink-disabled aria-invalid:border-error",
        className,
      )}
      {...props}
    />
  );
}
