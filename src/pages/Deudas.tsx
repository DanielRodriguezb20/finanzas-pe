import { useState, type FormEvent } from "react";
import { useBudget } from "../store";
import { amortization, debtTotalPen, monthlyInterestPen, paidTowardDebt, toPen } from "../shared/calc";
import { money, nextDayOfMonth, shortDate, todayIso } from "../shared/format";
import { uid, type Currency, type Debt, type DebtKind } from "../shared/types";
import { Bar, Card, Empty, Metric, NumInput, PageHead, RemoveButton, Stat, Tag } from "../ui";

export function Deudas() {
  const { budget: b, update } = useBudget();
  const total = debtTotalPen(b);
  const interest = monthlyInterestPen(b);
  const active = b.debts.filter((d) => d.balance > 0).length;

  return (
    <>
      <PageHead
        kicker="Capítulo 04"
        title="Deudas y tarjetas"
        num="04"
        lead="Lo que debes en soles y dólares, cuánto te cuesta al mes y cuánto llevas abonado."
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Stat
          label="Deuda total"
          value={total}
          note={`${b.debts.length} registrada${b.debts.length === 1 ? "" : "s"} · ${active} con saldo`}
        />
        <Stat
          label="Intereses estimados / mes"
          value={interest}
          note="Saldo × tasa anual ÷ 12"
          accent={interest > 0}
        />
        <Stat label="Tipo de cambio" value={`S/ ${b.exchangeRate.toFixed(2)}`} note="Por US$ · se edita en Perfil" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
        <DebtForm />

        <div className="space-y-4">
          {b.debts.length === 0 ? (
            <Card>
              <Empty>Aún no registras deudas ni tarjetas. Agrega la primera a la izquierda.</Empty>
            </Card>
          ) : (
            b.debts.map((d) => (
              <DebtCard
                key={d.id}
                debt={d}
                paid={paidTowardDebt(b, d.id)}
                rate={b.exchangeRate}
                onPatch={(patch) =>
                  update((prev) => ({
                    ...prev,
                    debts: prev.debts.map((x) => (x.id === d.id ? { ...x, ...patch } : x)),
                  }))
                }
                onPay={(amount) =>
                  update((prev) => ({
                    ...prev,
                    debts: prev.debts.map((x) => (x.id === d.id ? { ...x, balance: Math.max(0, x.balance - amount) } : x)),
                    payments: [...prev.payments, { id: uid(), debtId: d.id, date: todayIso(), amount }],
                  }))
                }
                onDelete={() =>
                  update((prev) => ({
                    ...prev,
                    debts: prev.debts.filter((x) => x.id !== d.id),
                    payments: prev.payments.filter((p) => p.debtId !== d.id),
                  }))
                }
              />
            ))
          )}
        </div>
      </div>
    </>
  );
}

