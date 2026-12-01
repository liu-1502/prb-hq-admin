import { useLayoutEffect, useRef, useState } from "react";
import { cn } from "~/lib/cn";

/**
 * A table that turns its rows into cards when it no longer fits its column.
 * It measures its own narrowest width (min-content, as a table) against the
 * space it has, so the switch happens exactly where a sideways scroll would
 * start, whatever the table's columns. Each body cell is labelled with its
 * column's header (data-label) for the card layout; a column whose header is
 * only screen-reader text (actions, links) gets no label. Styles: app.css,
 * [data-layout="cards"].
 */
function useCardLayout() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLTableElement>(null);
  const [cards, setCards] = useState(false);
  const widenRef = useRef<() => void>(() => {});

  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    const table = tableRef.current;
    if (wrap === null || table === null) return;
    let frame = 0;

    const label = () => {
      const heads = [...table.querySelectorAll("thead tr:first-child > th")].map(
        (th) => {
          const shown = th.cloneNode(true) as HTMLElement;
          shown.querySelectorAll(".sr-only").forEach((el) => el.remove());
          return { text: shown.textContent?.trim() ?? "", span: (th as HTMLTableCellElement).colSpan || 1 };
        },
      );
      table.querySelectorAll("tbody > tr").forEach((tr) => {
        let col = 0;
        [...tr.children].forEach((td) => {
          const cell = td as HTMLTableCellElement;
          // Walk the header spans to find this cell's column.
          let at = 0;
          let text = "";
          for (const head of heads) {
            if (col >= at && col < at + head.span) text = head.text;
            at += head.span;
          }
          if (cell.colSpan > 1) text = "";
          if (cell.dataset.label !== text) cell.dataset.label = text;
          // A cell that shows only a dash says nothing; cards leave it out.
          const value = cell.textContent?.trim() ?? "";
          const empty =
            (value === "" || value === "—") &&
            cell.querySelector("button, a, input, img, svg:not([aria-hidden=true])") === null;
          if ((cell.dataset.empty === "true") !== empty) {
            if (empty) cell.dataset.empty = "true";
            else delete cell.dataset.empty;
          }
          col += cell.colSpan || 1;
        });
      });
    };

    // In cards, a field whose content is wider than its grid column (a long
    // badge, a long name) takes the card's whole width instead of spilling
    // out of its column or out of its own border.
    const widen = () => {
      if (wrap.dataset.layout !== "cards") return;
      const cells = [...table.querySelectorAll<HTMLElement>("tbody > tr > td")];
      cells.forEach((cell) => delete cell.dataset.wide);
      const wide = cells.filter((cell) =>
        [cell, ...cell.querySelectorAll<HTMLElement>("*")].some(
          (el) =>
            el.scrollWidth > el.clientWidth + 1 &&
            !el.classList.contains("truncate") &&
            getComputedStyle(el).overflowX === "visible",
        ),
      );
      wide.forEach((cell) => (cell.dataset.wide = "true"));
    };

    const check = () => {
      frame = 0;
      label();
      // Measure as a table even when showing cards; nothing paints between.
      const was = wrap.dataset.layout;
      delete wrap.dataset.layout;
      table.style.width = "min-content";
      const needed = table.getBoundingClientRect().width;
      table.style.width = "";
      if (was !== undefined) wrap.dataset.layout = was;
      setCards(needed > wrap.clientWidth + 1);
      widen();
    };
    widenRef.current = widen;
    const schedule = () => {
      if (frame === 0) frame = requestAnimationFrame(check);
    };

    check();
    const resize = new ResizeObserver(schedule);
    resize.observe(wrap);
    const mutate = new MutationObserver(schedule);
    mutate.observe(table, { childList: true, subtree: true, characterData: true });
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      mutate.disconnect();
    };
  }, []);

  // After switching to cards, lay the wide fields out once the cards exist.
  useLayoutEffect(() => {
    if (cards) widenRef.current();
  }, [cards]);

  return { wrapRef, tableRef, cards };
}

export function Table({ className, ...props }: React.ComponentProps<"table">) {
  const { wrapRef, tableRef, cards } = useCardLayout();
  return (
    <div
      ref={wrapRef}
      data-slot="table-container"
      data-layout={cards ? "cards" : undefined}
      className="relative w-full overflow-x-auto rounded-xl border border-table-line bg-surface"
    >
      <table
        ref={tableRef}
        data-slot="table"
        // 02_Whitelabel Base › Table: cells pad 16, text_dark; header cells
        // bg_neutral_50, semibold; 1px border_neutral. The DS sets 16/24 —
        // Cells are 48px: 14px above and below a 20px line (derived; the DS
        // cell pads 16 on 16/24, 56px). HQ reads these with a mouse and scans
        // long lists, so it fits more rows; headers never wrap. Cells pad 12 at
        // the sides (DS 16) and set figures in Inter's tabular digits rather
        // than IBM Plex Mono, so tables fit the page without a sideways scroll;
        // names and dates wrap when it is tight, figures never do.
        // HQ uses 14/24 (text-sm) by decision: its tables have far more
        // columns than the app the DS was drawn for, and 16px wrapped them.
        className={cn("w-full border-collapse font-sans text-sm text-ink", className)}
        {...props}
      />
    </div>
  );
}

