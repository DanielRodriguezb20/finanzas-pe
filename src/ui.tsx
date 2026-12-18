import { useEffect, useRef, useState, type InputHTMLAttributes, type ReactNode } from "react";

type NumInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type"> & {
  value: number;
  onChange: (n: number) => void;
};

/**
 * Campo numérico en soles/dólares: guarda el texto tal cual se escribe (permite "12.")
 * y avisa del número. Si el valor cambia desde fuera (importar, reset), se sincroniza.
 */
export function NumInput({ value, onChange, className = "", onBlur, ...rest }: NumInputProps) {
  const [text, setText] = useState(value === 0 ? "" : String(value));
  const last = useRef(value);

  useEffect(() => {
    if (last.current !== value) {
      last.current = value;
      if ((Number(text) || 0) !== value) setText(value === 0 ? "" : String(value));
    }
  }, [value, text]);

  return (
    <input
      {...rest}
      type="text"
      inputMode="decimal"
      autoComplete="off"
      value={text}
      onChange={(e) => {
        const raw = e.target.value.replace(",", ".").replace(/[^\d.]/g, "");
        if ((raw.match(/\./g) ?? []).length > 1) return;
        const n = Math.max(0, Number(raw) || 0);
        setText(raw);
        last.current = n;
        onChange(n);
      }}
      onBlur={(e) => {
        setText(value === 0 ? "" : String(value));
        onBlur?.(e);
      }}
      className={`input num ${className}`}
    />
  );
}

export function PageHead({ kicker, title, lead }: { kicker: string; title: string; lead?: string }) {
  return (
    <header className="mb-10 border-t-2 border-ink pt-5">
      <p className="kicker">{kicker}</p>
      <h1 className="mt-3 font-display text-[2.4rem] leading-[1.02] tracking-[-0.025em] md:text-[3.4rem]">{title}</h1>
      {lead && <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-muted">{lead}</p>}
    </header>
  );
}

export function Card({
  kicker,
  title,
  action,
  children,
  className = "",
}: {
  kicker?: string;
  title?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`card p-5 md:p-6 ${className}`}>
      {(kicker || title || action) && (
        <div className="mb-5 flex items-start justify-between gap-3">
          <div>
            {kicker && <p className="kicker">{kicker}</p>}
            {title && <h2 className="mt-1.5 font-display text-2xl leading-tight tracking-[-0.01em]">{title}</h2>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Stat({ label, value, note, accent = false }: { label: string; value: string; note?: string; accent?: boolean }) {
  return (
    <div className="card p-5">
      <p className="kicker">{label}</p>
      <p className={`num mt-2.5 font-display text-[1.9rem] leading-none tracking-[-0.02em] ${accent ? "text-accent" : "text-ink"}`}>
        {value}
      </p>
      {note && <p className="mt-2.5 text-xs leading-snug text-muted">{note}</p>}
    </div>
  );
}

export function Metric({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div>
      <p className="text-[11px] font-medium tracking-[0.08em] text-muted uppercase">{label}</p>
      <p className="num mt-1 text-[15px] font-medium text-ink">{value}</p>
      {hint && <p className="mt-0.5 text-[11px] text-muted">{hint}</p>}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-sm border border-dashed border-line px-4 py-6 text-center text-sm leading-relaxed text-muted">
      {children}
    </div>
  );
}

export function Bar({ value, className = "bg-ink" }: { value: number; className?: string }) {
  const w = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-line/70" role="presentation">
      <div className={`h-full rounded-full transition-[width] duration-500 ${className}`} style={{ width: `${w}%` }} />
    </div>
  );
}

export function Tag({ children, accent = false }: { children: ReactNode; accent?: boolean }) {
  return (
    <span
      className={`inline-flex items-center rounded-sm px-1.5 py-0.5 text-[10px] font-semibold tracking-[0.12em] uppercase ${
        accent ? "bg-accent-soft text-accent" : "bg-paper text-muted"
      }`}
    >
      {children}
    </span>
  );
}

export function RemoveButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-sm text-xl leading-none text-muted transition-colors hover:bg-accent-soft hover:text-accent"
    >
      ×
    </button>
  );
}
