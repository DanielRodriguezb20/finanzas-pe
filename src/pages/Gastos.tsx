import { useState, type FormEvent } from "react";
import { useBudget } from "../store";
import { budgetedTotal, expensesInMonth, spentByGroup, spentInMonth } from "../shared/calc";
import { currentMonth, monthLabel, money, pct, shiftMonth, shortDate, todayIso } from "../shared/format";
import { ITEM_GROUPS, uid } from "../shared/types";
import { Bar, Card, Empty, NumInput, PageHead, RemoveButton, Stat } from "../ui";

export function Gastos() {
  const { budget: b, update } = useBudget();
  const [month, setMonth] = useState(currentMonth);
  const [date, setDate] = useState(todayIso);
  const [itemId, setItemId] = useState("");
  const [amount, setAmount] = useState(0);
  const [note, setNote] = useState("");
  const [seq, setSeq] = useState(0);

  const items = ITEM_GROUPS.flatMap((g) => b.items[g.key].map((it) => ({ ...it, group: g.label })));
  const nameOf = (id: string) => items.find((i) => i.id === id)?.name.trim() || "Sin rubro";
  const groupOf = (id: string) => items.find((i) => i.id === id)?.group ?? "";

  const rows = expensesInMonth(b, month)
    .slice()
    .sort((a, c) => c.date.localeCompare(a.date));
  const spent = spentInMonth(b, month);
  const budgeted = budgetedTotal(b);
  const diff = budgeted - spent;

  const byGroup = spentByGroup(b, month);
  const groupRows = [
    ...ITEM_GROUPS.map((g) => ({
      key: g.key,
      label: g.label,
      value: byGroup[g.key],
      budget: b.items[g.key].reduce((s, i) => s + i.monthly, 0),
    })),
    { key: "other", label: "Sin rubro", value: byGroup.other, budget: 0 },
  ].filter((r) => r.value > 0 || r.budget > 0);

  const addExpense = (e: FormEvent) => {
    e.preventDefault();
    if (amount <= 0) return;
    const day = date || todayIso();
    update((prev) => ({
      ...prev,
      expenses: [...prev.expenses, { id: uid(), date: day, itemId, amount, note: note.trim().slice(0, 120) }],
    }));
    setAmount(0);
    setNote("");
    setSeq((s) => s + 1);
    setMonth(day.slice(0, 7));
  };

  const removeExpense = (id: string) =>
    update((prev) => ({ ...prev, expenses: prev.expenses.filter((x) => x.id !== id) }));

  return (
    <>
      <PageHead
        kicker="Capítulo 03"
        title="Gastos"
        num="03"
        lead="Anota lo que realmente sale de tu bolsillo y compáralo contra lo que presupuestaste. Un gasto a la vez."
      />

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <button type="button" className="btn btn-ghost h-9 px-3" onClick={() => setMonth((m) => shiftMonth(m, -1))} aria-label="Mes anterior">
          ←
        </button>
        <p className="min-w-[190px] text-center font-display text-2xl first-letter:uppercase" aria-live="polite">
          {monthLabel(month)}
        </p>
        <button type="button" className="btn btn-ghost h-9 px-3" onClick={() => setMonth((m) => shiftMonth(m, 1))} aria-label="Mes siguiente">
          →
        </button>
        <label className="ml-auto flex items-center gap-2 text-xs text-muted">
          <span>Ir a</span>
          <input
            type="month"
            className="input w-auto py-1.5"
            value={month}
            onChange={(e) => e.target.value && setMonth(e.target.value)}
            aria-label="Elegir mes"
          />
        </label>
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Stat label="Gastado en el mes" value={spent} note={`${rows.length} movimiento${rows.length === 1 ? "" : "s"}`} />
        <Stat label="Presupuestado" value={budgeted} note="Suma de tus rubros mensuales" />
        <Stat
          label={diff >= 0 ? "Queda del presupuesto" : "Excedido"}
          value={Math.abs(diff)}
          note={diff >= 0 ? "Todavía puedes gastar esto" : "Gastaste más de lo presupuestado"}
          accent={diff < 0}
        />
      </div>

      <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
        <Card kicker="Nuevo movimiento" title="Registrar gasto" className="self-start">
          <form onSubmit={addExpense} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <label className="min-w-0">
                <span className="label">Fecha</span>
                <input type="date" className="input min-w-0" value={date} onChange={(e) => setDate(e.target.value)} required />
              </label>
              <label className="min-w-0">
                <span className="label">Monto (S/)</span>
                <NumInput key={seq} value={amount} onChange={setAmount} placeholder="0.00" className="min-w-0" />
              </label>
            </div>
            <label>
              <span className="label">Rubro</span>
              <select className="input" value={itemId} onChange={(e) => setItemId(e.target.value)}>
                <option value="">Sin rubro</option>
                {ITEM_GROUPS.map((g) => {
                  const groupItems = items.filter((i) => i.group === g.label);
                  return groupItems.length > 0 ? (
                    <optgroup key={g.key} label={g.label}>
                      {groupItems.map((i) => (
                        <option key={i.id} value={i.id}>
                          {i.name.trim() || "(sin nombre)"}
                        </option>
                      ))}
                    </optgroup>
                  ) : null;
                })}
              </select>
            </label>
            <label>
              <span className="label">Nota (opcional)</span>
              <input
                className="input"
                value={note}
                maxLength={120}
                placeholder="Ej. almuerzo, recibo de luz…"
                onChange={(e) => setNote(e.target.value)}
              />
            </label>
            <button type="submit" className="btn btn-primary w-full" disabled={amount <= 0}>
              Registrar gasto
            </button>
          </form>
          {items.length === 0 && (
            <p className="mt-3 text-xs leading-relaxed text-muted">
              Aún no tienes rubros: puedes registrar gastos sin rubro o crearlos en{" "}
              <a className="link" href="#presupuesto">Presupuesto</a>.
            </p>
          )}
        </Card>

        <Card kicker={`${rows.length} movimiento${rows.length === 1 ? "" : "s"}`} title={`Gastos de ${monthLabel(month)}`}>
          {rows.length === 0 ? (
            <Empty>No hay gastos registrados en este mes.</Empty>
          ) : (
            <ul className="divide-y divide-line">
              {rows.map((e) => (
                <li key={e.id} className="flex items-center gap-3 py-3">
                  <span className="num w-14 shrink-0 text-xs text-muted">{shortDate(e.date)}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {nameOf(e.itemId)}
                      {groupOf(e.itemId) && <span className="ml-2 text-[11px] font-normal text-muted">{groupOf(e.itemId)}</span>}
                    </p>
                    {e.note && <p className="truncate text-xs text-muted">{e.note}</p>}
                  </div>
                  <p className="num shrink-0 text-sm font-medium">{money(e.amount)}</p>
                  <RemoveButton label={`Quitar gasto de ${nameOf(e.itemId)} por ${money(e.amount)}`} onClick={() => removeExpense(e.id)} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card kicker="Por rubro" title="Presupuesto vs. gasto real">
        {groupRows.length === 0 ? (
          <Empty>Sin rubros ni gastos este mes.</Empty>
        ) : (
          <div className="space-y-4">
            {groupRows.map((r) => {
              const over = r.budget > 0 && r.value > r.budget;
              return (
                <div key={r.key}>
                  <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
                    <span>{r.label}</span>
                    <span className="num text-muted">
                      <span className={over ? "font-medium text-accent" : "text-ink"}>{money(r.value, "PEN", 0)}</span>
                      {r.budget > 0 ? ` de ${money(r.budget, "PEN", 0)} · ${pct((r.value / r.budget) * 100)}` : ""}
                    </span>
                  </div>
                  <Bar
                    value={r.budget > 0 ? (r.value / r.budget) * 100 : 100}
                    className={over ? "bg-accent" : r.budget > 0 ? "bg-ink" : "bg-muted/40"}
                  />
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </>
  );
}
