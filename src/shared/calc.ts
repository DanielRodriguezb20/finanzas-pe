import { ITEM_GROUPS, type Budget, type Currency, type Expense, type ItemGroup, type PensionSystem } from "./types";

/** Convierte a soles usando el tipo de cambio (S/ por US$). */
export function toPen(amount: number, currency: Currency, rate: number): number {
  return currency === "USD" ? amount * (rate > 0 ? rate : 0) : amount;
}

export function sum(xs: number[]): number {
  return xs.reduce((a, b) => a + b, 0);
}

export function netIncome(b: Budget): number {
  return Math.max(0, b.income.fixed + b.income.extras - b.income.taxes);
}

export function groupTotal(b: Budget, group: ItemGroup): number {
  return sum(b.items[group].map((i) => i.monthly));
}

/** Suma de todos los rubros mensuales (en soles). */
export function budgetedTotal(b: Budget): number {
  return sum(ITEM_GROUPS.map((g) => groupTotal(b, g.key)));
}

export function expensesInMonth(b: Budget, month: string): Expense[] {
  return b.expenses.filter((e) => e.date.slice(0, 7) === month);
}

export function spentInMonth(b: Budget, month: string): number {
  return sum(expensesInMonth(b, month).map((e) => e.amount));
}

/** Gasto del mes agrupado por tipo de rubro; lo que apunta a un rubro borrado cae en "other". */
export function spentByGroup(b: Budget, month: string): Record<ItemGroup | "other", number> {
  const groupOf = new Map<string, ItemGroup>();
  for (const g of ITEM_GROUPS) for (const i of b.items[g.key]) groupOf.set(i.id, g.key);
  const out: Record<ItemGroup | "other", number> = { essentials: 0, savings: 0, luxuries: 0, other: 0 };
  for (const e of expensesInMonth(b, month)) out[groupOf.get(e.itemId) ?? "other"] += e.amount;
  return out;
}

export function debtTotalPen(b: Budget): number {
  return sum(b.debts.map((d) => toPen(d.balance, d.currency, b.exchangeRate)));
}

/** Interés estimado del próximo mes (saldo × tasa anual ÷ 12). */
export function monthlyInterestPen(b: Budget): number {
  return sum(b.debts.map((d) => toPen((d.balance * d.rate) / 100 / 12, d.currency, b.exchangeRate)));
}

export function accountsPen(b: Budget): { available: number; savings: number } {
  const out = { available: 0, savings: 0 };
  for (const a of b.accounts) out[a.kind] += toPen(a.balance, a.currency, b.exchangeRate);
  return out;
}

export function assetsPen(b: Budget): number {
  return sum(b.assets.map((a) => toPen(a.value, a.currency, b.exchangeRate)));
}

export function netWorthPen(b: Budget): number {
  const acc = accountsPen(b);
  return acc.available + acc.savings + assetsPen(b) - debtTotalPen(b);
}

/** Meses de gastos esenciales cubiertos por el dinero ahorrado. */
export function emergencyFundMonths(b: Budget): number {
  const essentials = groupTotal(b, "essentials");
  if (essentials <= 0) return 0;
  return accountsPen(b).savings / essentials;
}

export function rule503020(b: Budget) {
  const income = netIncome(b);
  const needs = groupTotal(b, "essentials");
  const wants = groupTotal(b, "luxuries");
  const saved = groupTotal(b, "savings") + Math.max(0, income - budgetedTotal(b));
  const share = (v: number) => (income > 0 ? (v / income) * 100 : 0);
  return {
    income,
    needs: { amount: needs, pct: share(needs), target: 50 },
    wants: { amount: wants, pct: share(wants), target: 30 },
    saved: { amount: saved, pct: share(saved), target: 20 },
  };
}

export function goalProgress(saved: number, target: number): number {
  if (target <= 0) return 0;
  return Math.min(1, Math.max(0, saved / target));
}

export function paidTowardDebt(b: Budget, debtId: string): number {
  return sum(b.payments.filter((p) => p.debtId === debtId).map((p) => p.amount));
}

/* ---------- Planilla Perú (cálculo referencial) ---------- */

/** Descuento mensual por sistema pensionario, en % del sueldo bruto. */
export function pensionRate(system: PensionSystem, afpCommission: number): number {
  if (system === "onp") return 13;
  if (system === "afp") return 10 + 1.37 + Math.max(0, afpCommission);
  return 0;
}

export function pensionDiscount(sueldo: number, system: PensionSystem, afpCommission = 1.5): number {
  return (Math.max(0, sueldo) * pensionRate(system, afpCommission)) / 100;
}

/** Gratificación de julio o diciembre: sueldo × meses/6 + bonificación extraordinaria (9% por defecto). */
export function gratificacion(sueldo: number, months = 6, bonusRate = 0.09): { base: number; bonus: number; total: number } {
  const s = Math.max(0, sueldo);
  const m = Math.min(6, Math.max(0, months));
  const base = (s * m) / 6;
  const bonus = base * bonusRate;
  return { base, bonus, total: base + bonus };
}

/** CTS de mayo o noviembre: (sueldo + 1/6 de gratificación) ÷ 12 × meses. */
export function cts(sueldo: number, months = 6): { computable: number; deposit: number } {
  const s = Math.max(0, sueldo);
  const m = Math.min(6, Math.max(0, months));
  const grat = (s * m) / 6;
  const computable = s + grat / 6;
  return { computable, deposit: (computable * m) / 12 };
}

/* ---------- Cronograma de deudas ---------- */

export interface AmortRow {
  n: number;
  interest: number;
  principal: number;
  balance: number;
}

export interface AmortPlan {
  months: number;
  totalInterest: number;
  totalPaid: number;
  rows: AmortRow[];
}

/**
 * Simula el pago de una deuda con cuota fija. Interés mensual = saldo × tasa anual ÷ 12
 * (misma convención que monthlyInterestPen). Devuelve null si la cuota no cubre los
 * intereses o si tardaría más de 360 meses.
 */
export function amortization(balance: number, annualRatePct: number, payment: number): AmortPlan | null {
  if (!(balance > 0) || !(payment > 0)) return null;
  const r = Math.max(0, annualRatePct) / 100 / 12;
  if (payment <= balance * r) return null;
  const rows: AmortRow[] = [];
  let bal = balance;
  let totalInterest = 0;
  while (bal > 0.005 && rows.length < 360) {
    const interest = bal * r;
    const principal = Math.min(bal, payment - interest);
    bal = Math.max(0, bal - principal);
    totalInterest += interest;
    rows.push({ n: rows.length + 1, interest, principal, balance: bal });
  }
  if (bal > 0.005) return null;
  return { months: rows.length, totalInterest, totalPaid: balance + totalInterest, rows };
}
