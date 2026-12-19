# Finanzas — soles y dólares, en orden

App web de finanzas personales pensada para Perú: presupuesto mensual, gastos reales, deudas y tarjetas, cuentas, metas de ahorro y bienes. **Local primero**: todo vive en el navegador (localStorage) y se puede respaldar/restaurar como JSON. No requiere cuenta, servidor ni pagos.

> Nombre de trabajo: `finanzas-pe`. La marca visible («Finanzas.») y el nombre del repo se pueden cambiar al final sin tocar datos.

## Qué incluye (MVP)

| Pantalla | Qué resuelve |
|---|---|
| **Resumen** | Patrimonio neto, ingreso neto, gastado vs. presupuestado, deuda e intereses estimados, regla 50/30/20, colchón de emergencia y gasto por grupo |
| **Presupuesto** | Ingreso mensual (fijo, extras, impuestos) y rubros en tres grupos: Esenciales, Ahorro y Lujos |
| **Gastos** | Registro de gastos por mes y rubro (o sin rubro), comparación contra el presupuesto por grupo |
| **Deudas y tarjetas** | Préstamos y tarjetas en S/ o US$, tasa anual, límite y uso, día de pago, abonos que reducen el saldo e interés mensual estimado |
| **Ahorros** | Cuentas separadas en «disponible» y «ahorro» (S/ o US$), metas con progreso y fecha, y bienes |
| **Perfil** | Nombre, tipo de ingreso, tipo de cambio manual (S/ por US$), exportar/importar respaldo y borrar todo |

Reglas de cálculo en `src/shared/calc.ts`, cubiertas por pruebas:

- Ingreso neto = fijo + extras − impuestos (nunca negativo).
- Todo se convierte a soles con el tipo de cambio de Perfil; los montos se muestran en su moneda original.
- Interés mensual estimado = saldo × tasa anual ÷ 12.
- Colchón de emergencia = cuentas de ahorro ÷ total de rubros esenciales (en meses).
- Regla 50/30/20: necesidades = Esenciales; deseos = Lujos; ahorro = rubros de Ahorro + lo no asignado del ingreso.

## Stack

- **React 19 + TypeScript + Vite** (sin router: navegación por hash `#resumen`, `#presupuesto`, …).
- **Tailwind CSS 4** con tokens propios; la dirección visual está en [`DESIGN.md`](DESIGN.md).
- **GSAP + @gsap/react** (`useGSAP`, `ScrollTrigger`) para timelines, contadores, barras, revelado al hacer scroll y cinta de cifras; respeta `prefers-reduced-motion` con `gsap.matchMedia`.
- **Vitest** para la lógica de dominio y el saneamiento de respaldos.
- **Persistencia:** un documento JSON en `localStorage` (`finanzas-pe:v1`). El store (`src/store.tsx`) expone `update`, `replace` y `reset`; conectar la nube luego es cambiar esa capa, no las pantallas.

## Empezar

Requisitos: Node 24 LTS y npm.

```bash
npm install
npm run dev       # http://localhost:5173
npm test          # 17 pruebas de cálculo, formato y parseo de respaldos
npm run lint
npm run build     # genera dist/
npm run preview   # sirve dist/ localmente
```

La app arranca **vacía** a propósito: el perfil se completa en Perfil y los rubros/ingresos en Presupuesto.

## Estructura

```
src/
  App.tsx                 shell responsive (barra lateral / navegación inferior) y rutas hash
  main.tsx                arranque de React
  store.tsx               StoreProvider + useBudget (carga, guardado, replace/reset)
  motion.ts               registro único de GSAP + useGSAP + ScrollTrigger
  styles.css              tokens Tailwind (@theme), componentes base y movimiento reducido
  ui.tsx                  PageHead, Card, Stat, Metric, Bar, Empty, Tag, NumInput, RemoveButton
  pages/
    Resumen.tsx           panel principal
    Presupuesto.tsx       ingreso y rubros
    Gastos.tsx            registro y comparación mensual
    Deudas.tsx            deudas, tarjetas y abonos
    Ahorros.tsx           cuentas, metas y bienes
    Perfil.tsx            perfil, tipo de cambio y respaldo
  shared/
    types.ts              modelo Budget, emptyBudget y parseBudget (saneamiento de JSON)
    calc.ts               lógica financiera pura
    format.ts             moneda es-PE, fechas y meses
    calc.test.ts          pruebas
.github/workflows/        despliegue a GitHub Pages
```

## Datos y respaldo

- Los datos se guardan automáticamente en el navegador cada vez que cambian. Si se limpian los datos del sitio, se pierden.
- **Perfil → Exportar respaldo** descarga `finanzas-respaldo-AAAA-MM-DD.json`; **Importar respaldo** lo restaura en este u otro navegador (reemplaza lo actual).
- La importación se valida y sanea (`parseBudget`): se descartan valores negativos, NaN, monedas o tipos desconocidos, fechas inválidas y pagos huérfanos; se rechaza cualquier archivo que no parezca un respaldo y los mayores a 1 MB.
- No hay datos personales en el servidor ni telemetría.

## Despliegue

Cada push a `main` ejecuta `.github/workflows/deploy.yml`: instala, corre pruebas, compila y publica `dist/` en **GitHub Pages** (Settings → Pages → Source: GitHub Actions). `vite.config.ts` usa `base: "./"`, así que funciona bajo `usuario.github.io/<repo>/` sin ajustes al renombrar el repo.

Para desplegar a mano: `npm run build` y publicar `dist/`. Para probar el build: `npm run preview`.

## Límites conocidos (MVP)

- **Un solo dispositivo a la vez:** no hay sincronización entre PC y celular; se pasa con el respaldo JSON.
- **Tipo de cambio manual** (por defecto 3.75). La API pública del BCRP responde JSON (`estadisticas.bcrp.gob.pe/estadisticas/series/api/PD04640PD/json?formato=json`), pero sin backend que la consuma y cachee se deja para la fase 2.
- **Deudas:** el abono reduce el saldo directamente; no se separa capital de intereses ni se simula cronograma de amortización. El interés mostrado es una estimación mensual.
- **Tarjetas:** una moneda por tarjeta (no bimoneada) y sin fecha de corte; solo día de pago y límite.
- **Nada de PWA/offline real:** sin service worker todavía; requiere cargar la página (las fuentes vienen de Google Fonts).
- **Idioma y moneda:** interfaz en español, base en soles con equivalentes en dólares; no hay selector de otros idiomas.
- **Sin tests de UI automatizados en el repo:** se verificó el flujo completo en navegador real (Chromium) durante el desarrollo; solo la lógica tiene pruebas automáticas.

## Siguientes pasos acordados

1. **Fase nube (opcional):** backend en Cloudflare Workers + D1 con un presupuesto por usuario, sesión/autenticación fuerte y sincronización; el store local pasa a ser caché/cola. Mantener el modo local como alternativa.
2. **Servidor MCP** para consultar y registrar movimientos desde un cliente de IA (como en el proyecto de referencia, pero con autorización real por usuario).
3. **Tipo de cambio BCRP automático** con caché y último valor bueno.
4. **Localizaciones Perú:** gratificaciones (jul/dic), CTS (may/nov), AFP/ONP, fechas de corte de tarjetas y cronograma de deudas.
5. **Pulido:** PWA offline con fuentes autoalojadas, pruebas de UI, nombre definitivo y dominio si aplica.
