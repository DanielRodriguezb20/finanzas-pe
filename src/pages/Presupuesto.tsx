import { useRef, useState, type FormEvent } from "react";
import { gsap, useGSAP } from "../motion";
import { useBudget } from "../store";
import { budgetedTotal, groupTotal, netIncome } from "../shared/calc";
import { money } from "../shared/format";
import { ITEM_GROUPS, uid, type BudgetItem } from "../shared/types";
import { Card, Empty, Metric, NumInput, PageHead, RemoveButton } from "../ui";

export function Presupuesto() {
  const { budget: b, update } = useBudget();
  const income = netIncome(b);
  const budgeted = budgetedTotal(b);
  const diff = income - budgeted;

  const setIncome = (key: "fixed" | "extras" | "taxes", value: number) =>
    update((prev) => ({ ...prev, income: { ...prev.income, [key]: value } }));

  return (
    <>
      <PageHead
        kicker="Capítulo 02"
        title="Presupuesto"
        num="02"
        lead="Define cuánto entra al mes y reparte cada sol en tres grupos: lo esencial, lo que ahorras y lo que disfrutas."
      />

      <Card kicker="Ingreso mensual" title="Lo que entra" className="mb-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <label>
            <span className="label">Sueldo fijo (S/)</span>
            <NumInput value={b.income.fixed} onChange={(v) => setIncome("fixed", v)} placeholder="0" />
          </label>
          <label>
            <span className="label">Ingresos extra (S/)</span>
            <NumInput value={b.income.extras} onChange={(v) => setIncome("extras", v)} placeholder="0" />
          </label>
          <label>
            <span className="label">Impuestos / descuentos (S/)</span>
            <NumInput value={b.income.taxes} onChange={(v) => setIncome("taxes", v)} placeholder="0" />
          </label>
        </div>
        <p className="mt-4 text-sm text-muted">
          Ingreso neto: <span className="num font-medium text-ink">{money(income)}</span>
        </p>
      </Card>

      <div className="mb-6 grid gap-4 lg:grid-cols-3">
        {ITEM_GROUPS.map((g) => (
          <GroupEditor
            key={g.key}
            title={g.label}
            hint={g.hint}
            items={b.items[g.key]}
            total={groupTotal(b, g.key)}
            onChange={(items) => update((prev) => ({ ...prev, items: { ...prev.items, [g.key]: items } }))}
          />
        ))}
      </div>

      <Card kicker="Cierre del mes" title="Tu presupuesto en una línea">
        <div className="mb-6 flex h-3 w-full gap-0.5 overflow-hidden rounded-full bg-line/60">
          {ITEM_GROUPS.map((g) => {
            const total = groupTotal(b, g.key);
            return (
              <Segment
                key={g.key}
                pct={(total / Math.max(income, budgeted, 1)) * 100}
                tone={g.key === "essentials" ? "bg-ink" : g.key === "savings" ? "bg-positive" : "bg-accent"}
                title={`${g.label}: ${money(total, "PEN", 0)}`}
              />
            );
          })}
          {diff > 0 && (
            <Segment
              pct={(diff / Math.max(income, budgeted, 1)) * 100}
              tone="bg-line"
              title={`Sin asignar: ${money(diff, "PEN", 0)}`}
            />
          )}
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Metric label="Ingreso neto" value={money(income)} />
          <Metric label="Presupuestado" value={money(budgeted)} />
          <Metric label={diff >= 0 ? "Sin asignar" : "Déficit"} value={money(Math.abs(diff))} hint={diff >= 0 ? "Cuenta como ahorro potencial" : "Ajusta rubros o revisa tu ingreso"} />
        </div>
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-[11px] text-muted">
          <span className="inline-flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-ink" aria-hidden="true" />Esenciales {money(groupTotal(b, "essentials"), "PEN", 0)}</span>
          <span className="inline-flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-positive" aria-hidden="true" />Ahorro {money(groupTotal(b, "savings"), "PEN", 0)}</span>
          <span className="inline-flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-accent" aria-hidden="true" />Lujos {money(groupTotal(b, "luxuries"), "PEN", 0)}</span>
          {diff > 0 && <span className="inline-flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-line" aria-hidden="true" />Sin asignar {money(diff, "PEN", 0)}</span>}
        </div>
        <p className="mt-4 text-xs leading-relaxed text-muted">
          {diff >= 0
            ? "Lo que no está asignado cuenta como ahorro potencial en la regla 50/30/20 del Resumen."
            : "Tu presupuesto supera tu ingreso neto. Ajusta rubros o actualiza tu ingreso."}
        </p>
      </Card>
    </>
  );
}

function Segment({ pct, tone, title }: { pct: number; tone: string; title: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(el, { width: "0%" }, { width: `${pct}%`, duration: 0.9, delay: 0.15, ease: "power3.out" });
      });
    },
    { dependencies: [pct], revertOnUpdate: true },
  );

  return <div ref={ref} className={`h-full ${tone}`} style={{ width: `${pct}%` }} title={title} />;
}

function GroupEditor({
  title,
  hint,
  items,
  total,
  onChange,
}: {
  title: string;
  hint: string;
  items: BudgetItem[];
  total: number;
  onChange: (items: BudgetItem[]) => void;
}) {
  const [name, setName] = useState("");
  const [amount, setAmount] = useState(0);
  const [seq, setSeq] = useState(0);

  const updateItem = (id: string, patch: Partial<BudgetItem>) =>
    onChange(items.map((x) => (x.id === id ? { ...x, ...patch } : x)));

  const add = (e: FormEvent) => {
    e.preventDefault();
    const clean = name.trim();
    if (!clean) return;
    onChange([...items, { id: uid(), name: clean.slice(0, 60), monthly: amount }]);
    setName("");
    setAmount(0);
    setSeq((s) => s + 1);
  };

  return (
    <Card kicker={`${money(total, "PEN", 0)} / mes`} title={title} className="flex flex-col">
      <p className="-mt-2 mb-4 text-xs leading-relaxed text-muted">{hint}</p>

      {items.length === 0 ? (
        <Empty>Sin rubros todavía.</Empty>
      ) : (
        <ul className="space-y-2">
          {items.map((it) => (
            <li key={it.id}>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  className="input min-w-0 flex-1"
                  value={it.name}
                  maxLength={60}
                  placeholder="Nombre"
                  aria-label={`Nombre del rubro en ${title}`}
                  onChange={(e) => updateItem(it.id, { name: e.target.value })}
                />
                <NumInput
                  value={it.monthly}
                  placeholder="0"
                  className="w-20 shrink-0 text-right"
                  aria-label={`Monto mensual de ${it.name || title}`}
                  onChange={(v) => updateItem(it.id, { monthly: v })}
                />
                <RemoveButton label={`Quitar ${it.name || "rubro"}`} onClick={() => onChange(items.filter((x) => x.id !== it.id))} />
              </div>
            </li>
          ))}
        </ul>
      )}

      <form className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4" onSubmit={add}>
        <input
          className="input min-w-[130px] flex-1"
          value={name}
          maxLength={60}
          placeholder="Nuevo rubro"
          aria-label={`Nombre del nuevo rubro en ${title}`}
          onChange={(e) => setName(e.target.value)}
        />
        <NumInput
          key={seq}
          value={amount}
          placeholder="0"
          className="w-24 text-right"
          aria-label={`Monto mensual del nuevo rubro en ${title}`}
          onChange={setAmount}
        />
        <button type="submit" className="btn btn-ghost w-full" disabled={!name.trim()}>
          Agregar
        </button>
      </form>
    </Card>
  );
}
