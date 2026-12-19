import { describe, expect, it } from "vitest";
import {
  accountsPen,
  amortization,
  assetsPen,
  budgetedTotal,
  cts,
  debtTotalPen,
  emergencyFundMonths,
  goalProgress,
  gratificacion,
  groupTotal,
  monthlyInterestPen,
  netIncome,
  netWorthPen,
  paidTowardDebt,
  pensionDiscount,
  pensionRate,
  rule503020,
  spentByGroup,
  spentInMonth,
  toPen,
} from "./calc";
import { money, monthLabel, nextDayOfMonth, shiftMonth } from "./format";
import { emptyBudget, parseBudget, type Budget } from "./types";

function sample(): Budget {
  const b = emptyBudget();
  b.profile.name = "Prueba";
  b.income = { fixed: 4000, extras: 500, taxes: 300 };
  b.exchangeRate = 3.75;
  b.items.essentials = [
    { id: "e1", name: "Alquiler", monthly: 1200 },
    { id: "e2", name: "Comida", monthly: 800 },
  ];
  b.items.savings = [{ id: "s1", name: "Fondo", monthly: 500 }];
  b.items.luxuries = [{ id: "l1", name: "Salidas", monthly: 400 }];
  b.expenses = [
    { id: "x1", date: "2026-12-02", itemId: "e1", amount: 1200, note: "diciembre" },
    { id: "x2", date: "2026-12-10", itemId: "l1", amount: 250, note: "" },
    { id: "x3", date: "2026-12-11", itemId: "borrado", amount: 50, note: "" },
    { id: "x4", date: "2026-11-30", itemId: "e2", amount: 999, note: "noviembre" },
  ];
  b.accounts = [
    { id: "a1", name: "Sueldo", kind: "available", balance: 1000, currency: "PEN" },
    { id: "a2", name: "Ahorro", kind: "savings", balance: 1000, currency: "PEN" },
    { id: "a3", name: "Ahorro USD", kind: "savings", balance: 200, currency: "USD" },
  ];
  b.assets = [{ id: "as1", name: "Moto", value: 1000, currency: "USD" }];
  b.debts = [
    { id: "d1", name: "Tarjeta", kind: "card", balance: 1000, currency: "PEN", rate: 24, limit: 2000, dueDay: 15, cutDay: 28, paymentPlan: 100 },
    { id: "d2", name: "Préstamo USD", kind: "loan", balance: 100, currency: "USD", rate: 12, limit: 0, dueDay: 0, cutDay: 0, paymentPlan: 0 },
  ];
  b.payments = [{ id: "p1", debtId: "d1", date: "2026-12-01", amount: 200 }];
  return b;
}

describe("ingresos y presupuesto", () => {
  it("calcula el ingreso neto y nunca queda negativo", () => {
    const b = sample();
    expect(netIncome(b)).toBe(4200);
    b.income = { fixed: 100, extras: 0, taxes: 500 };
    expect(netIncome(b)).toBe(0);
  });

  it("suma rubros por grupo y en total", () => {
    const b = sample();
    expect(groupTotal(b, "essentials")).toBe(2000);
    expect(groupTotal(b, "savings")).toBe(500);
    expect(groupTotal(b, "luxuries")).toBe(400);
    expect(budgetedTotal(b)).toBe(2900);
  });
});

describe("gastos del mes", () => {
  it("solo cuenta el mes pedido", () => {
    const b = sample();
    expect(spentInMonth(b, "2026-12")).toBe(1500);
    expect(spentInMonth(b, "2026-11")).toBe(999);
    expect(spentInMonth(b, "2026-10")).toBe(0);
  });

  it("agrupa por tipo de rubro y manda lo desconocido a other", () => {
    const b = sample();
    expect(spentByGroup(b, "2026-12")).toEqual({ essentials: 1200, savings: 0, luxuries: 250, other: 50 });
  });
});

describe("moneda y patrimonio", () => {
  it("convierte dólares a soles con el tipo de cambio", () => {
    expect(toPen(100, "USD", 3.75)).toBe(375);
    expect(toPen(100, "PEN", 3.75)).toBe(100);
    expect(toPen(100, "USD", 0)).toBe(0);
  });

  it("suma deudas e intereses mensuales en soles", () => {
    const b = sample();
    expect(debtTotalPen(b)).toBe(1375);
    expect(monthlyInterestPen(b)).toBeCloseTo(23.75, 10);
  });

  it("separa disponible de ahorro y calcula patrimonio neto", () => {
    const b = sample();
    expect(accountsPen(b)).toEqual({ available: 1000, savings: 1750 });
    expect(assetsPen(b)).toBe(3750);
    expect(netWorthPen(b)).toBe(5125);
  });

  it("calcula el colchón de emergencia en meses de esenciales", () => {
    const b = sample();
    expect(emergencyFundMonths(b)).toBeCloseTo(0.875, 10);
    b.items.essentials = [];
    expect(emergencyFundMonths(b)).toBe(0);
  });
});

