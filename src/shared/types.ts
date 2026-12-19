export type Currency = "PEN" | "USD";
export type ItemGroup = "essentials" | "savings" | "luxuries";
export type IncomeType = "dependiente" | "independiente" | "mixto";
export type DebtKind = "loan" | "card";
export type AccountKind = "available" | "savings";
export type PensionSystem = "none" | "onp" | "afp";
export type RateSource = "manual" | "mercado" | "bcrp";

export const PENSION_SYSTEMS: { key: PensionSystem; label: string }[] = [
  { key: "none", label: "Sin descuento" },
  { key: "onp", label: "ONP (13%)" },
  { key: "afp", label: "AFP" },
];

export const ITEM_GROUPS: { key: ItemGroup; label: string; hint: string }[] = [
  { key: "essentials", label: "Esenciales", hint: "Vivienda, comida, transporte, servicios." },
  { key: "savings", label: "Ahorro", hint: "Lo que apartas antes de gastar." },
  { key: "luxuries", label: "Lujos", hint: "Salidas, gustos, suscripciones." },
];

export const INCOME_TYPES: { key: IncomeType; label: string }[] = [
  { key: "dependiente", label: "Dependiente (planilla)" },
  { key: "independiente", label: "Independiente" },
  { key: "mixto", label: "Mixto" },
];

export interface BudgetItem {
  id: string;
  name: string;
  /** Monto mensual en soles. */
  monthly: number;
}

export interface Expense {
  id: string;
  /** Fecha local AAAA-MM-DD. */
  date: string;
  /** id del rubro; vacío si no tiene. */
  itemId: string;
  /** Monto en soles. */
  amount: number;
  note: string;
}

export interface Debt {
  id: string;
  name: string;
  kind: DebtKind;
  balance: number;
  currency: Currency;
  /** Tasa efectiva anual, en porcentaje (ej. 24.9). */
  rate: number;
  /** Límite de la tarjeta, en su moneda. 0 si no aplica. */
  limit: number;
  /** Día de pago (1-31). 0 si no se definió. */
  dueDay: number;
  /** Día de corte de la tarjeta (1-31). 0 si no se definió o no es tarjeta. */
  cutDay: number;
  /** Pago mensual planeado para simular el cronograma, en su moneda. 0 = sin plan. */
  paymentPlan: number;
}

export interface DebtPayment {
  id: string;
  debtId: string;
  date: string;
  /** Monto abonado en la moneda de la deuda. */
  amount: number;
}

export interface Account {
  id: string;
  name: string;
  kind: AccountKind;
  balance: number;
  currency: Currency;
}

export interface Goal {
  id: string;
  name: string;
  target: number;
  saved: number;
  currency: Currency;
  /** Fecha límite AAAA-MM-DD, o "" si no tiene. */
  deadline: string;
}

export interface Asset {
  id: string;
  name: string;
  value: number;
  currency: Currency;
}

export interface Budget {
  version: 1;
  profile: { name: string; incomeType: IncomeType };
  /** Soles por dólar. */
  exchangeRate: number;
  /** Montos mensuales en soles. */
  income: { fixed: number; extras: number; taxes: number };
  items: Record<ItemGroup, BudgetItem[]>;
  expenses: Expense[];
  debts: Debt[];
  payments: DebtPayment[];
  accounts: Account[];
  goals: Goal[];
  assets: Asset[];
  /** Planilla peruana: aportes y beneficios de ley (cálculo referencial). */
  peru: {
    pension: PensionSystem;
    /** Comisión de la AFP en % mensual (además del 10% de aporte y 1.37% de prima). */
    afpCommission: number;
    /** Meses trabajados en el semestre (1-6) para gratificación y CTS. */
    months: number;
  };
  /** Origen y fecha del tipo de cambio vigente. */
  rateMeta: { source: RateSource; date: string };
}

export const uid = (): string => {
  const c = globalThis.crypto;
  return c && "randomUUID" in c ? c.randomUUID().slice(0, 12) : Math.random().toString(36).slice(2, 14);
};

export function emptyBudget(): Budget {
  return {
    version: 1,
    profile: { name: "", incomeType: "dependiente" },
    exchangeRate: 3.75,
    income: { fixed: 0, extras: 0, taxes: 0 },
    items: { essentials: [], savings: [], luxuries: [] },
    expenses: [],
    debts: [],
    payments: [],
    accounts: [],
    goals: [],
    assets: [],
    peru: { pension: "onp", afpCommission: 1.5, months: 6 },
    rateMeta: { source: "manual", date: "" },
  };
}

