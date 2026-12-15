import {
  ChevronRightIcon,
} from "lucide-react";
import { useNavigate } from "react-router";

/**
 * Makes a whole table row open a page. Keep a real link to the same page in
 * one cell: the row click is for the mouse, the link for keyboard and screen
 * readers, and a click on any link or button inside the row is left to it.
 * Cmd/Ctrl-click opens a new tab, as on the link.
 */
export function useRowLink() {
  const navigate = useNavigate();
  return (href: string) => ({
    className: "group cursor-pointer",
    onClick: (event: React.MouseEvent<HTMLTableRowElement>) => {
      if ((event.target as Element).closest("a, button, input, label")) return;
      if (event.metaKey || event.ctrlKey)
        // A new tab needs the app's base path; navigate() adds it itself.
        window.open(import.meta.env.BASE_URL.replace(/\/$/, "") + href, "_blank");
      else navigate(href);
    },
  });
}

/** The chevron at the end of a row that opens a page — the cue before a hover. */
export function RowChevron() {
  return (
    <ChevronRightIcon
      aria-hidden="true"
      className="size-4 text-ink-muted group-hover:text-ink-strong"
    />
  );
}

/** Link classes for the cell that names the row. Always underlined, as every
    text link is: colour alone does not say it can be clicked. */
export const ROW_LINK = "font-medium text-accent-700 underline underline-offset-2";