describe("regla 50/30/20 y metas", () => {
  it("reparte el ingreso entre necesidades, deseos y ahorro (incluido lo no asignado)", () => {
    const r = rule503020(sample());
    expect(r.income).toBe(4200);
    expect(r.needs.amount).toBe(2000);
    expect(r.wants.amount).toBe(400);
    expect(r.saved.amount).toBe(1800);
    expect(r.needs.pct).toBeCloseTo((2000 / 4200) * 100, 10);
    expect(r.saved.pct).toBeCloseTo((1800 / 4200) * 100, 10);
  });

  it("sin ingreso los porcentajes son 0 y el ahorro es lo presupuestado", () => {
    const b = sample();
    b.income = { fixed: 0, extras: 0, taxes: 0 };
    const r = rule503020(b);
    expect(r.needs.pct).toBe(0);
    expect(r.saved.pct).toBe(0);
    expect(r.saved.amount).toBe(500);
  });

  it("la meta se limita entre 0% y 100%", () => {
    expect(goalProgress(50, 200)).toBe(0.25);
    expect(goalProgress(300, 200)).toBe(1);
    expect(goalProgress(10, 0)).toBe(0);
  });

  it("suma abonos por deuda", () => {
    expect(paidTowardDebt(sample(), "d1")).toBe(200);
    expect(paidTowardDebt(sample(), "d2")).toBe(0);
  });
});

describe("parseBudget", () => {
  it("devuelve un presupuesto vacío para basura", () => {
    expect(parseBudget(null)).toEqual(emptyBudget());
    expect(parseBudget("texto")).toEqual(emptyBudget());
    expect(parseBudget([1, 2, 3])).toEqual(emptyBudget());
    expect(parseBudget({})).toEqual(emptyBudget());
  });

  it("sobrevive a un viaje de ida y vuelta por JSON", () => {
    const b = sample();
    expect(parseBudget(JSON.parse(JSON.stringify(b)))).toEqual(b);
  });

  it("sanea negativos, NaN, monedas raras y pagos huérfanos", () => {
    const dirty = {
      exchangeRate: -5,
      income: { fixed: -100, extras: "mucho", taxes: 50 },
      profile: { name: 123, incomeType: "otro" },
      items: {
        essentials: [{ id: "e1", name: "Bien", monthly: 100 }, "basura", { id: "e2", name: "Mal", monthly: -9 }],
        savings: "no es lista",
      },
      expenses: [{ id: "x", date: "2026-99-99", itemId: "e1", amount: 20, note: 5 }],
      debts: [{ id: "d1", name: "Tarjeta", kind: "raro", balance: 100, currency: "EUR", rate: -3, limit: 50, dueDay: 99 }],
      payments: [{ id: "p1", debtId: "d1", date: "2026-12-01", amount: 10 }, { id: "p2", debtId: "fantasma", date: "2026-12-01", amount: 5 }],
      accounts: [{ id: "a1", name: "Cuenta", kind: "raro", balance: 10, currency: "GBP" }],
      goals: [{ id: "g1", name: "Meta", target: 100, saved: 10, currency: "USD", deadline: "cuando pueda" }],
      assets: [{ id: "as1", name: "Bien", value: 50, currency: "USD" }],
    };
    const b = parseBudget(dirty);
    expect(b.exchangeRate).toBe(3.75);
    expect(b.income).toEqual({ fixed: 0, extras: 0, taxes: 50 });
    expect(b.profile).toEqual({ name: "", incomeType: "dependiente" });
    expect(b.items.essentials).toEqual([
      { id: "e1", name: "Bien", monthly: 100 },
      { id: "e2", name: "Mal", monthly: 0 },
    ]);
    expect(b.items.savings).toEqual([]);
    expect(b.expenses).toEqual([{ id: "x", date: "", itemId: "e1", amount: 20, note: "" }]);
    expect(b.debts).toEqual([{ id: "d1", name: "Tarjeta", kind: "loan", balance: 100, currency: "PEN", rate: 0, limit: 50, dueDay: 31, cutDay: 0, paymentPlan: 0 }]);
    expect(b.payments).toEqual([{ id: "p1", debtId: "d1", date: "2026-12-01", amount: 10 }]);
    expect(b.accounts).toEqual([{ id: "a1", name: "Cuenta", kind: "available", balance: 10, currency: "PEN" }]);
    expect(b.goals).toEqual([{ id: "g1", name: "Meta", target: 100, saved: 10, currency: "USD", deadline: "" }]);
    expect(b.peru).toEqual({ pension: "onp", afpCommission: 1.5, months: 6 });
    expect(b.rateMeta).toEqual({ source: "manual", date: "" });
  });

  it("sanea planilla y tipo de cambio, y conserva valores válidos", () => {
    const b = parseBudget({
      peru: { pension: "afp", afpCommission: 1.25, months: 9 },
      rateMeta: { source: "mercado", date: "2026-12-19" },
    });
    expect(b.peru).toEqual({ pension: "afp", afpCommission: 1.25, months: 6 });
    expect(b.rateMeta).toEqual({ source: "mercado", date: "2026-12-19" });
    const bad = parseBudget({ peru: { pension: "otro", afpCommission: 99, months: 0 }, rateMeta: { source: "x", date: "ayer" } });
    expect(bad.peru).toEqual({ pension: "onp", afpCommission: 1.5, months: 6 });
    expect(bad.rateMeta).toEqual({ source: "manual", date: "" });
  });
});

