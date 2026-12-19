import { useRef, useState, type ChangeEvent } from "react";
import { useBudget } from "../store";
import { money, todayIso } from "../shared/format";
import { INCOME_TYPES, parseBudget, type IncomeType } from "../shared/types";
import { Card, NumInput, PageHead } from "../ui";

export function Perfil() {
  const { budget: b, update, replace, reset } = useBudget();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(b, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `finanzas-respaldo-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMsg({ ok: true, text: "Respaldo descargado. Guárdalo en un lugar seguro." });
  };

  const importJson = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 1_000_000) {
      setMsg({ ok: false, text: "El archivo es demasiado grande para ser un respaldo de esta app (máximo 1 MB)." });
      return;
    }
    try {
      const parsed: unknown = JSON.parse(await file.text());
      const looksLikeBackup =
        typeof parsed === "object" && parsed !== null && ["version", "income", "items", "profile"].some((k) => k in parsed);
      if (!looksLikeBackup) throw new Error("formato");
      replace(parseBudget(parsed));
      setMsg({ ok: true, text: "Respaldo importado. Tus datos anteriores fueron reemplazados." });
    } catch {
      setMsg({ ok: false, text: "No se pudo importar: el archivo no es un respaldo JSON válido de esta app." });
    }
  };

  const clearAll = () => {
    if (!window.confirm("¿Borrar todos tus datos de este navegador? Esto no se puede deshacer.")) return;
    reset();
    setMsg({ ok: true, text: "Datos borrados. Empiezas de cero." });
  };

  return (
    <>
      <PageHead
        kicker="Capítulo 06"
        title="Perfil y respaldo"
        num="06"
        lead="Cómo te llamas, en qué moneda piensas y cómo guardas una copia de tus datos."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card kicker="Sobre ti" title="Perfil">
          <div className="space-y-4">
            <label>
              <span className="label">Nombre</span>
              <input
                className="input"
                value={b.profile.name}
                maxLength={60}
                placeholder="¿Cómo quieres que te salude el Resumen?"
                onChange={(e) => update((prev) => ({ ...prev, profile: { ...prev.profile, name: e.target.value } }))}
              />
            </label>
            <label>
              <span className="label">Tipo de ingreso</span>
              <select
                className="input"
                value={b.profile.incomeType}
                onChange={(e) =>
                  update((prev) => ({ ...prev, profile: { ...prev.profile, incomeType: e.target.value as IncomeType } }))
                }
              >
                {INCOME_TYPES.map((t) => (
                  <option key={t.key} value={t.key}>
                    {t.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </Card>

        <Card kicker="Moneda" title="Tipo de cambio">
          <label>
            <span className="label">Soles por dólar (S/ por US$)</span>
            <NumInput
              value={b.exchangeRate}
              onChange={(v) => update((prev) => ({ ...prev, exchangeRate: v }))}
              onBlur={() => {
                if (b.exchangeRate <= 0) update((prev) => ({ ...prev, exchangeRate: 3.75 }));
              }}
              placeholder="3.75"
            />
          </label>
          <p className="mt-3 text-sm text-muted">
            Hoy: <span className="num">US$ 1 = {money(b.exchangeRate > 0 ? b.exchangeRate : 0, "PEN")}</span>
          </p>
          <p className="mt-3 text-xs leading-relaxed text-muted">
            Se usa para tus cuentas, deudas, metas y bienes en dólares. Por ahora es manual; la conexión automática con el
            BCRP llega en la fase con servidor.
          </p>
        </Card>
      </div>

      <Card kicker="Tus datos" title="Respaldo y reinicio" className="mt-6">
        <p className="max-w-2xl text-sm leading-relaxed text-muted">
          Todo vive en el almacenamiento local de este navegador. Si limpias los datos del sitio o cambias de equipo,
          se pierde. Descarga un respaldo JSON de vez en cuando; puedes importarlo aquí mismo en otro navegador.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <button type="button" className="btn btn-primary" onClick={exportJson}>
            Exportar respaldo
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => fileRef.current?.click()}>
            Importar respaldo
          </button>
          <button
            type="button"
            className="btn ml-auto border border-transparent text-accent hover:border-accent/30 hover:bg-accent-soft"
            onClick={clearAll}
          >
            Borrar todos mis datos
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            aria-label="Elegir archivo de respaldo JSON"
            onChange={importJson}
          />
        </div>
        {msg && (
          <p
            role="status"
            className={`mt-4 rounded-sm border px-3 py-2 text-sm ${
              msg.ok ? "border-line bg-paper text-ink" : "border-accent/30 bg-accent-soft text-accent"
            }`}
          >
            {msg.text}
          </p>
        )}
      </Card>
    </>
  );
}