/* ---------- Validación para importar / cargar respaldos ---------- */

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const num = (v: unknown): number => (typeof v === "number" && Number.isFinite(v) && v > 0 ? v : 0);
const str = (v: unknown, max = 120): string => (typeof v === "string" ? v.slice(0, max) : "");
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const currency = (v: unknown): Currency => (v === "USD" ? "USD" : "PEN");
const id = (v: unknown): string => str(v, 40) || uid();
const isoDate = (v: unknown): string => {
  const s = str(v, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) ? s : "";
};
const objects = (v: unknown): Record<string, unknown>[] => list(v).filter(isObj);

/** Convierte cualquier JSON en un presupuesto válido; lo inválido se descarta. */
export function parseBudget(raw: unknown): Budget {
  const b = emptyBudget();
  if (!isObj(raw)) return b;

  const profile = isObj(raw.profile) ? raw.profile : {};
  b.profile.name = str(profile.name, 60);
  b.profile.incomeType = INCOME_TYPES.some((t) => t.key === profile.incomeType)
    ? (profile.incomeType as IncomeType)
    : "dependiente";

  b.exchangeRate = num(raw.exchangeRate) || b.exchangeRate;

  const income = isObj(raw.income) ? raw.income : {};
  b.income = { fixed: num(income.fixed), extras: num(income.extras), taxes: num(income.taxes) };

  const items = isObj(raw.items) ? raw.items : {};
  for (const g of ITEM_GROUPS) {
    b.items[g.key] = objects(items[g.key]).map((o) => ({
      id: id(o.id),
      name: str(o.name, 60),
      monthly: num(o.monthly),
    }));
  }

  b.expenses = objects(raw.expenses).map((o) => ({
    id: id(o.id),
    date: isoDate(o.date),
    itemId: str(o.itemId, 40),
    amount: num(o.amount),
    note: str(o.note, 120),
  }));

  b.debts = objects(raw.debts).map((o) => ({
    id: id(o.id),
    name: str(o.name, 60),
    kind: o.kind === "card" ? "card" : "loan",
    balance: num(o.balance),
    currency: currency(o.currency),
    rate: num(o.rate),
    limit: num(o.limit),
    dueDay: Math.min(31, Math.floor(num(o.dueDay))),
    cutDay: Math.min(31, Math.floor(num(o.cutDay))),
    paymentPlan: num(o.paymentPlan),
  }));

  b.payments = objects(raw.payments).map((o) => ({
    id: id(o.id),
    debtId: str(o.debtId, 40),
    date: isoDate(o.date),
    amount: num(o.amount),
  }));

  b.accounts = objects(raw.accounts).map((o) => ({
    id: id(o.id),
    name: str(o.name, 60),
    kind: o.kind === "savings" ? "savings" : "available",
    balance: num(o.balance),
    currency: currency(o.currency),
  }));

  b.goals = objects(raw.goals).map((o) => ({
    id: id(o.id),
    name: str(o.name, 60),
    target: num(o.target),
    saved: num(o.saved),
    currency: currency(o.currency),
    deadline: isoDate(o.deadline),
  }));

  b.assets = objects(raw.assets).map((o) => ({
    id: id(o.id),
    name: str(o.name, 60),
    value: num(o.value),
    currency: currency(o.currency),
  }));

  const peru = isObj(raw.peru) ? raw.peru : {};
  b.peru = {
    pension: PENSION_SYSTEMS.some((p) => p.key === peru.pension) ? (peru.pension as PensionSystem) : "onp",
    afpCommission:
      typeof peru.afpCommission === "number" && Number.isFinite(peru.afpCommission) && peru.afpCommission >= 0 && peru.afpCommission <= 20
        ? peru.afpCommission
        : 1.5,
    months: Math.min(6, Math.max(1, Math.floor(num(peru.months)) || 6)),
  };

  const meta = isObj(raw.rateMeta) ? raw.rateMeta : {};
  b.rateMeta = {
    source: meta.source === "mercado" || meta.source === "bcrp" ? meta.source : "manual",
    date: isoDate(meta.date),
  };

  // Pagos huérfanos (de deudas que ya no existen) fuera.
  const debtIds = new Set(b.debts.map((d) => d.id));
  b.payments = b.payments.filter((p) => debtIds.has(p.debtId));

  return b;
}
