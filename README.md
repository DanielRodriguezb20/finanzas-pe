# DeUna — soles y dólares, en orden

App web de finanzas personales pensada para Perú: presupuesto mensual, gastos reales, deudas y tarjetas, cuentas, metas de ahorro, bienes y una estimación de planilla (gratificación, CTS y descuento previsional). **Local primero**: todo vive en el navegador (localStorage) y se puede respaldar/restaurar como JSON. No requiere cuenta, servidor ni pagos. Instalable como PWA y funcional sin conexión tras la primera visita.

> Marca: **DeUna**. El repo y la URL de Pages conservan el slug `finanzas-pe`; la clave de localStorage (`finanzas-pe:v1`) también se mantiene para no perder datos existentes.

## Qué incluye (MVP)

| Pantalla | Qué resuelve |
|---|---|
| **Resumen** | Patrimonio neto, ingreso neto, gastado vs. presupuestado, deuda e intereses estimados, regla 50/30/20, colchón de emergencia y gasto por grupo |
| **Presupuesto** | Ingreso mensual (fijo, extras, impuestos), rubros en tres grupos (Esenciales, Ahorro y Lujos) y planilla Perú: descuento ONP/AFP, gratificación (jul/dic, con bono 9 %) y CTS (may/nov) |
| **Gastos** | Registro de gastos por mes y rubro (o sin rubro), comparación contra el presupuesto por grupo |
| **Deudas y tarjetas** | Préstamos y tarjetas en S/ o US$, tasa anual, límite y uso, día de pago y **día de corte**, abonos que reducen el saldo, interés mensual estimado y **cronograma** con pago mensual planeado (cuotas e interés total) |
| **Ahorros** | Cuentas separadas en «disponible» y «ahorro» (S/ o US$), metas con progreso y fecha, y bienes |
| **Perfil** | Nombre, tipo de ingreso, tipo de cambio (automático diario o manual), exportar/importar respaldo y borrar todo |

Reglas de cálculo en `src/shared/calc.ts`, cubiertas por pruebas:

- Ingreso neto = fijo + extras − impuestos (nunca negativo).
- Todo se convierte a soles con el tipo de cambio de Perfil; los montos se muestran en su moneda original.
- Interés mensual estimado = saldo × tasa anual ÷ 12 (misma convención en el cronograma).
- Colchón de emergencia = cuentas de ahorro ÷ total de rubros esenciales (en meses).
- Regla 50/30/20: necesidades = Esenciales; deseos = Lujos; ahorro = rubros de Ahorro + lo no asignado del ingreso.
- Planilla: ONP = 13 % del sueldo bruto; AFP = 10 % aporte + 1.37 % prima + comisión editable; gratificación = sueldo × meses/6 + bono extraordinario 9 %; CTS = (sueldo + 1/6 de gratificación) ÷ 12 × meses. Son estimaciones referenciales con el sueldo fijo.
- Cronograma: cuota fija; si la cuota no cubre el interés del mes o supera 360 meses, no se simula.
- Próximo corte/pago: siguiente fecha con ese día del mes (ajusta a 28/29/30/31 en meses cortos).

## Stack

- **React 19 + TypeScript + Vite** (sin router: navegación por hash `#resumen`, `#presupuesto`, …).
- **Tailwind CSS 4** con tokens propios; la dirección visual está en [`DESIGN.md`](DESIGN.md).
- **GSAP + @gsap/react** (`useGSAP`, `ScrollTrigger`) para timelines, contadores, barras, revelado al hacer scroll y cinta de cifras; respeta `prefers-reduced-motion` con `gsap.matchMedia`.
- **PWA sin dependencias:** `public/sw.js` cachea el app shell (red primero para navegación, caché primero para recursos), `public/manifest.webmanifest` e iconos PNG; fuentes Fraunces/Inter autoalojadas en `src/assets/fonts/` (woff2, subset latino).
- **Tipo de cambio:** referencia diaria de mercado (`open.er-api.com`, CORS abierto), caché en el documento y último valor bueno; editable a mano. El endpoint público del BCRP no envía CORS, así que se conectará desde el Worker en la fase nube.
- **Vitest** para la lógica de dominio, el parseo del tipo de cambio y el saneamiento de respaldos.
- **Persistencia:** un documento JSON en `localStorage` (`finanzas-pe:v1`, clave histórica). El store (`src/store.tsx`) expone `update`, `replace` y `reset`; conectar la nube luego es cambiar esa capa, no las pantallas.

## Empezar

Requisitos: Node 24 LTS y npm.

