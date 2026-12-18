# Design — Finanzas (dirección «Revista financiera»)

Documento vivo de la dirección visual. Cualquier pantalla o componente nuevo debe caber aquí; si no cabe, primero se discute.

## Concepto

Una **revista de finanzas personales**: fondo claro y frío, tinta negra, un solo acento profundo (vino tinto), titulares grandes con serif editorial y mucho aire. Se siente más una publicación impresa que una app fintech. Nada de azul corporativo, degradados morados, tarjetas flotantes con sombras ni emojis decorativos.

Referencias de sensación: suplemento económico de periódico, revista de diseño, recibo bien impreso — nunca una plantilla de dashboard.

## Paleta

| Token | Hex | Uso |
|---|---|---|
| `paper` | `#f2f1ec` | Fondo general (papel hueso frío) |
| `surface` | `#ffffff` | Tarjetas y campos |
| `ink` | `#161513` | Texto principal, líneas fuertes, botón primario |
| `muted` | `#6f6c63` | Texto secundario, etiquetas |
| `line` | `#ddd9cf` | Bordes y divisores |
| `accent` | `#8c1d2f` | Acento único: déficit, deuda, alertas, enlaces, foco |
| `accent-soft` | `#f3e3e5` | Fondo de hover/píldora del acento |
| `positive` | `#1f5a3d` | Solo metas cumplidas y barra de ahorro |

Reglas de color:
- Un solo acento fuerte por pantalla. El verde solo aparece cuando algo está cumplido o es ahorro.
- El acento marca problemas o foco (`gastado > presupuesto`, déficit, interés), no decora.
- Sin sombras: la jerarquía se logra con borde, espacio y tipografía.

## Tipografía

| Rol | Fuente | Detalle |
|---|---|---|
| Display / titulares / cifras grandes | **Fraunces** (variable, 300–700) | `tracking` negativo (-0.02 a -0.03 em), peso normal/medio; itálica solo si se justifica |
| UI y cuerpo | **Inter** (400/500/600) | 15 px base, line-height relajado en párrafos |
| Cifras y fechas | Inter con `font-variant-numeric: tabular-nums` | clase `.num`; nunca números proporcionales en tablas o listas |

- Las etiquetas pequeñas son **versalitas espaciadas**: 11 px, semibold, `tracking` 0.14–0.2 em, color `muted`. Se usan como kicker editorial (`Capítulo 03`, `Resumen · diciembre de 2026`).
- El nombre de la marca lleva un punto vino tinto: `Finanzas.`.
- No se añaden fontsource locales en el MVP: las fuentes se cargan de Google Fonts. Si la app debe funcionar offline, se autoalojan.

## Layout

- **Escritorio (≥ md):** barra lateral fija de 248 px con marca, índice numerado (01–06) y nota de datos locales; contenido centrado con ancho máximo ~1024 px. La barra lateral tiene borde derecho de 1 px y no lleva fondo distinto al papel.
- **Móvil:** cabecera compacta con marca y pie de navegación fijo con las 6 secciones. El contenido reserva espacio inferior para no quedar tapado.
- Cada página abre con una **línea negra de 2 px**, kicker, titular serif grande y una entradilla de una o dos líneas.
- Rejillas: 4 columnas de estadísticas en escritorio, 2 en tableta, 1 en móvil; bloques de formulario + lista en `360px / 1fr`.
- Radios pequeños (`rounded-sm`, ~2 px). Sin esquinas de píldora ni tarjetas anidadas.

## Componentes

- **Card**: fondo blanco, borde `line`, padding 20–24 px; cabecera opcional con kicker + título serif + acción a la derecha.
- **Stat**: kicker, cifra grande serif tabular, nota de una línea. Variante `accent` para cifras en déficit.
- **Metric**: etiqueta pequeña en versalitas, valor tabular; se usa dentro de tarjetas.
- **Bar**: pista de 6 px `line/70` y relleno redondeado. Colores permitidos: `ink` (normal), `accent` (excedido/en riesgo), `positive` (meta cumplida), `muted/40` (sin presupuesto).
- **Botones**:
  - primario: fondo `ink`, texto `paper` (guardar/agregar principal);
  - fantasma: borde `line`, texto `ink`, hover borde `ink` (acciones secundarias);
  - quitar: solo icono `×`, hover `accent-soft`;
  - borrado total: texto `accent`, sin relleno, con confirmación.
  - Deshabilitado: opacidad 40 % y cursor bloqueado.
- **Campos**: borde `line`, foco borde `ink`; etiqueta en versalitas arriba; selects compactos en filas usan `.select-sm`.
- **Empty**: recuadro discontinuo con una frase útil y, si aplica, un enlace a la pantalla que lo resuelve.
- **Tag**: píldora pequeña en versalitas para moneda (`S/`, `US$`) o estado.

## Movimiento

- Entrada de página: `rise` de 0.4 s (opacidad + 10 px hacia arriba), una sola vez por cambio de sección.
- Hover/foco: transiciones de color de 150 ms; barras animan su ancho en 500 ms.
- Nada de parallax, rebotes, loaders giratorios ni auto-animaciones.
- Todo el movimiento se anula con `prefers-reduced-motion: reduce`.

## Voz y microcopy

- Español peruano, cercano y directo; tuteo («Registra tu gasto», «Tu dinero, en claro»). Sin jerga financiera innecesaria ni signos de admiración.
- Los números siempre en soles (`S/`) salvo que el campo indique otra moneda; los dólares se convierten con el tipo de cambio de Perfil y se muestra la equivalencia cuando aporta.
- Los estados vacíos orientan, no regañan. Los errores dicen qué pasó y cómo arreglarlo.

## Accesibilidad

- Contraste mínimo AA sobre `paper` y `surface`; `muted` solo para texto secundario (no crítico).
- Todo control tiene etiqueta visible o `aria-label`; los botones de icono incluyen texto accesible (`Quitar …`).
- Foco visible con contorno `accent` de 2 px y offset de 2 px.
- Enlace «Saltar al contenido» al inicio; navegación con `aria-current="page"`.
- Objetivos táctiles de al menos 36 px de alto; el botón de quitar mide 36×36.
- Sin dependencia del color únicamente: los excesos llevan también texto/porcentaje.

## No hacer

- No copiar la estética de `finanzas` (otro proyecto) ni plantillas de banco digital.
- No añadir tema oscuro, múltiples acentos configurables ni animaciones decorativas sin pedirlo.
- No mostrar gráficos que no salgan de los datos reales del presupuesto; nada de cifras de ejemplo.
- No introducir componentes con sombra, degradado o radio grande.
