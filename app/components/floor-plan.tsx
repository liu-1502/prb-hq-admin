import { useLayoutEffect, useRef, useState } from "react";

import { Panel } from "~/components/panel";
import { EmptyState, ErrorState, LoadingRows } from "~/components/states";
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
import { formatCount } from "~/lib/format";
import { usePending } from "~/lib/pending";
import { useFloorPlan } from "~/mock/queries";
import type {
  FloorArea,
  FloorMark,
  FloorTable,
  Outlet,
} from "~/mock/types";

/*
 * Geometry is the till's (prototypes/till-v2.html). One unit is the width of
 * a table: `.tb` is `var(--u)` wide, and `tbExt` returns HALF extents, so a
 * square or round table is 1u across and a long one 1.9u by 1u. An area's w/h
 * bound the table centres.
 */
const LONG_U: [number, number] = [1.9, 1];
/** Room around the centres: half a table, its chairs (to 0.64u), some air. */
const PAD_U = 0.9;
/**
 * Pixels per unit. The room grows evenly to fill the card's width, up to 1.5×
 * the till's 60px (so a small room doesn't balloon), and never taller than
 * the screen has left below it, so the whole room is in view. The layout is
 * the till's; only its scale changes. A narrow pane scrolls.
 */
const MAX_U = 90;
/** Room kept under the map for the card's foot and the page's margin. */
const BELOW_PX = 96;
const MIN_U = 28;
/** Below this a table has no room for a second line. */
const SEATS_LINE_U = 52;

function size(table: FloorTable): [number, number] {
  if (table.shape !== "long") return [1, 1];
  return table.vert ? [LONG_U[1], LONG_U[0]] : LONG_U;
}

type Chair = { angle: number; along: number; out: number };

/** Chairs by seat count and shape — the till's `tbChairs`, same numbers. */
function chairs(table: FloorTable, seats: number): { list: Chair[]; w: number } {
  const n = Math.max(1, Math.min(12, seats));
  const list: Chair[] = [];
  if (table.shape === "long") {
    const ends = n >= 6 ? 2 : 0;
    const top = Math.ceil((n - ends) / 2);
    const bottom = n - ends - top;
    const turn = table.vert ? 90 : 0;
    for (const [angle, count] of [[0, top], [180, bottom]] as const)
      for (let k = 0; k < count; k++)
        list.push({
          angle: angle + turn,
          along: (k - (count - 1) / 2) * (1.7 / count),
          out: 0.6,
        });
    if (ends > 0)
      list.push(
        { angle: 90 + turn, along: 0, out: 1.05 },
        { angle: 270 + turn, along: 0, out: 1.05 },
      );
    return { list, w: Math.min(0.38, 1.7 / Math.max(1, top) - 0.08) };
  }
  if (table.shape === "square") {
    // top, right, bottom, left
    const per = [0, 0, 0, 0];
    const order = n === 2 ? [3, 1] : [0, 2, 3, 1];
    for (let i = 0; i < n; i++) per[order[i % order.length]] += 1;
    per.forEach((count, side) => {
      for (let k = 0; k < count; k++)
        list.push({
          angle: side * 90,
          along: count === 1 ? 0 : (k - (count - 1) / 2) * (0.9 / count),
          out: 0.6,
        });
    });
    return { list, w: Math.min(0.38, 0.86 / Math.max(...per) - 0.07) };
  }
  const first = n === 4 ? 45 : n === 2 ? 90 : 0;
  for (let i = 0; i < n; i++)
    list.push({ angle: first + (i * 360) / n, along: 0, out: 0.6 });
  return { list, w: Math.min(0.38, 2.3 / n) };
}

