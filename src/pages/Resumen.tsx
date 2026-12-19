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
import { AnimatedMoney, Bar, Card, Empty, Metric } from "../ui";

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

  const facts = [
    { label: "Ingreso neto", value: income, note: b.income.taxes > 0 ? `Después de ${money(b.income.taxes, "PEN", 0)} de impuestos` : "Al mes" },
    { label: `Gastado · ${monthLabel(month)}`, value: spent, note: income > 0 ? `${pct((spent / income) * 100)} del ingreso` : "Registra tus gastos" },
    {
      label: "Presupuestado",
      value: budgeted,
      note: overBudget ? `Excede el ingreso en ${money(budgeted - income, "PEN", 0)}` : "Suma de tus rubros",
      accent: overBudget,
    },
    {
      label: "Deuda total",
      value: debt,
      note: debt > 0 ? `${money(interest, "PEN", 0)} de intereses al mes` : "Sin deudas registradas",
    },
  ];

  const tickerFacts = [
    `Patrimonio ${money(net, "PEN", 0)}`,
    `Ingreso neto ${money(income, "PEN", 0)}`,
    `Gastado ${money(spent, "PEN", 0)}`,
    `Presupuesto ${money(budgeted, "PEN", 0)}`,
    `Deuda ${money(debt, "PEN", 0)}`,
    `Colchón ${months > 0 ? `${months.toFixed(1)} meses` : "por construir"}`,
    `US$ 1 = ${money(b.exchangeRate, "PEN", 2)}`,
  ];

  return (
    <>
      <section className="cover relative mb-8 overflow-hidden rounded-sm bg-ink px-6 py-7 text-paper sm:px-9 sm:py-10 md:px-12 md:py-12">
        <div className="relative z-10">
          <div className="cv-meta flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-paper/15 pb-4">
            <p className="kicker text-paper/70">Resumen · {monthLabel(month)}</p>
            <p className="kicker text-accent-soft">Edición personal · Perú</p>
          </div>

          <div className="grid gap-8 pt-8 md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:pt-10">
            <div className="min-w-0">
              <h1 className="cv-title font-display text-[2.7rem] leading-[0.98] tracking-[-0.03em] sm:text-6xl lg:text-[4.4rem]">
                {name ? (
                  <>
                    Hola, <span className="text-accent-soft italic">{name}.</span>
                  </>
                ) : (
                  <>
                    Tu dinero,
                    <br />
                    <span className="text-accent-soft italic">en claro.</span>
                  </>
                )}
              </h1>
              <p className="cv-lead mt-5 max-w-lg text-[15px] leading-relaxed text-paper/75">
                Una lectura rápida de tu mes: lo que entra, lo que sale y lo que estás construyendo.
              </p>

              <div className="cv-net mt-9">
                <p className="kicker text-paper/65">Patrimonio neto</p>
                <p className="mt-2 font-display text-5xl leading-none tracking-[-0.03em] sm:text-6xl">
                  <AnimatedMoney value={net} currency="PEN" duration={1500} />
                </p>
                <p className="mt-3 text-sm text-paper/70">
                  Cuentas {money(acc.available + acc.savings, "PEN", 0)} + bienes {money(assets, "PEN", 0)} − deudas{" "}
                  {money(debt, "PEN", 0)}
                </p>
              </div>
            </div>

            <div className="cv-seal hidden place-items-center lg:grid" aria-hidden="true">
              <div className="seal h-44 w-44 text-paper/70">
                <svg viewBox="0 0 200 200">
                  <defs>
                    <path id="sello-resumen" d="M100,100 m-78,0 a78,78 0 1,1 156,0 a78,78 0 1,1 -156,0" />
                  </defs>
                  <text fill="currentColor" fontSize="13" letterSpacing="2.4" fontFamily="Inter, system-ui, sans-serif">
                    <textPath href="#sello-resumen">· FINANZAS PERSONALES · PERÚ · SOLES Y DÓLARES </textPath>
                  </text>
                </svg>
                <span className="absolute inset-3 rounded-full border border-paper/15" />
                <span className="relative font-display text-5xl italic">S/</span>
              </div>
            </div>
          </div>

          <div className="cv-lines mt-10 grid grid-cols-2 gap-px border border-paper/10 bg-paper/10 sm:grid-cols-4">
            {facts.map((f) => (
              <div key={f.label} className="bg-ink px-4 py-4 sm:px-5">
                <p className="text-[10px] font-semibold tracking-[0.16em] text-paper/60 uppercase">{f.label}</p>
                <p className={`mt-2 font-display text-[1.7rem] leading-none tracking-[-0.02em] sm:text-3xl ${f.accent ? "text-accent-soft" : ""}`}>
                  <AnimatedMoney value={f.value} currency="PEN" duration={1300} />
                </p>
                <p className="mt-2 text-xs leading-snug text-paper/65">{f.note}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="ticker mb-8 flex overflow-hidden rounded-sm border border-line bg-surface" aria-hidden="true">
        <span className="kicker hidden shrink-0 items-center border-r border-line bg-ink px-4 text-paper sm:flex">En cifras</span>
        <div className="ticker-window relative flex-1 overflow-hidden py-3">
          <div className="ticker-track">
            {[0, 1].map((half) => (
              <div key={half} className="flex shrink-0 items-center">
                {tickerFacts.map((fact) => (
                  <span key={fact} className="ticker-item text-[13px] text-muted">
                    {fact}
                    <span className="ml-10 text-[9px] text-accent">◆</span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mb-6 grid gap-4 lg:grid-cols-2">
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
