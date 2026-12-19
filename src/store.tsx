import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { emptyBudget, parseBudget, type Budget } from "./shared/types";

/** Clave histórica: se mantiene para no perder los datos ya guardados en el navegador. */
const STORAGE_KEY = "finanzas-pe:v1";

function loadBudget(): Budget {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? parseBudget(JSON.parse(raw)) : emptyBudget();
  } catch {
    return emptyBudget();
  }
}

interface StoreCtx {
  budget: Budget;
  update: (fn: (b: Budget) => Budget) => void;
  replace: (b: Budget) => void;
  reset: () => void;
}

const Ctx = createContext<StoreCtx | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [budget, setBudget] = useState<Budget>(loadBudget);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(budget));
    } catch {
      // Sin almacenamiento (modo privado/cuota): la app sigue funcionando en memoria.
    }
  }, [budget]);

  const update = useCallback((fn: (b: Budget) => Budget) => setBudget(fn), []);
  const replace = useCallback((b: Budget) => setBudget(b), []);
  const reset = useCallback(() => setBudget(emptyBudget()), []);

  return <Ctx.Provider value={{ budget, update, replace, reset }}>{children}</Ctx.Provider>;
}

export function useBudget(): StoreCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useBudget debe usarse dentro de <StoreProvider>");
  return ctx;
}