/** Pixels per unit for a room `roomW` units wide, from the space it is given. */
function useUnit(roomW: number, roomH: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [u, setU] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (el === null) return;
    const measure = () => {
      const byWidth = el.clientWidth / roomW;
      const top = el.getBoundingClientRect().top + window.scrollY;
      const byHeight = (window.innerHeight - top - BELOW_PX) / roomH;
      setU(
        Math.max(
          MIN_U,
          Math.floor(Math.min(MAX_U, byWidth, byHeight) * 100) / 100,
        ),
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [roomW, roomH]);
  return [ref, u] as const;
}

/** The till's `.tb .n`: the code grows with the table, 0.31 of it, to 24px. */
/** Grows with the table, as the till's does, in whole even steps. */
const codeSize = (u: number) => Math.max(10, Math.min(24, Math.round((u * 0.31) / 2) * 2));

/*
 * A dine-in table, drawn as the till draws it: a rounded square with a 1.5px
 * outline, a chair bar per seat, the code in bold. One hue per table — the
 * outline, the chairs and the fill take the same colour.
 *   free    white, grey outline            (.tb)
 *   seated  solid accent, white code       (.tb.busy)
 *   hidden  the free table, dashed, at 42% (.ed-t.hid)
 */
function DineInTable({
  table,
  seats,
  u,
  onEdit,
}: {
  table: FloorTable;
  seats: number;
  u: number;
  onEdit: (() => void) | null;
}) {
  const [w, h] = size(table);
  const { list, w: chairW } = chairs(table, seats);
  const seated = table.sessionOpen && !table.hidden;
  const tone = seated
    ? "border-accent-500 bg-accent-500 text-accent-500"
    : `border-ink-muted bg-surface text-ink-muted ${table.hidden ? "border-dashed opacity-[.42]" : ""}`;
  const hover = seated
    ? "hover:border-accent-hover hover:bg-accent-hover hover:text-accent-hover"
    : "hover:border-ink-strong hover:text-ink-strong";
  const ink = seated ? "text-on-accent" : "text-ink-strong";
  const facts = [
    formatCount(seats, ["seat", "seats"]),
    table.hidden ? "hidden from the floor view" : null,
    seated ? "seated now" : null,
  ]
    .filter(Boolean)
    .join(", ");
  const className = `absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center gap-[3px] border-[1.5px] ${tone}`;
  const style = {
    left: (table.x + PAD_U) * u,
    top: (table.y + PAD_U) * u,
    width: w * u,
    height: h * u,
    borderRadius: table.shape === "round" ? "50%" : u * 0.2,
  };
  const body = (
    <>
      {list.map((chair, i) => (
        <span
          key={i}
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 rounded-full bg-current"
          style={{
            width: chairW * u,
            height: 0.085 * u,
            transform: `translate(-50%, -50%) rotate(${chair.angle}deg) translate(${chair.along * u}px, ${-chair.out * u}px)`,
          }}
        />
      ))}
      <span
        className={`leading-none font-bold tracking-[-0.01em] ${ink}`}
        style={{ fontSize: codeSize(u) }}
      >
        {table.code}
      </span>
      {u >= SEATS_LINE_U && (
        <span className={`text-xs leading-none font-semibold tabular-nums ${ink}`}>
          {formatCount(seats, ["seat", "seats"])}
        </span>
      )}
    </>
  );

  if (onEdit === null)
    return (
      <div
        className={className}
        style={style}
        title={`Table ${table.code}: ${facts}`}
      >
        {body}
      </div>
    );

  return (
    <button
      type="button"
      onClick={onEdit}
      title={`Table ${table.code}: ${facts}`}
      aria-label={`Table ${table.code}, ${facts}. Change seats`}
      style={style}
      className={`${className} ${hover} cursor-pointer outline-none focus-visible:focus-ring active:scale-[.94]`}
    >
      {body}
    </button>
  );
}

/** The counter and any walls: what staff steer by, never a table. */
function MarkShape({ mark, u }: { mark: FloorMark; u: number }) {
  const wall = mark.kind === "wall";
  return (
    <div
      className={`absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center ${
        wall
          ? "rounded-full bg-line-dashed"
          : // Solid, not translucent: the counter's two blocks overlap at the
            // corner of its L, and a see-through fill would darken there.
            "bg-fill-active font-bold tracking-[0.1em] text-ink-secondary uppercase"
      }`}
      style={{
        left: (mark.x + PAD_U) * u,
        top: (mark.y + PAD_U) * u,
        width: mark.w * u,
        height: mark.h * u,
        borderRadius: wall ? undefined : Math.min(12, u * 0.16),
        // The till's 11px label, eased down so it still fits a small room.
        fontSize: u >= 50 ? 12 : 10,
      }}
      aria-hidden="true"
    >
      {mark.label !== "" && <span className="whitespace-nowrap">{mark.label}</span>}
    </div>
  );
}

function SeatsDialog({
  table,
  seats,
  onSave,
  onClose,
}: {
  table: FloorTable;
  seats: number;
  onSave: (next: number) => void;
  onClose: () => void;
}) {
  const [value, setValue] = useState(String(seats));
  const [submitted, setSubmitted] = useState(false);
  const [pending, run] = usePending();
  const error =
    /^\d+$/.test(value.trim()) && Number(value) >= 1 && Number(value) <= 20
      ? null
      : "Enter a whole number from 1 to 20.";

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-[420px]">
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            setSubmitted(true);
            if (error !== null) return;
            run(() => {
              onSave(Number(value));
              toast.success(
                `Table ${table.code} now seats ${formatCount(Number(value), ["guest", "guests"])}`,
              );
              onClose();
            });
          }}
        >
          <DialogHeader>
            <DialogTitle>Seats at table {table.code}</DialogTitle>
            <DialogDescription>
              Capacity, not the guests on the table now. Covers above the
              capacity warn the cashier; they are never blocked.
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="gap-3">
            <Field label="Seats" error={submitted ? error : null}>
              {({ id, describedBy, invalid }) => (
                <Input
                  placeholder="e.g. 4"
                  id={id}
                  inputMode="numeric"
                  className="w-24"
                  value={value}
                  autoFocus
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                  onChange={(e) => setValue(e.target.value)}
                />
              )}
            </Field>
            {table.sessionOpen && (
              <p className="text-sm text-warning-text">
                This table is seated right now. The new capacity applies from
                the next session.
              </p>
            )}
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="plain" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** One entry of the strip over the map — the till's `.flr-stat`. */
function Stat({
  mark = null,
  count,
  children,
}: {
  mark?: React.ReactNode;
  count: number;
  children: React.ReactNode;
}) {
  return (
    <li className="flex items-center gap-2 whitespace-nowrap">
      {mark}
      <span>
        <b className="font-bold text-ink-strong tabular-nums">{count}</b>{" "}
        {children}
      </span>
    </li>
  );
}

