import { useState, type FormEvent } from "react";
import { useBudget } from "../store";
import { accountsPen, assetsPen, goalProgress } from "../shared/calc";
import { longDate, money, pct } from "../shared/format";
import { uid, type AccountKind, type Currency } from "../shared/types";
import { Bar, Card, Empty, NumInput, PageHead, RemoveButton, Stat } from "../ui";

export function Ahorros() {
  const { budget: b } = useBudget();
  const acc = accountsPen(b);
  const assets = assetsPen(b);

  return (
    <>
      <PageHead
        kicker="Capítulo 05"
        title="Ahorros y cuentas"
        num="05"
        lead="Separa lo que puedes usar hoy de lo que estás guardando, y sigue tus metas y bienes."
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Disponible hoy" value={acc.available} note="Cuentas de uso diario" />
        <Stat label="Ahorrado" value={acc.savings} note="Cuentas de ahorro" />
        <Stat label="Bienes" value={assets} note="Lo que posees y podrías vender" />
        <Stat label="Total" value={acc.available + acc.savings + assets} note="Antes de descontar deudas" />
      </div>

      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <AccountsCard />
        <GoalsCard />
      </div>

      <AssetsCard />
    </>
  );
}

function AccountsCard() {
  const { budget: b, update } = useBudget();
  const [name, setName] = useState("");
  const [kind, setKind] = useState<AccountKind>("available");
  const [currency, setCurrency] = useState<Currency>("PEN");
  const [balance, setBalance] = useState(0);
  const [seq, setSeq] = useState(0);

  const patch = (id: string, p: Partial<{ name: string; kind: AccountKind; currency: Currency; balance: number }>) =>
    update((prev) => ({ ...prev, accounts: prev.accounts.map((x) => (x.id === id ? { ...x, ...p } : x)) }));

  const add = (e: FormEvent) => {
    e.preventDefault();
    const clean = name.trim();
    if (!clean) return;
    update((prev) => ({
      ...prev,
      accounts: [...prev.accounts, { id: uid(), name: clean.slice(0, 60), kind, currency, balance }],
    }));
    setName("");
    setBalance(0);
    setSeq((s) => s + 1);
  };

  const accounts = b.accounts;

  return (
    <Card kicker={`${accounts.length} cuenta${accounts.length === 1 ? "" : "s"}`} title="Cuentas">
      {accounts.length === 0 ? (
        <Empty>Agrega tu cuenta de sueldo, la de ahorro o una billetera (Yape, Plin, etc.).</Empty>
      ) : (
        <ul className="space-y-2.5">
          {accounts.map((a) => (
            <li key={a.id} className="rounded-sm border border-line/70 bg-paper/40 p-2.5 transition-colors duration-200 focus-within:border-ink/30">
              <div className="flex items-center gap-2">
                <input
                  className="input min-w-0 flex-1 bg-surface"
                  value={a.name}
                  maxLength={60}
                  aria-label="Nombre de la cuenta"
                  onChange={(e) => patch(a.id, { name: e.target.value })}
                />
                <NumInput
                  value={a.balance}
                  placeholder="0.00"
                  className="w-28 shrink-0 bg-surface text-right"
                  aria-label={`Saldo de ${a.name || "la cuenta"}`}
                  onChange={(v) => patch(a.id, { balance: v })}
                />
              </div>
              <div className="mt-2 flex items-center gap-2">
                <select
                  className="select-sm"
                  value={a.kind}
                  aria-label={`Tipo de cuenta ${a.name || ""}`}
                  onChange={(e) => patch(a.id, { kind: e.target.value as AccountKind })}
                >
                  <option value="available">Disponible</option>
                  <option value="savings">Ahorro</option>
                </select>
                <select
                  className="select-sm"
                  value={a.currency}
                  aria-label={`Moneda de la cuenta ${a.name || ""}`}
                  onChange={(e) => patch(a.id, { currency: e.target.value as Currency })}
                >
                  <option value="PEN">S/</option>
                  <option value="USD">US$</option>
                </select>
                <div className="ml-auto">
                  <RemoveButton
                    label={`Quitar cuenta ${a.name || ""}`}
                    onClick={() => update((prev) => ({ ...prev, accounts: prev.accounts.filter((x) => x.id !== a.id) }))}
                  />
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={add} className="mt-5 space-y-3 border-t border-line pt-4">
        <div className="grid grid-cols-2 gap-3">
          <label className="col-span-2">
            <span className="label">Nombre</span>
            <input
              className="input"
              value={name}
              maxLength={60}
              placeholder="Ej. Sueldo BCP, Yape"
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label>
            <span className="label">Saldo</span>
            <NumInput key={seq} value={balance} onChange={setBalance} placeholder="0.00" />
          </label>
          <label>
            <span className="label">Tipo</span>
            <select className="input" value={kind} onChange={(e) => setKind(e.target.value as AccountKind)}>
              <option value="available">Disponible</option>
              <option value="savings">Ahorro</option>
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
        <button type="submit" className="btn btn-ghost w-full" disabled={!name.trim()}>
          Agregar cuenta
        </button>
      </form>
    </Card>
  );
}

function GoalsCard() {
  const { budget: b, update } = useBudget();
  const [name, setName] = useState("");
  const [target, setTarget] = useState(0);
  const [saved, setSaved] = useState(0);
  const [currency, setCurrency] = useState<Currency>("PEN");
  const [deadline, setDeadline] = useState("");
  const [seq, setSeq] = useState(0);

  const patch = (id: string, p: Partial<{ name: string; target: number; saved: number; deadline: string }>) =>
    update((prev) => ({ ...prev, goals: prev.goals.map((g) => (g.id === id ? { ...g, ...p } : g)) }));

  const add = (e: FormEvent) => {
    e.preventDefault();
    const clean = name.trim();
    if (!clean || target <= 0) return;
    update((prev) => ({
      ...prev,
      goals: [...prev.goals, { id: uid(), name: clean.slice(0, 60), target, saved, currency, deadline }],
    }));
    setName("");
    setTarget(0);
    setSaved(0);
    setDeadline("");
    setSeq((s) => s + 1);
  };

  const goals = b.goals;

  return (
    <Card kicker={`${goals.length} meta${goals.length === 1 ? "" : "s"}`} title="Metas de ahorro">
      {goals.length === 0 ? (
        <Empty>Define una meta con monto y fecha: un viaje, un fondo de emergencia, una laptop.</Empty>
      ) : (
        <ul className="space-y-6">
          {goals.map((g) => {
            const progress = goalProgress(g.saved, g.target);
            const done = g.target > 0 && g.saved >= g.target;
            const missing = Math.max(0, g.target - g.saved);
            const cur = g.currency === "USD" ? "US$" : "S/";
            return (
              <li key={g.id}>
                <div className="flex items-center gap-2">
                  <input
                    className="input flex-1"
                    value={g.name}
                    maxLength={60}
                    aria-label="Nombre de la meta"
                    onChange={(e) => patch(g.id, { name: e.target.value })}
                  />
                  <RemoveButton
                    label={`Quitar meta ${g.name || ""}`}
                    onClick={() => update((prev) => ({ ...prev, goals: prev.goals.filter((x) => x.id !== g.id) }))}
                  />
                </div>
                <div className="mt-3 flex items-baseline justify-between gap-3 text-sm">
                  <span className="num font-medium">
                    {money(g.saved, g.currency, 0)} <span className="font-normal text-muted">de {money(g.target, g.currency, 0)}</span>
                  </span>
                  <span className={`num text-xs ${done ? "font-medium text-positive" : "text-muted"}`}>
                    {done ? "Meta cumplida" : `${pct(progress * 100)} · faltan ${money(missing, g.currency, 0)}`}
                  </span>
                </div>
                <div className="mt-2">
                  <Bar value={progress * 100} className={done ? "bg-positive" : "bg-accent"} />
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <label>
                    <span className="label">Ahorrado ({cur})</span>
                    <NumInput value={g.saved} placeholder="0.00" onChange={(v) => patch(g.id, { saved: v })} />
                  </label>
                  <label>
                    <span className="label">Meta ({cur})</span>
                    <NumInput value={g.target} placeholder="0.00" onChange={(v) => patch(g.id, { target: v })} />
                  </label>
                  <label>
                    <span className="label">Fecha límite</span>
                    <input type="date" className="input" value={g.deadline} onChange={(e) => patch(g.id, { deadline: e.target.value })} />
                  </label>
                </div>
                {g.deadline && <p className="mt-2 text-xs text-muted">Para {longDate(g.deadline)}</p>}
              </li>
            );
          })}
        </ul>
      )}

      <form onSubmit={add} className="mt-5 space-y-3 border-t border-line pt-4">
        <div className="grid grid-cols-2 gap-3">
          <label className="col-span-2">
            <span className="label">Nombre</span>
            <input
              className="input"
              value={name}
              maxLength={60}
              placeholder="Ej. Viaje a Cusco"
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label>
            <span className="label">Meta</span>
            <NumInput key={`t-${seq}`} value={target} onChange={setTarget} placeholder="0.00" />
          </label>
          <label>
            <span className="label">Ya ahorrado</span>
            <NumInput key={`s-${seq}`} value={saved} onChange={setSaved} placeholder="0.00" />
          </label>
          <label>
            <span className="label">Moneda</span>
            <select className="input" value={currency} onChange={(e) => setCurrency(e.target.value as Currency)}>
              <option value="PEN">Soles (S/)</option>
              <option value="USD">Dólares (US$)</option>
            </select>
          </label>
          <label>
            <span className="label">Fecha límite</span>
            <input type="date" className="input" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
          </label>
        </div>
        <button type="submit" className="btn btn-ghost w-full" disabled={!name.trim() || target <= 0}>
          Agregar meta
        </button>
      </form>
    </Card>
  );
}

function AssetsCard() {
  const { budget: b, update } = useBudget();
  const [name, setName] = useState("");
  const [value, setValue] = useState(0);
  const [currency, setCurrency] = useState<Currency>("PEN");
  const [seq, setSeq] = useState(0);

  const patch = (id: string, p: Partial<{ name: string; value: number; currency: Currency }>) =>
    update((prev) => ({ ...prev, assets: prev.assets.map((a) => (a.id === id ? { ...a, ...p } : a)) }));

  const add = (e: FormEvent) => {
    e.preventDefault();
    const clean = name.trim();
    if (!clean) return;
    update((prev) => ({
      ...prev,
      assets: [...prev.assets, { id: uid(), name: clean.slice(0, 60), value, currency }],
    }));
    setName("");
    setValue(0);
    setSeq((s) => s + 1);
  };

  return (
    <Card kicker="Patrimonio" title="Bienes">
      <p className="-mt-2 mb-4 text-xs leading-relaxed text-muted">
        Auto, departamento, equipo de trabajo… lo que podrías vender. No cuentes aquí tus cuentas de ahorro.
      </p>

      {b.assets.length === 0 ? (
        <Empty>Sin bienes registrados.</Empty>
      ) : (
        <ul className="space-y-2.5">
          {b.assets.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center gap-2">
              <input
                className="input min-w-[140px] flex-1"
                value={a.name}
                maxLength={60}
                aria-label="Nombre del bien"
                onChange={(e) => patch(a.id, { name: e.target.value })}
              />
              <NumInput
                value={a.value}
                placeholder="0.00"
                className="w-32 text-right"
                aria-label={`Valor de ${a.name || "el bien"}`}
                onChange={(v) => patch(a.id, { value: v })}
              />
              <select
                className="select-sm"
                value={a.currency}
                aria-label={`Moneda de ${a.name || "el bien"}`}
                onChange={(e) => patch(a.id, { currency: e.target.value as Currency })}
              >
                <option value="PEN">S/</option>
                <option value="USD">US$</option>
              </select>
              <RemoveButton
                label={`Quitar bien ${a.name || ""}`}
                onClick={() => update((prev) => ({ ...prev, assets: prev.assets.filter((x) => x.id !== a.id) }))}
              />
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={add} className="mt-5 grid grid-cols-2 gap-3 border-t border-line pt-4 sm:grid-cols-[minmax(0,1fr)_140px_110px_auto] sm:items-end">
        <label className="col-span-2 sm:col-span-1">
          <span className="label">Nuevo bien</span>
          <input
            className="input"
            value={name}
            maxLength={60}
            placeholder="Ej. Moto, laptop"
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label>
          <span className="label">Valor</span>
          <NumInput key={seq} value={value} onChange={setValue} placeholder="0.00" />
        </label>
        <label>
          <span className="label">Moneda</span>
          <select className="input" value={currency} onChange={(e) => setCurrency(e.target.value as Currency)}>
            <option value="PEN">S/</option>
            <option value="USD">US$</option>
          </select>
        </label>
        <button type="submit" className="btn btn-ghost col-span-2 sm:col-span-1" disabled={!name.trim()}>
          Agregar
        </button>
      </form>
    </Card>
  );
}
