import { describe, expect, it } from "vitest";
import { parseMarketRate } from "./rate";

describe("parseMarketRate", () => {
  it("extrae el PEN y la fecha de open.er-api", () => {
    const r = parseMarketRate({
      result: "success",
      rates: { PEN: 3.47376 },
      time_last_update_utc: "Sat, 19 Dec 2026 00:02:31 +0000",
    });
    expect(r).not.toBeNull();
    expect(r!.rate).toBe(3.474);
    expect(r!.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("rechaza respuestas inválidas o valores fuera de rango", () => {
    expect(parseMarketRate(null)).toBeNull();
    expect(parseMarketRate({})).toBeNull();
    expect(parseMarketRate({ rates: { PEN: "3.5" } })).toBeNull();
    expect(parseMarketRate({ rates: { PEN: 0.01 } })).toBeNull();
    expect(parseMarketRate({ rates: { PEN: -3 } })).toBeNull();
  });
});