const DOT = "inline-block size-3.5 flex-none rounded-full";

function AreaPanel({
  area,
  tables,
  marks,
  seatsOf,
  canEdit,
  onEdit,
}: {
  area: FloorArea;
  tables: FloorTable[];
  marks: FloorMark[];
  seatsOf: (table: FloorTable) => number;
  canEdit: boolean;
  onEdit: (table: FloorTable) => void;
}) {
  // The stored w/h bound the centres; add room so the outer tables fit.
  const room = { w: area.w + PAD_U * 2, h: area.h + PAD_U * 2 };
  const [frame, u] = useUnit(room.w, room.h);

  const live = tables.filter((t) => !t.hidden);
  const seats = live.reduce((sum, t) => sum + seatsOf(t), 0);
  const seated = live.filter((t) => t.sessionOpen).length;
  const hidden = tables.length - live.length;

  return (
    <Panel
      divided
      title={area.name}
      description={
        canEdit
          ? "Click a table to change how many guests it seats."
          : "Read-only: you need the “manage outlets” permission to change seats."
      }
      actions={
        tables.length === 0 ? null : (
          // Counts and key in one strip, as over the till's floor.
          <ul className="flex flex-wrap items-center justify-end gap-x-6 gap-y-2 self-center text-sm text-ink-secondary">
            <Stat count={seats}>{seats === 1 ? "seat" : "seats"}</Stat>
            <Stat
              mark={<span className={`${DOT} border-[1.5px] border-ink-muted bg-surface`} />}
              count={live.length - seated}
            >
              free
            </Stat>
            <Stat mark={<span className={`${DOT} bg-accent-500`} />} count={seated}>
              seated now
            </Stat>
            {hidden > 0 && (
              <Stat
                mark={
                  <span className={`${DOT} border-[1.5px] border-dashed border-ink-muted bg-surface opacity-[.42]`} />
                }
                count={hidden}
              >
                hidden
              </Stat>
            )}
          </ul>
        )
      }
    >
      {tables.length === 0 ? (
        <p className="text-sm text-ink-muted">No tables in this area.</p>
      ) : (
        <>
          <div ref={frame} className="overflow-x-auto">
            <div
              role="group"
              aria-label={`Floor plan of ${area.name}`}
              className="relative mx-auto"
              style={{ width: room.w * u, height: room.h * u }}
            >
              {u > 0 && (
                <>
                  {marks.map((mark) => (
                    <MarkShape key={mark.id} mark={mark} u={u} />
                  ))}
                  {tables.map((table) => (
                    <DineInTable
                      key={table.id}
                      table={table}
                      seats={seatsOf(table)}
                      u={u}
                      onEdit={
                        canEdit && !table.hidden ? () => onEdit(table) : null
                      }
                    />
                  ))}
                </>
              )}
            </div>
          </div>
        </>
      )}
      <p className="mt-2 border-t border-line-hair pt-3 text-sm text-ink-secondary">
        {area.expoPrinter === null
          ? "No expo printer. Rounds for this area print at the stations only."
          : `Expo ticket prints at ${area.expoPrinter}.`}
      </p>
    </Panel>
  );
}

/**
 * The floor plan is set up at the outlet (PRD NR-24). HQ reads it, and — by a
 * decision taken against NR-24 — may set the seats of a table. Adding, hiding
 * and moving tables stays at the outlet.
 */
export function FloorPlanView({
  outlet,
  canEdit,
}: {
  outlet: Outlet;
  canEdit: boolean;
}) {
  const query = useFloorPlan(outlet.id);
  const [seatOverrides, setSeatOverrides] = useState<Record<string, number>>({});
  const [editing, setEditing] = useState<FloorTable | null>(null);
  const seatsOf = (table: FloorTable) =>
    seatOverrides[table.id] ?? table.seats;

  if (query.isPending) return <LoadingRows label="Loading the floor plan…" />;
  if (query.isError)
    return (
      <ErrorState
        title="Could not load the floor plan."
        onRetry={() => void query.refetch()}
      />
    );

  const { areas, tables, marks } = query.data;

  return (
    <div className="flex flex-col gap-6">
      {areas.length === 0 ? (
        <EmptyState
          title="No areas yet"
          description="The outlet sets up its areas and tables on a device at the counter."
        />
      ) : (
        areas.map((area) => (
          <AreaPanel
            key={area.id}
            area={area}
            tables={tables.filter((t) => t.areaId === area.id)}
            marks={marks.filter((m) => m.areaId === area.id)}
            seatsOf={seatsOf}
            canEdit={canEdit}
            onEdit={setEditing}
          />
        ))
      )}

      {editing !== null && (
        <SeatsDialog
          table={editing}
          seats={seatsOf(editing)}
          onSave={(next) =>
            setSeatOverrides((prev) => ({ ...prev, [editing.id]: next }))
          }
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}