function DebtForm() {
  const { update } = useBudget();
  const [name, setName] = useState("");
  const [kind, setKind] = useState<DebtKind>("loan");
  const [currency, setCurrency] = useState<Currency>("PEN");
  const [balance, setBalance] = useState(0);
  const [rate, setRate] = useState(0);
  const [limit, setLimit] = useState(0);
  const [dueDay, setDueDay] = useState(0);
  const [cutDay, setCutDay] = useState(0);
  const [seq, setSeq] = useState(0);

  const add = (e: FormEvent) => {
    e.preventDefault();
    const clean = name.trim();
    if (!clean || balance <= 0) return;
    const debt: Debt = {
      id: uid(),
      name: clean.slice(0, 60),
      kind,
      currency,
      balance,
      rate,
      limit: kind === "card" ? limit : 0,
      dueDay: Math.min(31, Math.floor(dueDay)),
      cutDay: kind === "card" ? Math.min(31, Math.floor(cutDay)) : 0,
      paymentPlan: 0,
    };
    update((prev) => ({ ...prev, debts: [...prev.debts, debt] }));
    setName("");
    setBalance(0);
    setRate(0);
    setLimit(0);
    setDueDay(0);
    setCutDay(0);
    setSeq((s) => s + 1);
  };

  const unit = currency === "USD" ? "US$" : "S/";

  return (
    <Card kicker="Nueva deuda" title="Agregar" className="self-start">
      <form onSubmit={add} className="space-y-4">
        <label>
          <span className="label">Nombre</span>
          <input
            className="input"
            value={name}
            maxLength={60}
            placeholder="Ej. Tarjeta BCP, préstamo"
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label>
            <span className="label">Tipo</span>
            <select className="input" value={kind} onChange={(e) => setKind(e.target.value as DebtKind)}>
              <option value="loan">Préstamo</option>
              <option value="card">Tarjeta de crédito</option>
            </select>
          </label>
          <label>
            <span className="label">Moneda</span>
            <select className="input" value={currency} onChange={(e) => setCurrency(e.target.value as Currency)}>
              <option value="PEN">Soles (S/)</option>
              <option value="USD">Dólares (US$)</option>
            </select>
          </label>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label>
            <span className="label">Saldo actual ({unit})</span>
            <NumInput key={`bal-${seq}`} value={balance} onChange={setBalance} placeholder="0.00" />
          </label>
          <label>
            <span className="label">Tasa anual (%)</span>
            <NumInput key={`rate-${seq}`} value={rate} onChange={setRate} placeholder="0" />
          </label>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {kind === "card" && (
            <label>
              <span className="label">Límite ({unit})</span>
              <NumInput key={`lim-${seq}`} value={limit} onChange={setLimit} placeholder="0.00" />
            </label>
          )}
          <label>
            <span className="label">Día de pago (1–31)</span>
            <NumInput key={`day-${seq}`} value={dueDay} onChange={(v) => setDueDay(Math.min(31, Math.floor(v)))} placeholder="—" />
          </label>
          {kind === "card" && (
            <label>
              <span className="label">Día de corte (1–31)</span>
              <NumInput key={`cut-${seq}`} value={cutDay} onChange={(v) => setCutDay(Math.min(31, Math.floor(v)))} placeholder="—" />
            </label>
          )}
        </div>
        <button type="submit" className="btn btn-primary w-full" disabled={!name.trim() || balance <= 0}>
          Agregar deuda
        </button>
      </form>
    </Card>
  );
}

