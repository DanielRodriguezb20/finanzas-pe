import { useEffect, useRef, useState } from "react";
import { gsap, ScrollTrigger, useGSAP } from "./motion";
import { Ahorros } from "./pages/Ahorros";
import { Deudas } from "./pages/Deudas";
import { Gastos } from "./pages/Gastos";
import { Perfil } from "./pages/Perfil";
import { Presupuesto } from "./pages/Presupuesto";
import { Resumen } from "./pages/Resumen";
import { useBudget, StoreProvider } from "./store";
import { todayIso } from "./shared/format";
import { fetchMarketRate } from "./shared/rate";

const PAGES = [
  { id: "resumen", label: "Resumen", num: "01" },
  { id: "presupuesto", label: "Presupuesto", num: "02" },
  { id: "gastos", label: "Gastos", num: "03" },
  { id: "deudas", label: "Deudas", num: "04" },
  { id: "ahorros", label: "Ahorros", num: "05" },
  { id: "perfil", label: "Perfil", num: "06" },
] as const;

type PageId = (typeof PAGES)[number]["id"];
const IDS: PageId[] = PAGES.map((p) => p.id);

function readHash(): PageId {
  const h = window.location.hash.replace(/^#\/?/, "") as PageId;
  return IDS.includes(h) ? h : "resumen";
}

function Brand() {
  return (
    <div>
      <p className="kicker">Edición personal · Perú</p>
      <p className="mt-2 font-display text-[30px] leading-none tracking-[-0.02em]">
        DeUna<span className="text-accent">.</span>
      </p>
      <p className="mt-2 text-xs leading-snug text-muted">Soles y dólares, en orden.</p>
    </div>
  );
}

function SideNav({ page }: { page: PageId }) {
  return (
    <nav aria-label="Secciones" className="mt-12 flex flex-col gap-1">
      {PAGES.map((p) => {
        const active = p.id === page;
        return (
          <a
            key={p.id}
            href={`#${p.id}`}
            aria-current={active ? "page" : undefined}
            className={`group flex items-baseline gap-3 rounded-sm px-3 py-2.5 text-[15px] transition-all duration-300 ${
              active
                ? "bg-wine font-medium text-paper shadow-[3px_3px_0_#d9a3ad]"
                : "text-muted hover:translate-x-1 hover:text-ink"
            }`}
          >
            <span className={`num text-[10px] tracking-[0.14em] ${active ? "text-accent-soft" : "text-muted/70"}`}>{p.num}</span>
            <span>{p.label}</span>
            {active && <span className="ml-auto h-1.5 w-1.5 self-center rounded-full bg-accent-soft" aria-hidden="true" />}
          </a>
        );
      })}
    </nav>
  );
}

function BottomNav({ page }: { page: PageId }) {
  return (
    <nav
      aria-label="Secciones"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <div className="grid grid-cols-6">
        {PAGES.map((p) => {
          const active = p.id === page;
          return (
            <a
              key={p.id}
              href={`#${p.id}`}
              aria-current={active ? "page" : undefined}
              className={`flex flex-col items-center gap-1.5 py-2.5 text-[10px] whitespace-nowrap transition-colors duration-300 ${active ? "font-semibold text-ink" : "text-muted"}`}
            >
              <span className={`h-0.5 rounded-full transition-all duration-300 ${active ? "w-5 bg-accent" : "w-1.5 bg-line"}`} aria-hidden="true" />
              {p.label}
            </a>
          );
        })}
      </div>
    </nav>
  );
}

function CurrentPage({ page }: { page: PageId }) {
  switch (page) {
    case "presupuesto":
      return <Presupuesto />;
    case "gastos":
      return <Gastos />;
    case "deudas":
      return <Deudas />;
    case "ahorros":
      return <Ahorros />;
    case "perfil":
      return <Perfil />;
    default:
      return <Resumen />;
  }
}

/** Actualiza el tipo de cambio una vez al día con la referencia de mercado; si falla, queda el último bueno. */
function useAutoRate() {
  const { budget, update } = useBudget();
  const busy = useRef(false);
  useEffect(() => {
    const today = todayIso();
    if (budget.rateMeta.date === today || busy.current) return;
    if (typeof navigator !== "undefined" && navigator.onLine === false) return;
    busy.current = true;
    fetchMarketRate()
      .then((r) => {
        update((prev) =>
          prev.rateMeta.date === today ? prev : { ...prev, exchangeRate: r.rate, rateMeta: { source: "mercado", date: today } },
        );
      })
      .catch(() => {
        // Sin red o proveedor caído: se conserva el último tipo de cambio guardado.
      })
      .finally(() => {
        busy.current = false;
      });
  }, [budget.rateMeta.date, update]);
}

function Shell() {
  const [page, setPage] = useState<PageId>(readHash);
  const mainRef = useRef<HTMLElement>(null);
  useAutoRate();

  useEffect(() => {
    const onHash = () => {
      setPage(readHash());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  // Entrada de página, cabecera y tarjetas al hacer scroll (GSAP + ScrollTrigger).
  useGSAP(
    () => {
      const root = mainRef.current;
      if (!root) return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const shell = root.querySelector(".page-shell");
        if (shell) {
          gsap.fromTo(
            shell,
            { y: 12, autoAlpha: 0 },
            { y: 0, autoAlpha: 1, duration: 0.5, ease: "power3.out", clearProps: "transform,opacity,visibility" },
          );
        }

        const head = root.querySelector(".page-head");
        if (head) {
          const tl = gsap.timeline({ delay: 0.06, defaults: { ease: "power3.out" } });
          const rule = head.querySelector(".ph-rule");
          if (rule) tl.fromTo(rule, { scaleX: 0 }, { scaleX: 1, duration: 0.7, transformOrigin: "left center" });
          tl.fromTo(
            head.querySelectorAll(".ph-kicker, .ph-title, .ph-lead"),
            { y: 18, autoAlpha: 0 },
            { y: 0, autoAlpha: 1, duration: 0.6, stagger: 0.08, clearProps: "transform,opacity,visibility" },
            0.05,
          ).fromTo(
            head.querySelectorAll(".ph-num"),
            { x: 26, autoAlpha: 0 },
            { x: 0, autoAlpha: 1, duration: 0.8, clearProps: "transform,opacity,visibility" },
            0.1,
          );
        }

        const seen = new WeakSet<Element>();
        const triggers: ScrollTrigger[] = [];
        let count = 0;
        let added = false;

        function scan() {
          if (!root) return;
          root.querySelectorAll<HTMLElement>(".card:not(.no-reveal)").forEach((el) => {
            if (seen.has(el)) return;
            seen.add(el);
            added = true;
            const r = el.getBoundingClientRect();
            if (r.top < window.innerHeight * 0.94 && r.bottom > 0) {
              const delay = (count++ % 4) * 0.07;
              gsap.fromTo(
                el,
                { y: 22, autoAlpha: 0 },
                { y: 0, autoAlpha: 1, duration: 0.7, delay, ease: "power3.out", clearProps: "transform,opacity,visibility" },
              );
            } else {
              gsap.set(el, { y: 24, autoAlpha: 0 });
              triggers.push(
                ScrollTrigger.create({
                  trigger: el,
                  start: "top 92%",
                  once: true,
                  onEnter: () =>
                    gsap.to(el, {
                      y: 0,
                      autoAlpha: 1,
                      duration: 0.7,
                      ease: "power3.out",
                      clearProps: "transform,opacity,visibility",
                    }),
                }),
              );
            }
          });
          if (added) {
            added = false;
            ScrollTrigger.refresh();
          }
        }

        scan();
        const mo = new MutationObserver(scan);
        mo.observe(root, { childList: true, subtree: true });
        return () => {
          mo.disconnect();
          triggers.forEach((t) => t.kill());
        };
      });
    },
    { dependencies: [page], scope: mainRef, revertOnUpdate: true },
  );

  return (
    <div className="min-h-dvh">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:text-paper"
      >
        Saltar al contenido
      </a>

      <div className="md:grid md:grid-cols-[248px_minmax(0,1fr)]">
        <aside className="hidden border-r border-line px-7 py-9 md:sticky md:top-0 md:flex md:h-dvh md:flex-col">
          <Brand />
          <SideNav page={page} />
          <div className="mt-auto pt-8">
            <p className="kicker">S/ · US$</p>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              Tus datos viven solo en este navegador. Exporta un respaldo en <a className="link" href="#perfil">Perfil</a>.
            </p>
          </div>
        </aside>

        <div className="min-w-0">
          <header className="flex items-center justify-between border-b border-line px-5 py-4 md:hidden">
            <Brand />
            <span className="kicker">S/ · US$</span>
          </header>

          <main ref={mainRef} id="contenido" className="mx-auto w-full max-w-5xl px-5 pt-8 pb-28 md:px-10 md:pt-12 md:pb-16">
            <div key={page} className="page-shell">
              <CurrentPage page={page} />
            </div>
          </main>
        </div>
      </div>

      <BottomNav page={page} />
    </div>
  );
}

export function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  );
}
