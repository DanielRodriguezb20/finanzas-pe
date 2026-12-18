import type { Currency } from "./types";

export function money(amount: number, currency: Currency = "PEN", decimals = 2): string {
  return new Intl.NumberFormat("es-PE", {
    style: "currency",
    currency,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(amount);
}

export function pct(n: number): string {
  return `${Math.round(n)}%`;
}

/** Fecha local de hoy como AAAA-MM-DD (no UTC). */
export function todayIso(): string {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

export function currentMonth(): string {
  return todayIso().slice(0, 7);
}

/** "2026-12" -> "diciembre de 2026" */
export function monthLabel(key: string): string {
  const [y, m] = key.split("-").map(Number);
  if (!y || !m) return key;
  return new Intl.DateTimeFormat("es-PE", { month: "long", year: "numeric" }).format(new Date(y, m - 1, 1));
}

export function shiftMonth(key: string, delta: number): string {
  const [y, m] = key.split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/** "2026-12-18" -> "18 dic" */
export function shortDate(iso: string): string {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("es-PE", { day: "2-digit", month: "short" }).format(new Date(`${iso}T00:00:00`));
}

/** "2026-12-18" -> "18 dic 2026" */
export function longDate(iso: string): string {
  if (!iso) return "";
  return new Intl.DateTimeFormat("es-PE", { day: "2-digit", month: "short", year: "numeric" }).format(
    new Date(`${iso}T00:00:00`),
  );
}
