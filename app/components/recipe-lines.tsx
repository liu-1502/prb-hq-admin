import {
  PlusIcon,
  Trash2Icon,
} from "lucide-react";
import { Button } from "~/components/ui/button";
import { Checkbox } from "~/components/ui/checkbox";
import { Input, InputGroup, InputSuffix } from "~/components/ui/input";
import { Select } from "~/components/ui/select";
import type { StockItem } from "~/mock/types";

export const NO_PICK = "";

export type DraftLine = {
  key: string;
  stockItemId: string;
  qty: string;
  optional: boolean;
};

let lineSeq = 0;

export function newLine(): DraftLine {
  lineSeq += 1;
  return { key: `line-${lineSeq}`, stockItemId: NO_PICK, qty: "", optional: false };
}

export function toDraftLines(
  lines: { stockItemId: string; qty: string; optional: boolean }[],
): DraftLine[] {
  return lines.map((line) => {
    lineSeq += 1;
    return {
      key: `line-${lineSeq}`,
      stockItemId: line.stockItemId,
      qty: line.qty,
      optional: line.optional,
    };
  });
}

export function validateLines(
  lines: DraftLine[],
  { allowEmpty }: { allowEmpty: boolean },
) {
  const perLine: Record<string, string | null> = {};
  for (const line of lines) {
    perLine[line.key] =
      line.stockItemId === NO_PICK
        ? "Pick a stock item."
        : line.qty.trim() === ""
          ? "Enter a quantity."
          : !/^\d+(\.\d{1,3})?$/.test(line.qty.trim())
            ? "Use a number, up to 3 decimals."
            : Number(line.qty) <= 0
              ? "Use a quantity above 0."
              : null;
  }
  return {
    lines: perLine,
    empty:
      !allowEmpty && lines.length === 0
        ? "A dish recipe needs at least one stock item."
        : null,
  };
}

export function hasLineErrors(result: ReturnType<typeof validateLines>) {
  return (
    result.empty !== null ||
    Object.values(result.lines).some((value) => value !== null)
  );
}

/** Rows of stock item + quantity, as the console's recipe editors use. */
export function RecipeLinesEditor({
  lines,
  stockItems,
  withOptional,
  errors,
  onChange,
}: {
  lines: DraftLine[];
  stockItems: StockItem[];
  withOptional: boolean;
  errors: Record<string, string | null> | null;
  onChange: (next: DraftLine[]) => void;
}) {
  const byId = new Map(stockItems.map((item) => [item.id, item]));
  const columns = withOptional
    ? "grid-cols-[1fr_9rem_6rem_2.5rem]"
    : "grid-cols-[1fr_9rem_2.5rem]";

  const patch = (key: string, next: Partial<DraftLine>) =>
    onChange(lines.map((line) => (line.key === key ? { ...line, ...next } : line)));

  return (
    <div className="flex flex-col gap-2">
      {lines.length > 0 && (
        <div
          className={`grid ${columns} items-center gap-2 px-1 text-xs text-ink-muted`}
        >
          <span>Stock item</span>
          <span>Qty per portion</span>
          {withOptional && <span>Optional</span>}
          <span className="sr-only">Remove</span>
        </div>
      )}
      {lines.map((line, index) => {
        const item = byId.get(line.stockItemId);
        const taken = new Set(
          lines.filter((l) => l.key !== line.key).map((l) => l.stockItemId),
        );
        const pickable = stockItems.filter(
          (s) => s.id === line.stockItemId || (!s.archived && !taken.has(s.id)),
        );
        const error = errors?.[line.key] ?? null;
        return (
          <div key={line.key} className="flex flex-col gap-1">
            <div className={`grid ${columns} items-center gap-2`}>
              <Select
                label={`Line ${index + 1} stock item`}
                value={line.stockItemId}
                onChange={(next) => patch(line.key, { stockItemId: next })}
                invalid={error !== null && line.stockItemId === NO_PICK}
                options={[
                  ...(line.stockItemId === NO_PICK
                    ? [{ value: NO_PICK, label: "Pick a stock item…" }]
                    : []),
                  ...(line.stockItemId !== NO_PICK && item === undefined
                    ? [{ value: line.stockItemId, label: line.stockItemId }]
                    : []),
                  ...pickable.map((s) => ({
                    value: s.id,
                    label: s.archived ? `${s.name} (archived)` : s.name,
                  })),
                ]}
              />
              <InputGroup>
                <Input
                  aria-label={`Line ${index + 1} quantity`}
                  inputMode="decimal"
                  placeholder="0"
                  value={line.qty}
                  onChange={(e) => patch(line.key, { qty: e.target.value })}
                  aria-invalid={
                    (error !== null && line.stockItemId !== NO_PICK) || undefined
                  }
                />
                <InputSuffix>{item?.unit ?? ""}</InputSuffix>
              </InputGroup>
              {withOptional && (
                <label className="flex items-center gap-2 text-sm text-ink">
                  <Checkbox
                    aria-label={`Line ${index + 1} optional`}
                    checked={line.optional}
                    onCheckedChange={(next) =>
                      patch(line.key, { optional: next === true })
                    }
                  />
                  <span aria-hidden="true">Optional</span>
                </label>
              )}
              <Button
                type="button"
                variant="ghost"
                size="compact"
                aria-label={`Remove line ${index + 1}`}
                onClick={() => onChange(lines.filter((l) => l.key !== line.key))}
              >
                <Trash2Icon size={16} />
              </Button>
            </div>
            {error !== null && (
              <p className="px-1 text-xs font-medium text-error-text">{error}</p>
            )}
          </div>
        );
      })}
      <Button
        type="button"
        variant="plain"
        size="compact"
        className="self-start gap-1.5"
        onClick={() => onChange([...lines, newLine()])}
      >
        <PlusIcon size={16} /> Add stock item
      </Button>
    </div>
  );
}
