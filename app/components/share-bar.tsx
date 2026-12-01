import { formatPercent } from "~/lib/format";

const TONES = {
  accent: "bg-accent-500",
  success: "bg-success",
  warning: "bg-warning",
  error: "bg-error",
  neutral: "bg-ink-muted",
} as const;

export type ShareItem = {
  label: string;
  value: number;
  tone: keyof typeof TONES;
};

/** One bar split by share, with a legend under it. */
export function ShareBar({
  items,
  format,
  label,
}: {
  items: ShareItem[];
  format: (value: number) => string;
  label: string;
}) {
  const total = items.reduce((sum, item) => sum + item.value, 0);
  const shareOf = (value: number) => (total === 0 ? 0 : value / total);

  return (
    <div role="img" aria-label={label} className="flex flex-col gap-4">
      <div className="flex h-3 overflow-hidden rounded-full bg-fill-hover">
        {items.map((item) => (
          <div
            key={item.label}
            title={`${item.label}: ${format(item.value)}`}
            className={TONES[item.tone]}
            style={{ width: `${shareOf(item.value) * 100}%` }}
          />
        ))}
      </div>
      <ul className="flex flex-col gap-2 text-sm">
        {items.map((item) => (
          <li key={item.label} className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className={`size-2.5 rounded-full ${TONES[item.tone]}`}
            />
            <span className="flex-1 text-ink-strong">{item.label}</span>
            <span className="font-mono text-ink-secondary tabular-nums">
              {format(item.value)}
            </span>
            <span className="w-12 text-right font-mono text-ink-muted tabular-nums">
              {formatPercent(shareOf(item.value), { maximumFractionDigits: 0 })}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
