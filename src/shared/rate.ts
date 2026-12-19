/**
 * Tipo de cambio referencial diario (mercado) con CORS abierto.
 * El endpoint público del BCRP no envía cabeceras CORS, así que un sitio estático
 * no puede leerlo directamente; se conectará vía Worker en la fase nube.
 */
export const RATE_PROVIDER = "https://open.er-api.com/v6/latest/USD";

/** Extrae S/ por US$ de la respuesta de open.er-api.com; null si no sirve. */
export function parseMarketRate(json: unknown): { rate: number; date: string } | null {
  if (typeof json !== "object" || json === null) return null;
  const data = json as { result?: unknown; rates?: Record<string, unknown>; time_last_update_utc?: unknown };
  const rate = data.rates?.PEN;
  if (typeof rate !== "number" || !Number.isFinite(rate) || rate < 0.5 || rate > 20) return null;
  const ms = typeof data.time_last_update_utc === "string" ? Date.parse(data.time_last_update_utc) : NaN;
  const d = Number.isNaN(ms) ? new Date() : new Date(ms);
  const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return { rate: Math.round(rate * 1000) / 1000, date };
}

export async function fetchMarketRate(): Promise<{ rate: number; date: string }> {
  const res = await fetch(RATE_PROVIDER, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error("rate-http");
  const parsed = parseMarketRate(await res.json());
  if (!parsed) throw new Error("rate-parse");
  return parsed;
}