describe("planilla Perú", () => {
  it("calcula el descuento ONP (13%) y AFP (10% + prima + comisión)", () => {
    expect(pensionRate("onp", 1.5)).toBe(13);
    expect(pensionRate("none", 1.5)).toBe(0);
    expect(pensionRate("afp", 1.5)).toBeCloseTo(12.87, 10);
    expect(pensionDiscount(3000, "onp")).toBeCloseTo(390, 10);
    expect(pensionDiscount(3000, "afp", 1.5)).toBeCloseTo(386.1, 10);
    expect(pensionDiscount(-50, "onp")).toBe(0);
  });

  it("calcula gratificación con bono extraordinario y meses proporcionales", () => {
    expect(gratificacion(3000, 6)).toEqual({ base: 3000, bonus: 270, total: 3270 });
    expect(gratificacion(3000, 3)).toEqual({ base: 1500, bonus: 135, total: 1635 });
    expect(gratificacion(3000, 12).base).toBe(3000);
  });

  it("calcula CTS semestral y proporcional", () => {
    const full = cts(3000, 6);
    expect(full.computable).toBeCloseTo(3500, 10);
    expect(full.deposit).toBeCloseTo(1750, 10);
    const half = cts(3000, 3);
    expect(half.deposit).toBeCloseTo((3000 + 1500 / 6) / 4, 10);
    expect(cts(0, 6).deposit).toBe(0);
  });
});

describe("deudas: fechas y cronograma", () => {
  it("encuentra la próxima fecha del día de pago o corte", () => {
    expect(nextDayOfMonth(15, "2026-12-10")).toBe("2026-12-15");
    expect(nextDayOfMonth(15, "2026-12-19")).toBe("2027-01-15");
    expect(nextDayOfMonth(31, "2026-12-19")).toBe("2026-12-31");
    expect(nextDayOfMonth(31, "2026-12-31")).toBe("2026-12-31");
    expect(nextDayOfMonth(15, "2026-12-16")).toBe("2027-01-15");
    expect(nextDayOfMonth(31, "2027-02-10")).toBe("2027-02-28");
    expect(nextDayOfMonth(0, "2026-12-19")).toBe("");
  });

  it("simula el cronograma con cuota fija y suma intereses", () => {
    const plan = amortization(1000, 24, 100);
    expect(plan).not.toBeNull();
    expect(plan!.months).toBe(12);
    const last = plan!.rows[plan!.rows.length - 1];
    expect(last.balance).toBeLessThanOrEqual(0.005);
    expect(plan!.totalInterest).toBeCloseTo(plan!.rows.reduce((s, r) => s + r.interest, 0), 10);
    expect(plan!.totalPaid).toBeCloseTo(1000 + plan!.totalInterest, 10);
    expect(plan!.rows.reduce((s, r) => s + r.principal, 0)).toBeCloseTo(1000, 6);
  });

  it("rechaza cuotas que no cubren intereses y tasas cero terminan en una cuota por mes", () => {
    expect(amortization(1000, 24, 20)).toBeNull();
    expect(amortization(0, 24, 100)).toBeNull();
    expect(amortization(1000, 0, 300)!.months).toBe(4);
  });
});

describe("formato", () => {
  it("formatea soles con separadores peruanos", () => {
    const s = money(1234.5, "PEN");
    expect(s).toContain("S/");
    expect(s).toContain("1,234.50");
  });

  it("etiqueta y desplaza meses", () => {
    expect(monthLabel("2026-12")).toBe("diciembre de 2026");
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
  });
});
