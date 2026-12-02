import { useId } from "react";
import { cn } from "~/lib/cn";

/**
 * The assistant's sparkle: a four-point star with a small cross, filled with
 * the AI gradient (brand green to the gold of the assistant). The glyph is
 * centred in its box, so it sits true beside a label. One mark for the
 * assistant wherever it shows: on "Ask assistant", and as the star on the
 * assistant's avatar (`AiStar`).
 */
export function AiSparkle({
  size = 22,
  className,
}: {
  size?: number;
  className?: string;
}) {
  const id = useId();
  return (
    <svg
      width={size}
      height={size}
      viewBox="3 3 18 18"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--accent-500)" />
          <stop offset="1" stopColor="var(--ai-gold)" />
        </linearGradient>
      </defs>
      <path
        fill={`url(#${id})`}
        d="M13.5 5.25c.7 4.6 2.9 6.8 7.5 7.5-4.6.7-6.8 2.9-7.5 7.5-.7-4.6-2.9-6.8-7.5-7.5 4.6-.7 6.8-2.9 7.5-7.5Z"
      />
      <path fill={`url(#${id})`} d="M5 3.75h1v2h2v1H6v2H5v-2H3v-1h2Z" />
    </svg>
  );
}

/**
 * The sparkle on the assistant's avatar, over its top-right corner (where the
 * gold star image sat). Put it inside a `relative` box the avatar fills; it
 * scales with that box (`.ai-s` in app.css).
 */
export function AiStar() {
  return <AiSparkle className="ai-s" />;
}
