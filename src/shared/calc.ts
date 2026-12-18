import { ITEM_GROUPS, type Budget, type Currency, type Expense, type ItemGroup } from "./types";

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
