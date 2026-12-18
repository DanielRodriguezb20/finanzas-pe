import { useBudget } from "../store";
import {
  accountsPen,
  assetsPen,
  budgetedTotal,
  debtTotalPen,
  emergencyFundMonths,
  groupTotal,
  monthlyInterestPen,
  netIncome,
  netWorthPen,
  rule503020,
  spentByGroup,
  spentInMonth,
} from "../shared/calc";
import { currentMonth, money, monthLabel, pct } from "../shared/format";
import { ITEM_GROUPS } from "../shared/types";
import { Bar, Card, Empty, Metric, PageHead, Stat } from "../ui";

function RuleRow({ label, amount, share, target, tone }: { label: string; amount: number; share: number; target: number; tone: string }) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <span className="text-sm">
          {label} <span className="text-muted">· meta {target}%</span>
        </span>
        <span className="num text-sm">
          {money(amount, "PEN", 0)} <span className="text-muted">({pct(share)})</span>
        </span>
      </div>
      <Bar value={share} className={tone} />
    </div>
  );
}

export function Resumen() {
  const { budget: b } = useBudget();
  const month = currentMonth();
  const income = netIncome(b);
  const spent = spentInMonth(b, month);
  const budgeted = budgetedTotal(b);
  const debt = debtTotalPen(b);
  const net = netWorthPen(b);
  const acc = accountsPen(b);
  const assets = assetsPen(b);
  const months = emergencyFundMonths(b);
  const interest = monthlyInterestPen(b);
  const rule = rule503020(b);
  const byGroup = spentByGroup(b, month);
  const name = b.profile.name.trim();

  const spentRows = [
    ...ITEM_GROUPS.map((g) => ({ key: g.key, label: g.label, value: byGroup[g.key], budget: groupTotal(b, g.key) })),
    { key: "other", label: "Sin rubro", value: byGroup.other, budget: 0 },
  ].filter((r) => r.value > 0);
  const maxSpent = Math.max(1, ...spentRows.map((r) => r.value));

  const overBudget = budgeted > income && income > 0;

  return (
    <>
      <PageHead
        kicker={`Resumen · ${monthLabel(month)}`}
        title={name ? `Hola, ${name}.` : "Tu dinero, en claro."}
        lead="Una lectura rápida de tu mes: lo que entra, lo que sale y lo que estás construyendo."
      />

      <section className="mb-10">
        <p className="kicker">Patrimonio neto</p>
        <p className="num mt-2 font-display text-5xl leading-none tracking-[-0.03em] md:text-6xl">{money(net, "PEN", 0)}</p>
        <p className="mt-3 text-sm text-muted">
          Cuentas {money(acc.available + acc.savings, "PEN", 0)} + bienes {money(assets, "PEN", 0)} − deudas {money(debt, "PEN", 0)}
        </p>
      </section>

      <div className="mb-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          label="Ingreso neto"
          value={money(income, "PEN", 0)}
          note={b.income.taxes > 0 ? `Después de ${money(b.income.taxes, "PEN", 0)} de impuestos` : "Al mes"}
        />
        <Stat
          label={`Gastado · ${monthLabel(month)}`}
          value={money(spent, "PEN", 0)}
          note={income > 0 ? `${pct((spent / income) * 100)} del ingreso` : "Registra tus gastos"}
        />
        <Stat
          label="Presupuestado"
          value={money(budgeted, "PEN", 0)}
          note={overBudget ? `Excede el ingreso en ${money(budgeted - income, "PEN", 0)}` : "Suma de tus rubros"}
          accent={overBudget}
        />
        <Stat
          label="Deuda total"
          value={money(debt, "PEN", 0)}
          note={debt > 0 ? `${money(interest, "PEN", 0)} de intereses al mes` : "Sin deudas registradas"}
        />
      </div>

      <div className="mb-10 grid gap-4 lg:grid-cols-2">
        <Card kicker="Guía" title="Regla 50 / 30 / 20">
          {rule.income > 0 ? (
            <div className="space-y-5">
              <RuleRow label="Necesidades" amount={rule.needs.amount} share={rule.needs.pct} target={rule.needs.target} tone="bg-ink" />
              <RuleRow label="Deseos" amount={rule.wants.amount} share={rule.wants.pct} target={rule.wants.target} tone="bg-accent" />
              <RuleRow label="Ahorro" amount={rule.saved.amount} share={rule.saved.pct} target={rule.saved.target} tone="bg-positive" />
              <p className="text-xs leading-relaxed text-muted">
                Porcentaje de tu ingreso neto. El ahorro incluye lo presupuestado para ahorrar y lo que sobra del presupuesto.
              </p>
            </div>
          ) : (
            <Empty>
              Registra tu ingreso en <a className="link" href="#presupuesto">Presupuesto</a> para ver tu regla 50/30/20.
            </Empty>
          )}
        </Card>

        <Card kicker="Hoy" title="Dinero y colchón">
          <div className="grid grid-cols-2 gap-x-4 gap-y-5">
            <Metric label="Disponible" value={money(acc.available, "PEN", 0)} />
            <Metric label="Ahorrado" value={money(acc.savings, "PEN", 0)} />
            <Metric label="Colchón" value={months > 0 ? `${months.toFixed(1)} meses` : "—"} hint="Ahorro ÷ gastos esenciales" />
            <Metric label="Bienes" value={money(assets, "PEN", 0)} />
          </div>
          <p className="mt-5 text-xs leading-relaxed text-muted">
            Cuentas y bienes se editan en <a className="link" href="#ahorros">Ahorros</a>; las deudas en{" "}
            <a className="link" href="#deudas">Deudas</a>.
          </p>
        </Card>
      </div>

      <Card
        kicker={`Gastos · ${monthLabel(month)}`}
        title="A dónde se fue el dinero"
        action={<a className="link text-sm" href="#gastos">Ver gastos</a>}
      >
        {spentRows.length === 0 ? (
          <Empty>
            Aún no hay gastos este mes. <a className="link" href="#gastos">Registra el primero</a>.
          </Empty>
        ) : (
          <div className="space-y-4">
            {spentRows.map((r) => (
              <div key={r.key}>
                <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
                  <span>{r.label}</span>
                  <span className="num text-muted">
                    {money(r.value, "PEN", 2)}
                    {r.budget > 0 ? ` / ${money(r.budget, "PEN", 0)}` : ""}
                  </span>
                </div>
                <Bar value={(r.value / maxSpent) * 100} className={r.budget > 0 && r.value > r.budget ? "bg-accent" : "bg-ink"} />
              </div>
            ))}
          </div>
        )}
      </Card>
    </>
  );
}
