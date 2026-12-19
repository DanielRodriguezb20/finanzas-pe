import { useEffect, useRef, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { gsap, useGSAP } from "./motion";
import { money } from "./shared/format";
import type { Currency } from "./shared/types";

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

/** Cuenta desde el valor anterior hasta el nuevo con GSAP; con movimiento reducido salta directo. */
export function AnimatedMoney({
  value,
  currency = "PEN",
  decimals = 0,
  duration = 1.1,
}: {
  value: number;
  currency?: Currency;
  decimals?: number;
  /** Segundos. */
  duration?: number;
}) {
  const [display, setDisplay] = useState(0);
  const fromRef = useRef(0);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        if (fromRef.current === value) {
          setDisplay(value);
          return;
        }
        const state = { v: fromRef.current };
        gsap.to(state, {
          v: value,
          duration,
          ease: "power3.out",
          onUpdate: () => {
            fromRef.current = state.v;
            setDisplay(state.v);
          },
          onComplete: () => {
            fromRef.current = value;
            setDisplay(value);
          },
        });
      });
      mm.add("(prefers-reduced-motion: reduce)", () => {
        fromRef.current = value;
        setDisplay(value);
      });
    },
    { dependencies: [value, duration], revertOnUpdate: true },
  );

  return <span className="num">{money(display, currency, decimals)}</span>;
}

export function PageHead({ kicker, title, lead, num }: { kicker: string; title: string; lead?: string; num?: string }) {
  return (
    <header className="page-head relative mb-10 overflow-hidden">
      <div className="ph-rule h-0.5 w-full bg-ink" />
      <div className="relative flex items-start justify-between gap-4 pt-5">
        <div className="min-w-0">
          <p className="kicker ph-kicker">{kicker}</p>
          <h1 className="ph-title mt-3 font-display text-[2.4rem] leading-[1.02] tracking-[-0.025em] md:text-[3.4rem]">{title}</h1>
          {lead && <p className="ph-lead mt-4 max-w-2xl text-[15px] leading-relaxed text-muted">{lead}</p>}
        </div>
        {num && (
          <span
            aria-hidden="true"
            className="ph-num pointer-events-none hidden shrink-0 -translate-y-1 font-display text-[7.5rem] leading-[0.8] tracking-[-0.05em] select-none sm:block"
          >
            {num}
          </span>
        )}
      </div>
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

export function Stat({
  label,
  value,
  currency = "PEN",
  decimals = 0,
  note,
  accent = false,
}: {
  label: string;
  value: string | number;
  currency?: Currency;
  decimals?: number;
  note?: string;
  accent?: boolean;
}) {
  return (
    <div className="card group relative overflow-hidden p-5 transition-colors duration-300 hover:border-ink/25 md:p-6">
      <span
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-0.5 origin-left scale-x-0 bg-accent transition-transform duration-500 group-hover:scale-x-100"
      />
      <p className="kicker">{label}</p>
      <p className={`num mt-2.5 font-display text-[1.9rem] leading-none tracking-[-0.02em] ${accent ? "text-accent" : "text-ink"}`}>
        {typeof value === "number" ? <AnimatedMoney value={value} currency={currency} decimals={decimals} /> : value}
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
  const fillRef = useRef<HTMLDivElement>(null);
  const prev = useRef(0);

  useGSAP(
    () => {
      const el = fillRef.current;
      if (!el) return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const from = prev.current;
        prev.current = w;
        gsap.fromTo(
          el,
          { width: `${from}%` },
          { width: `${w}%`, duration: from === 0 ? 0.9 : 0.45, delay: from === 0 ? 0.12 : 0, ease: "power3.out" },
        );
      });
    },
    { dependencies: [w], revertOnUpdate: true },
  );

  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-line/70" role="presentation">
      <div ref={fillRef} className={`h-full rounded-full ${className}`} style={{ width: `${w}%` }} />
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
      className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-sm text-xl leading-none text-muted transition-all duration-200 hover:rotate-90 hover:bg-accent-soft hover:text-accent"
    >
      ×
    </button>
  );
}
