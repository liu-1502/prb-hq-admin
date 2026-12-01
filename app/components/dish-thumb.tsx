import {
  ImageIcon,
} from "lucide-react";
import { cn } from "~/lib/cn";

export function DishThumb({
  url,
  name,
  className,
}: {
  url: string | null;
  name: string;
  className?: string;
}) {
  if (url === null)
    return (
      <span
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-md bg-fill-hover text-ink-muted",
          className,
        )}
        aria-hidden="true"
      >
        <ImageIcon size={18} />
      </span>
    );
  return (
    <img
      src={url}
      alt={name}
      loading="lazy"
      className={cn("size-10 shrink-0 rounded-md object-cover", className)}
    />
  );
}
