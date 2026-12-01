import {
  DownloadIcon,
} from "lucide-react";
import { Button } from "~/components/ui/button";

export type CsvColumn<T> = { header: string; value: (row: T) => string };

function cell(value: unknown) {
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function buildCsv<T>(rows: T[], columns: CsvColumn<T>[]) {
  return [
    columns.map((c) => cell(c.header)).join(","),
    ...rows.map((row) => columns.map((c) => cell(c.value(row))).join(",")),
  ].join("\r\n");
}

export function ExportCsvButton({
  name,
  build,
  disabled = false,
}: {
  name: string;
  build: () => string;
  disabled?: boolean;
}) {
  function download() {
    const day = new Date().toISOString().slice(0, 10);
    const url = URL.createObjectURL(
      new Blob([build()], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `${name}-${day}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <Button variant="plain" onClick={download} disabled={disabled}>
      <DownloadIcon size={18} /> Export CSV
    </Button>
  );
}
