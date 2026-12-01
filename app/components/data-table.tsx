import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
} from "@tanstack/react-table";
import { useRowLink } from "~/components/row-link";
import { cn } from "~/lib/cn";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  type Align,
  type Emphasis,
} from "~/components/table";
import { TablePagination } from "~/components/pagination";

declare module "@tanstack/react-table" {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData extends unknown, TValue> {
    align?: Align;
    mono?: boolean;
    emphasis?: Emphasis;
    time?: boolean;
  }
}

/** Mirrors the column helper the original console builds its tables with. */
export function columnHelper<T>() {
  const helper = createColumnHelper<T>();
  return {
    accessor: helper.accessor.bind(helper),
    display: helper.display.bind(helper),
    columns: (defs: ColumnDef<T, any>[]) => defs,
  };
}

export function DataTable<T>({
  rows,
  columns,
  noun,
  pageSize = 10,
  isRowMuted = null,
  rowHref = null,
}: {
  rows: T[];
  columns: ColumnDef<T, any>[];
  noun: readonly [string, string];
  pageSize?: number;
  isRowMuted?: ((row: T) => boolean) | null;
  /** Makes the whole row open this page — see `useRowLink`. */
  rowHref?: ((row: T) => string) | null;
}) {
  const rowLink = useRowLink();
  const table = useReactTable({
    data: rows,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageIndex: 0, pageSize } },
  });

  return (
    <>
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((group) => (
            <TableRow key={group.id}>
              {group.headers.map((header) => {
                const sorted = header.column.getIsSorted();
                return (
                  <TableHead
                    key={header.id}
                    align={header.column.columnDef.meta?.align ?? "left"}
                    sortable={header.column.getCanSort()}
                    direction={sorted === false ? null : sorted}
                    onClick={header.column.getToggleSortingHandler()}
                  >
                    {flexRender(
                      header.column.columnDef.header,
                      header.getContext(),
                    )}
                  </TableHead>
                );
              })}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows.map((row) => {
            const link = rowHref === null ? null : rowLink(rowHref(row.original));
            return (
            <TableRow
              key={row.id}
              className={cn(
                isRowMuted?.(row.original) && "text-ink-muted",
                link?.className,
              )}
              onClick={link?.onClick}
            >
              {row.getAllCells().map((cell) => (
                <TableCell
                  key={cell.id}
                  align={cell.column.columnDef.meta?.align ?? "left"}
                  mono={cell.column.columnDef.meta?.mono ?? false}
                  emphasis={cell.column.columnDef.meta?.emphasis}
                  time={cell.column.columnDef.meta?.time ?? false}
                  className={cn(
                    cell.column.columnDef.meta?.mono && "whitespace-nowrap",
                  )}
                >
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </TableCell>
              ))}
            </TableRow>
            );
          })}
        </TableBody>
      </Table>
      <TablePagination
        rowCount={table.getRowCount()}
        noun={noun}
        pageIndex={table.getState().pagination.pageIndex}
        pageCount={table.getPageCount()}
        canPrevious={table.getCanPreviousPage()}
        canNext={table.getCanNextPage()}
        onPrevious={() => table.previousPage()}
        onNext={() => table.nextPage()}
      />
    </>
  );
}