```bash
npm install
npm run dev       # http://localhost:5173
npm test          # 26 pruebas de cálculo, planilla, cronograma, tipo de cambio, formato y parseo
npm run lint
npm run build     # genera dist/ (incluye sw.js, manifest e iconos)
npm run preview   # sirve dist/ localmente (el service worker se registra en producción)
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
    calc.ts               lógica financiera pura (incluye planilla Perú y cronograma)
    format.ts             moneda es-PE, fechas, meses y próxima fecha de corte/pago
    rate.ts               tipo de cambio de mercado (fetch + parseo)
    calc.test.ts          pruebas de cálculo, formato y parseo
    rate.test.ts          pruebas del parseo de tipo de cambio
  assets/fonts/           Fraunces e Inter (woff2, subset latino)
public/
  sw.js                   service worker (app shell offline)
  manifest.webmanifest    manifiesto PWA
  favicon.svg, icon-*.png, apple-touch-icon.png
.github/workflows/        despliegue a GitHub Pages
```

## Datos y respaldo

- Los datos se guardan automáticamente en el navegador cada vez que cambian. Si se limpian los datos del sitio, se pierden.
- **Perfil → Exportar respaldo** descarga `deuna-respaldo-AAAA-MM-DD.json`; **Importar respaldo** lo restaura en este u otro navegador (reemplaza lo actual).
- La importación se valida y sanea (`parseBudget`): se descartan valores negativos, NaN, monedas o tipos desconocidos, fechas inválidas y pagos huérfanos; se rechaza cualquier archivo que no parezca un respaldo y los mayores a 1 MB.
- No hay datos personales en el servidor ni telemetría.

## Despliegue

Cada push a `main` ejecuta `.github/workflows/deploy.yml`: instala, corre pruebas, compila y publica `dist/` en **GitHub Pages** (Settings → Pages → Source: GitHub Actions). `vite.config.ts` usa `base: "./"`, así que funciona bajo `usuario.github.io/<repo>/` sin ajustes al renombrar el repo.

Para desplegar a mano: `npm run build` y publicar `dist/`. Para probar el build: `npm run preview`.

## Límites conocidos (MVP)

- **Un solo dispositivo a la vez:** no hay sincronización entre PC y celular; se pasa con el respaldo JSON.
- **Tipo de cambio:** se actualiza una vez al día con la referencia de mercado (`open.er-api.com`), no con el tipo oficial del BCRP: su API pública no envía cabeceras CORS y un sitio estático no puede leerla directo; se conectará desde el Worker en la fase nube. Si el proveedor falla o no hay red, se conserva el último valor bueno; se puede editar a mano.
- **Deudas:** el abono reduce el saldo directamente. El cronograma es una simulación con cuota fija e interés mensual = tasa anual ÷ 12 (no usa tasa efectiva mensual ni seguros/cargos del banco); sirve para comparar, no como estado de cuenta.
- **Planilla:** gratificación, CTS y descuento ONP/AFP son estimaciones referenciales con el sueldo fijo y meses del semestre; no calculan Renta de 5.ª, bonificaciones extraordinarias por EPS, ni topes de AFP.
- **Tarjetas:** una moneda por tarjeta (no bimoneada); día de pago y corte opcionales; sin estado de cuenta ni pago mínimo.
- **PWA:** el service worker cachea el app shell y los recursos visitados; la primera visita necesita conexión y la actualización de versión depende de recargar con red.
- **Idioma y moneda:** interfaz en español, base en soles con equivalentes en dólares; no hay selector de otros idiomas.
- **Sin tests de UI automatizados en el repo:** se verificó el flujo completo en navegador real (Chromium) durante el desarrollo; solo la lógica tiene pruebas automáticas.

## Siguientes pasos acordados

1. **Fase nube (opcional):** backend en Cloudflare Workers + D1 con un presupuesto por usuario, sesión/autenticación fuerte y sincronización; el store local pasa a ser caché/cola. Mantener el modo local como alternativa. Requiere cuenta de Cloudflare (`wrangler login`).
2. **Servidor MCP** para consultar y registrar movimientos desde un cliente de IA (como en el proyecto de referencia, pero con autorización real por usuario); va sobre la fase nube.
3. **Tipo de cambio BCRP automático** desde el Worker (con caché y último valor bueno), como fuente primaria sobre la referencia de mercado actual.
4. **Pulido:** pruebas de UI automatizadas con Playwright, dominio propio si aplica y renombrar el repo a `deuna` si se quiere alinear la URL.
