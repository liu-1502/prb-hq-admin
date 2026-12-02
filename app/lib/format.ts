/* Number / money / date formatting — mirrors the original console helpers. */

const LOCALE = "en-MY";
export const TIMEZONE = "Asia/Kuala_Lumpur";

/** Parses a decimal string from the API; blank or unparseable becomes null. */
export function parseDecimal(value: string | null | undefined): number | null {
  if (value == null || value.trim() === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

export function parseDecimalOrZero(value: string | null | undefined): number {
  return parseDecimal(value) ?? 0;
}

const number = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 });

export function formatNumber(
  value: number | string | null,
  options: { maximumFractionDigits?: number; signed?: boolean } = {},
): string {
  const n = typeof value === "number" ? value : parseDecimal(value);
  if (n === null) return "—";
  const fmt =
    options.maximumFractionDigits === undefined
      ? number
      : new Intl.NumberFormat(LOCALE, {
          maximumFractionDigits: options.maximumFractionDigits,
        });
  if (options.signed) {
    const sign = n > 0 ? "+" : n < 0 ? "−" : "";
    return `${sign}${fmt.format(Math.abs(n))}`;
  }
  return fmt.format(n);
}

/** "3 outlets" / "1 outlet" */
export function formatCount(
  value: number,
  noun: readonly [string, string],
): string {
  return `${formatNumber(value)} ${value === 1 ? noun[0] : noun[1]}`;
}

const currency = new Intl.NumberFormat(LOCALE, {
  style: "currency",
  currency: "MYR",
});
const currencyPrecise = new Intl.NumberFormat(LOCALE, {
  style: "currency",
  currency: "MYR",
  maximumFractionDigits: 4,
});
const currencyCompact = new Intl.NumberFormat(LOCALE, {
  style: "currency",
  currency: "MYR",
  notation: "compact",
  maximumFractionDigits: 1,
});

export function formatMoney(
  value: number | string | null,
  options: { compact?: boolean; precise?: boolean } = {},
): string {
  const n = typeof value === "number" ? value : parseDecimal(value);
  if (n === null) return "—";
  if (options.compact) return currencyCompact.format(n);
  return (options.precise ? currencyPrecise : currency).format(n);
}

export function formatPercent(
  value: number | null,
  options: { maximumFractionDigits?: number; signed?: boolean } = {},
): string {
  if (value === null || !Number.isFinite(value)) return "—";
  return new Intl.NumberFormat(LOCALE, {
    style: "percent",
    minimumFractionDigits: 0,
    maximumFractionDigits: options.maximumFractionDigits ?? 1,
    signDisplay: options.signed ? "exceptZero" : "auto",
  }).format(value);
}

const dateTimeFmt = new Intl.DateTimeFormat(LOCALE, {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: TIMEZONE,
});
const dateFmt = new Intl.DateTimeFormat(LOCALE, {
  dateStyle: "medium",
  timeZone: TIMEZONE,
});

function toDate(value: string | null): Date | null {
  if (value === null) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatDateTime(value: string | null): string {
  const d = toDate(value);
  return d === null ? "—" : dateTimeFmt.format(d);
}

const timeFmt = new Intl.DateTimeFormat(LOCALE, {
  timeStyle: "short",
  timeZone: TIMEZONE,
});
const dayKeyFmt = new Intl.DateTimeFormat("en-CA", { timeZone: TIMEZONE });

/** "hh:mm" for a time today (Malaysia time), else the date and time. */
export function formatTimeOrDateTime(value: string | null): string {
  const d = toDate(value);
  if (d === null) return "—";
  return dayKeyFmt.format(d) === dayKeyFmt.format(new Date())
    ? timeFmt.format(d)
    : dateTimeFmt.format(d);
}

export function formatDate(value: string | null): string {
  const d = toDate(value);
  return d === null ? "—" : dateFmt.format(d);
}

const listFmt = new Intl.ListFormat("en", {
  style: "long",
  type: "conjunction",
});

export function formatList(items: string[]): string {
  return listFmt.format(items);
}

/** Money strings are held as integer cents, as the original does. */
export function toCents(value: string | null | undefined): number {
  const m = /^\s*(-?)(\d*)(?:\.(\d*))?\s*$/.exec(value ?? "");
  if (m === null || (m[2] === "" && (m[3] ?? "") === "")) return 0;
  const [, sign = "", whole = "", frac = ""] = m;
  const kept = frac.slice(0, 2).padEnd(2, "0");
  const next = Number(frac[2] ?? "0");
  const cents =
    Number(whole || "0") * 100 + Number(kept || "0") + (next >= 5 ? 1 : 0);
  return sign === "-" ? -cents : cents;
}

export function fromCents(cents: number): number {
  return cents / 100;
}
