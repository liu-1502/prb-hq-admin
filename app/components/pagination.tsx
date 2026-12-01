import { Button } from "~/components/ui/button";
import { formatCount } from "~/lib/format";

export function TablePagination({
  rowCount,
  noun,
  pageIndex,
  pageCount,
  canPrevious,
  canNext,
  onPrevious,
  onNext,
}: {
  rowCount: number;
  noun: readonly [string, string];
  pageIndex: number;
  pageCount: number;
  canPrevious: boolean;
  canNext: boolean;
  onPrevious: () => void;
  onNext: () => void;
}) {
  return (
    <div className="mt-4 flex items-center justify-between gap-4 text-sm text-ink-secondary">
      <span>{formatCount(rowCount, noun)}</span>
      {pageCount > 1 && (
        <div className="flex items-center gap-3">
          <span>
            Page {pageIndex + 1} of {pageCount}
          </span>
          <Button
            variant="plain"
            size="compact"
            onClick={onPrevious}
            disabled={!canPrevious}
          >
            Previous
          </Button>
          <Button
            variant="plain"
            size="compact"
            onClick={onNext}
            disabled={!canNext}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