function DebtCard({
  debt: d,
  paid,
  rate,
  onPatch,
  onPay,
  onDelete,
}: {
  debt: Debt;
  paid: number;
  rate: number;
  onPatch: (patch: Partial<Debt>) => void;
  onPay: (amount: number) => void;
  onDelete: () => void;
}) {
  const [pay, setPay] = useState(0);
  const [seq, setSeq] = useState(0);
  const cur = d.currency;
  const unit = cur === "USD" ? "US$" : "S/";
  const interest = (d.balance * d.rate) / 100 / 12;
  const usage = d.kind === "card" && d.limit > 0 ? (d.balance / d.limit) * 100 : 0;
  const today = todayIso();
  const nextCut = d.cutDay > 0 ? nextDayOfMonth(d.cutDay, today) : "";
  const nextDue = d.dueDay > 0 ? nextDayOfMonth(d.dueDay, today) : "";
  const plan = d.balance > 0 && d.paymentPlan > 0 ? amortization(d.balance, d.rate, d.paymentPlan) : null;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (pay <= 0) return;
    onPay(pay);
    setPay(0);
    setSeq((s) => s + 1);
  };

  return (
    <Card className={d.balance <= 0 ? "opacity-80" : ""}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="kicker">
            {d.kind === "card" ? "Tarjeta de crédito" : "Préstamo"}
            {d.balance <= 0 ? " · Pagada" : ""}
          </p>
          <h2 className="mt-1 font-display text-2xl leading-tight tracking-[-0.01em]">{d.name || "Sin nombre"}</h2>
        </div>
        <div className="flex items-center gap-3">
          <Tag accent={cur === "USD"}>{unit}</Tag>
          <RemoveButton label={`Quitar deuda ${d.name || ""}`} onClick={onDelete} />
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-4">
        <Metric label="Saldo" value={money(d.balance, cur)} />
        <Metric label="Tasa anual" value={d.rate > 0 ? `${d.rate}%` : "—"} />
        <Metric label="Interés / mes" value={d.balance > 0 && d.rate > 0 ? money(interest, cur) : "—"} />
        <Metric label="Abonado" value={money(paid, cur)} />
      </div>

      {cur === "USD" && d.balance > 0 && (
        <p className="mt-3 text-xs text-muted">Equivale a {money(toPen(d.balance, cur, rate), "PEN")} al tipo de cambio actual.</p>
      )}

      {d.kind === "card" && d.limit > 0 && (
        <div className="mt-4">
          <div className="mb-1.5 flex items-baseline justify-between gap-3 text-xs text-muted">
            <span>Uso del límite · {money(d.limit, cur)}</span>
            <span className="num">{Math.round(usage)}%</span>
          </div>
          <Bar value={usage} className={usage >= 80 ? "bg-accent" : "bg-ink"} />
        </div>
      )}

      {(nextCut || nextDue) && (
        <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
          {nextCut && (
            <span>
              Corte: día <span className="num text-ink">{d.cutDay}</span> · próximo{" "}
              <span className="num text-ink">{shortDate(nextCut)}</span>
            </span>
          )}
          {nextDue && (
            <span>
              Pago: día <span className="num text-ink">{d.dueDay}</span> · próximo{" "}
              <span className="num text-ink">{shortDate(nextDue)}</span>
            </span>
          )}
        </p>
      )}

      {d.balance > 0 && (
        <div className="mt-5 border-t border-line pt-4">
          <label className="block max-w-[230px]">
            <span className="label">Pago mensual planeado ({unit})</span>
            <NumInput
              value={d.paymentPlan}
              onChange={(v) => onPatch({ paymentPlan: v })}
              placeholder="0.00"
              aria-label={`Pago mensual planeado de ${d.name || "la deuda"}`}
            />
          </label>
          {d.paymentPlan > 0 && plan ? (
            <div className="mt-4">
              <div className="grid max-w-md grid-cols-2 gap-x-4 gap-y-4">
                <Metric label="Cuotas restantes" value={`${plan.months} ${plan.months === 1 ? "mes" : "meses"}`} />
                <Metric label="Interés total" value={money(plan.totalInterest, cur)} hint={`Pagas en total ${money(plan.totalPaid, cur)}`} />
              </div>
              <details className="group mt-4">
                <summary className="cursor-pointer text-sm font-medium text-ink marker:text-accent">
                  Ver cronograma mes a mes
                </summary>
                <div className="mt-3 max-h-80 overflow-auto rounded-sm border border-line">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 bg-paper text-[10px] tracking-[0.1em] text-muted uppercase">
                      <tr>
                        <th className="px-3 py-2 font-semibold">Mes</th>
                        <th className="px-3 py-2 text-right font-semibold">Interés</th>
                        <th className="px-3 py-2 text-right font-semibold">Capital</th>
                        <th className="px-3 py-2 text-right font-semibold">Saldo</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line/70">
                      {plan.rows.map((r) => (
                        <tr key={r.n} className="num">
                          <td className="px-3 py-1.5 text-muted">{r.n}</td>
                          <td className="px-3 py-1.5 text-right">{money(r.interest, cur)}</td>
                          <td className="px-3 py-1.5 text-right">{money(r.principal, cur)}</td>
                          <td className="px-3 py-1.5 text-right font-medium">{money(r.balance, cur)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            </div>
          ) : d.paymentPlan > 0 ? (
            <p className="mt-2 text-xs text-accent">
              Con {money(d.paymentPlan, cur)} al mes no cubres los intereses ({money(interest, cur)}); sube el monto o bajas la tasa.
            </p>
          ) : (
            <p className="mt-2 text-xs text-muted">
              Escribe cuánto piensas pagar al mes para estimar cuántas cuotas te faltan y cuánto pagarás de intereses.
            </p>
          )}
        </div>
      )}

      <form onSubmit={submit} className="mt-5 flex flex-wrap items-end gap-2 border-t border-line pt-4">
        <label className="min-w-[150px] flex-1">
          <span className="label">Registrar abono ({unit})</span>
          <NumInput key={seq} value={pay} onChange={setPay} placeholder="0.00" disabled={d.balance <= 0} />
        </label>
        <button type="submit" className="btn btn-ghost" disabled={pay <= 0 || d.balance <= 0}>
          Abonar
        </button>
      </form>
    </Card>
  );
}