export function TableHeader({
  className,
  ...props
}: React.ComponentProps<"thead">) {
  return (
    <thead
      data-slot="table-header"
      className={cn("bg-table-head", className)}
      {...props}
    />
  );
}

export function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
  return <tbody data-slot="table-body" className={cn(className)} {...props} />;
}

export function TableRow({
  className,
  selected = false,
  ...props
}: React.ComponentProps<"tr"> & { selected?: boolean }) {
  return (
    <tr
      data-slot="table-row"
      data-selected={selected ? "true" : null}
      className={cn(
        "border-b border-table-hair transition-[background-color] duration-[120ms] ease-in last:border-b-0 hover:bg-table-band data-selected:bg-accent-tint-96 data-selected:hover:bg-accent-tint-96",
        className,
      )}
      {...props}
    />
  );
}

const headInner =
  "inline-flex items-center gap-1 group-data-[align=center]/head:justify-center group-data-[align=right]/head:justify-end";

export type Align = "left" | "center" | "right";

export function TableHead({
  className,
  children,
  align = "left",
  sortable = false,
  direction = null,
  onClick,
  ...props
}: Omit<React.ComponentProps<"th">, "align" | "onClick"> & {
  align?: Align;
  sortable?: boolean;
  direction?: "asc" | "desc" | null;
  onClick?: (event: React.MouseEvent<HTMLElement>) => void;
}) {
  const inner = (
    <>
      {children}
      {direction === null ? null : (
        <span aria-hidden="true">{direction === "asc" ? "↑" : "↓"}</span>
      )}
    </>
  );

  return (
    <th
      data-slot="table-head"
      data-align={align}
      data-sortable={sortable ? "true" : null}
      {...(sortable
        ? {
            "aria-sort":
              direction === "asc"
                ? ("ascending" as const)
                : direction === "desc"
                  ? ("descending" as const)
                  : ("none" as const),
          }
        : {})}
      className={cn(
        "group/head border-r border-table-hair px-3 py-3.5 text-left align-middle text-sm leading-5 font-semibold whitespace-nowrap text-ink transition-colors duration-[120ms] last:border-r-0 data-sortable:hover:text-ink data-[align=center]:text-center data-[align=right]:text-right",
        className,
      )}
      onClick={sortable ? undefined : onClick}
      {...props}
    >
      {sortable ? (
        <button
          type="button"
          data-slot="table-sort"
          onClick={onClick}
          className={cn(
            headInner,
            "flex w-full cursor-pointer rounded-xs font-semibold outline-none select-none focus-visible:focus-ring",
          )}
        >
          {inner}
        </button>
      ) : (
        <span className={headInner}>{inner}</span>
      )}
    </th>
  );
}

/**
 * How much a cell's value matters in its row, so a row reads at a glance:
 * `strong` for the value the table exists to show (bold), `quiet` for
 * supporting detail (secondary grey). Default is plain.
 */
export type Emphasis = "strong" | "quiet";

const EMPHASIS: Record<Emphasis, string> = {
  strong: "font-semibold text-ink-strong",
  quiet: "text-ink-secondary",
};

export function TableCell({
  className,
  align = "left",
  mono = false,
  emphasis,
  time = false,
  ...props
}: Omit<React.ComponentProps<"td">, "align"> & {
  align?: Align;
  mono?: boolean;
  emphasis?: Emphasis;
  /** A date or time: always the least emphasis, regular and grey. */
  time?: boolean;
}) {
  return (
    <td
      data-slot="table-cell"
      data-align={align}
      data-mono={mono ? "true" : null}
      data-emphasis={emphasis}
      data-time={time ? "true" : null}
      className={cn(
        "border-r border-table-hair px-3 py-3.5 align-middle leading-5 [&_.font-mono]:font-sans [&_.font-mono]:tabular-nums [&_.text-sm]:leading-5 [&_[data-slot=badge]]:-my-0.5 [&_[data-slot=badge]]:align-top [&_[data-slot=button]]:-my-1.5 last:border-r-0 data-mono:tabular-nums data-[align=center]:text-center data-[align=right]:text-right",
        emphasis !== undefined && EMPHASIS[emphasis],
        time && "font-normal text-ink-secondary",
        className,
      )}
      {...props}
    />
  );
}
