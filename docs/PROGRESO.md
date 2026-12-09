# Progreso del proyecto SporixData

| Fase | Estado | Fecha de cierre |
| --- | --- | --- |
| 0 — Base del proyecto | Cerrada | 2026-12-08 |
| 1 — Motor del dominio (piso) | Cerrada | 2026-12-08 |
| 2 — Plantilla, partido nuevo y guardado local | Cerrada | 2026-12-08 |
| 3 — Pantalla de registro | Cerrada | 2026-12-09 |
| 4 — Reportes y descargas | Cerrada | 2026-12-09 |
| 5 — Voleibol de playa | Cerrada | 2026-12-09 |
| 6 — Pulido y lanzamiento | Publicada (falta la prueba con un usuario nuevo) | |

## Bitácora

<!-- Claude Code agrega aquí una entrada al cerrar cada fase: fecha, qué se hizo, decisiones, pendientes. -->

### 2026-12-08 — Fase 0: Base del proyecto

**Qué se hizo**
- Proyecto Vite 8 + React 19 + TypeScript (strict, `noUncheckedIndexedAccess`, alias `@/` → `src/`), configurado a mano en la raíz sin tocar `CLAUDE.md`, `docs/` ni `public/`.
- ESLint 10 (typescript-eslint strict, react-hooks) + Prettier. En `src/domain/**`: `no-restricted-imports` (react, react-dom, zustand, `@/storage`, `@/store`, `@/features`, `@/export`, y también `@/components`, `@/lib`, `@/app`) y `no-restricted-globals` (window, document, navigator, localStorage, fetch…).
- Vitest 5 + Testing Library + jsdom; cobertura v8 con umbral 95 % de líneas y ramas solo en `src/domain/**`. Tailwind 4 (plugin de Vite). fast-check, Recharts y Playwright instalados.
- HashRouter (react-router 8) con las 6 rutas de `docs/03` como páginas vacías con su título; rutas desconocidas redirigen a Inicio.
- Layout con barra superior: logo (`logo.svg` → `logo.png` → solo texto) + "SporixData". Título de pestaña "<Pantalla> · SporixData", favicon `public/logo.png`.
- Scripts de `CLAUDE.md`, `.github/workflows/ci.yml` (`npm ci && npm run check && npm run build`), estructura de carpetas de `docs/02` (carpetas vacías con `.gitkeep`), `playwright.config.ts` (1280×800 y 390×844) con una prueba de humo.

**Criterios de aceptación**
- `npm run check` y `npm run build` pasan: ejecutados, 0 errores, 0 advertencias, 8 pruebas en verde.
- Todas las rutas muestran su título y el logo: prueba `src/app/AppRoutes.test.tsx` + revisión en el navegador a 1024 px y 390 px (el logo carga en las 6 rutas).
- Importar `react` en `src/domain` hace fallar el lint: se creó un archivo de prueba con imports de react, zustand, `@/storage` y uso de `window`; `eslint` dio 4 errores; archivo borrado y `npm run lint` vuelve a pasar.

**Pendientes**
- `npm run test:e2e` no se ejecutó: falta `npx playwright install chromium` (se usa en la Fase 6).
- La cobertura de `src/domain` muestra "0/0" hasta que exista código de dominio (Fase 1).

### 2026-12-08 — Fase 1: Motor del dominio para piso

**Qué se hizo**
- `types.ts` (tal cual `docs/02` §2, más el alias `ActionEvent`), `constants.ts` (fundamentos, evaluaciones permitidas, tipos por fundamento, etiquetas, `MAX_SUBS_PER_SET`, formatos de piso y playa) y `assertNever.ts`.
- `rules/common.ts` (`opp`, `pointFor`, `pointTypeFor`, `setTarget`, `isSetOver`) y `rules/indoor.ts` (`rotate`, `rotationOf`, `previousRotation`, `replaceAt`, `isValidLineup`).
- `replay.ts` para piso: puntos, rallies, sideout y rotación, sacador, líbero (entrada, salida, salida automática en P4), cambios, armador rastreado, correcciones de marcador y alineación, tiempos, sets, partido, fases K1/K2 y diagnósticos.
- `codeParser.ts` (`parseCode(text, match)`) y `suggestions.ts` (`suggestNext(state, match)`), en piso.
- Pruebas en `src/domain/__tests__/`: `helpers.ts` (`buildIndoorMatch` y fábricas), `fixtures.ts` (E10), escenarios E1–E12, diagnósticos, reglas, sugerencias, parser, 5 propiedades con fast-check y rendimiento. 125 pruebas del dominio; corren en entorno `node`.

**Criterios de aceptación**
- E1 a E12 pasan con los valores exactos: `scenarios.indoor.test.ts`, `scenarios.e10-e12.test.ts` y `codeParser.test.ts`. De E10 se comprueban aquí los datos que da `replay` (estado final, evolución, tabla de rallies, fases, origen de los puntos, sideout y break por rotación). Los indicadores de reporte de E10 (eficiencias, kill %, balance) y "errores de n4" de E4 se prueban en la Fase 4 con `domain/reports`.
- Cobertura de `src/domain` ≥ 95 %: `npm run coverage` da 98,3 % de líneas y 96,45 % de ramas (umbral configurado en Vitest).
- `replay` no usa `Date`, `Math.random` ni APIs del navegador: búsqueda en `src/domain` sin coincidencias, más la regla de ESLint de la Fase 0. La prueba de rendimiento da menos de 20 ms con 1.000 eventos (mediana de 5 ejecuciones).

**Pendientes**
- Playa en `replay`, `suggestions` y `codeParser`: Fase 5. Por ahora `replay` lanza un error con un partido de playa.

### 2026-12-08 — Fase 2: Plantilla, partido nuevo y guardado local

**Qué se hizo**
- `lib/`: `uuid.ts` y `localDate.ts` (fecha local `YYYY-MM-DD` y `nowIso`).
- `storage/`: `safeStorage.ts` (lectura y escritura con `try/catch`; nunca lanza), `rosterStorage.ts` y `matchStorage.ts`. Ambos validan todo lo que leen (cada jugador y cada tipo de evento; partido con `schemaVersion` 1).
- `store/`:
  - `rosterStore`: alta, edición y baja, con número único de 0 a 99 y nombre obligatorio.
  - `matchStore`: crea el partido con una copia de la plantilla; agrega, edita y borra eventos; deshace y rehace. El estado se recalcula con `replay` solo cuando cambian los eventos, y el partido se guarda tras cada cambio.
- Pantallas:
  - **Inicio:** resumen del partido guardado, "Continuar partido", "Nuevo partido" y "Plantilla".
  - **Plantilla:** tabla con edición en línea, y confirmación al quitar un jugador.
  - **Nuevo partido:** solo piso, con rival, fecha, competencia y sets a 25 o 21.
  - **Inicio de set de piso:** cancha P4 P3 P2 / P5 P6 P1 con un selector por posición, armador, líbero y quién saca.
  - **Registro:** por ahora muestra solo el marcador del set; la pantalla completa es de la Fase 3.
- Componentes `Button`, `Notice`, `ConfirmDialog` y `Field`. Los avisos de datos no recuperados o no guardados están en el layout, así que se ven en todas las pantallas.
- Pruebas: storage (20), stores (14) y flujo de componentes (8). En total hay 175 pruebas en verde.

**Criterios de aceptación**
- **Plantilla → partido → alineación del set 1 → registro:** la prueba `features/phase2.flow.test.tsx` y una revisión manual en el navegador a 1024 px recorren todo el camino por la interfaz.
- **Recargas y JSON corrupto:**
  - La misma prueba simula recargas (vuelve a leer `localStorage`) en el inicio de set y en el registro. En el navegador recargué con F5 en el inicio de set y en el registro, y todo seguía ahí.
  - Con un JSON corrupto, la app no se rompe y muestra "No se pudo recuperar el partido anterior". El partido corrupto se descarta, así que en la siguiente recarga ya no hay aviso. Lo comprobé en la prueba y en el navegador.
- **Confirmación al crear un partido con otro guardado:** sale el diálogo "Se borrará el partido actual. ¿Ya descargaste el reporte?" con "Cancelar" y "Borrar y crear". Lo comprobé en la prueba y en el navegador a 390 px.

**Validación humana sugerida**
- Cargar la plantilla real y armar un set en la tablet. Revisar si el selector por posición es cómodo, o si se prefiere tocar la posición y luego el jugador.

**Pendientes**
- A 390 px los selectores de la cancha quedan angostos; el ajuste para celular es de la Fase 6.

### 2026-12-09 — Fase 3: Pantalla de registro (falta la validación humana)

**Qué se hizo**
- Pestañas Registro · Estadísticas · Mapas en la barra superior (solo con un partido abierto). Estadísticas y Mapas son marcadores de posición hasta la Fase 4.
- **Registro** (`features/scouting/`):
  - Marcador, sets, rotación, tiempos y cambios. Debajo, la franja "Último punto".
  - Cancha completa en horizontal con los 6 jugadores en su posición. Se marcan el sacador y el líbero, y está el botón "Jugador desconocido".
  - Botones de fundamento con su tipo opcional, y 6 botones de evaluación cuyas etiquetas cambian según el fundamento. Las evaluaciones no permitidas se deshabilitan.
  - Sugerencia automática del siguiente jugador y fundamento (`suggestNext`). Si se activa "Pedir zonas", después de un saque o un ataque se pide la zona de inicio y la de fin, cada una con "Omitir".
  - Código rápido con vista previa en vivo; Enter lo registra y un error se muestra en rojo. Atajos: F2 (error rival), F3 (punto rival), Ctrl+Z, Ctrl+Shift+Z y Esc.
  - Panel de eventos del set actual, el más nuevo arriba. Tocar un evento abre el editor para editarlo o borrarlo.
  - Barra de acciones:
    - "Error rival" y "Punto rival", con un menú para elegir ataque, saque, bloqueo u otro.
    - Deshacer y Rehacer.
    - Diálogos de Cambio, Líbero y Tiempo.
    - Menú "Más": corregir marcador, corregir alineación o saque, cambiar armador, cerrar set (pide confirmación).
  - Al cerrarse un set, un panel muestra el resultado con "Iniciar set N+1", "Ver estadísticas" y "Deshacer el último punto". Al terminar el partido muestra "Ver reporte".
  - Los avisos de diagnóstico son discretos; los errores se destacan. Wake Lock mientras hay un set en juego.
- **Celular solo en horizontal** (decisión del usuario del 2026-12-09, pasada a `docs/03`, `docs/02`, `docs/04` y `CLAUDE.md`):
  - En vertical se muestra a pantalla completa "Gira el teléfono".
  - En horizontal con poca altura (≤ 520 px) el registro usa un diseño compacto: la cancha y el marcador a la izquierda; los botones a la derecha, todos de 48 px. El código rápido y los eventos se abren con el botón "Eventos".
- Pruebas: `features/scouting/scouting.test.tsx` (15). En total hay 191 pruebas en verde. Cobertura del dominio: 98,3 % de líneas y 96,45 % de ramas.

**Criterios de aceptación**
- **E2, E4 y E10 desde la interfaz:** las pruebas tocan los botones y verifican el marcador, la rotación, la alineación y el tipo de cada punto.
  - E2: 1–0, rotación P6.
  - E4: 0–1, bloqueo del rival.
  - E10: 4–4, rotación P5, alineación [n3, n4, n5, n6, n1, n2], sin diagnósticos.
- **3 toques o menos:** en E10 ninguna acción pasó de 3 toques, y gracias a la sugerencia 8 o más se hicieron con 1 solo toque.
- **Deshacer 10 y rehacer 10:** se vuelve exactamente al mismo estado. Lo verifica una prueba.
- **Validación humana:** confirmada por el usuario el 2026-12-09 (set real registrado desde un video; el marcador coincide).

**Revisión en el navegador**
- 1280×800 y 1024×768: todo cabe en pantalla sin desplazarse. Registré a toques un rally completo (saque, defensa, armado y ataque punto).
- 844×390 (celular horizontal): diseño compacto sin desplazamiento, y el panel "Eventos" funciona.
- 390×844 (vertical): aparece el aviso de girar.

**Pendientes**
- La validación humana de arriba, y ajustar según los comentarios del usuario antes de cerrar la fase.

### 2026-12-09 — Fase 4: Reportes y descargas (falta comprobar el CSV en Excel)

Se empezó con la Fase 3 todavía en validación humana, por decisión del usuario (pidió `/fase 4`).

**Qué se hizo**
- `domain/reports/` (puro, con pruebas):
  - `format`: `ratio`, porcentaje sin decimales y eficiencia con 2 decimales y coma; `—` si el total es 0.
  - `filter`: filtros por set y por rotación al inicio del rally.
  - `counts`, `playerStats`: indicadores por jugador y fila del equipo.
  - `teamStats`: sideout y break (también por rotación), origen de los puntos, marcador por set.
  - `attackStats`: ataque por fase K1/K2, ataque K1 según la recepción, distribución del armador por zona, por fase y por rotación.
  - `maps`: calor por zona de destino y flechas inicio → fin.
  - `progression`: marcador después de cada rally.
- **Estadísticas** (`#/partido/reporte`):
  - Arriba, 4 tarjetas: recepción positiva, eficiencia de ataque, eficiencia de saque y errores. Filtros de set y rotación.
  - Secciones: marcador por set con sideout y break; origen de los puntos; rotaciones; jugadores (tabla ordenable con fila "Equipo"); ataque por fase; ataque K1 según la recepción; distribución del armador; evolución del marcador (Recharts, una gráfica por set).
  - Cada indicador tiene un "?" con su fórmula.
- **Mapas** (`#/partido/mapas`): cancha horizontal en SVG con el calor por zona de destino en la cancha rival y flechas desde la zona de inicio. Filtros de set, fundamento (Ataque o Saque) y jugador. Al lado, la distribución del armador con barras.
- **Salidas:**
  - "Imprimir / PDF" usa `window.print()`. La hoja es A4 horizontal, lleva el encabezado con el logo, el partido y los filtros, y oculta la barra y los botones.
  - "Descargar CSV" sigue `docs/02` §5: BOM, `;`, CRLF, una fila por acción y filas `PUNTO_RIVAL` y `ERROR_RIVAL`. Se arma en `export/csv.ts` y se descarga con `lib/download.ts`.
- Pruebas: `reports.e10.test.ts` (13), `export/csv.test.ts` (6), `features/report/report.test.tsx` (6). En total hay 216 pruebas en verde. Cobertura de `domain/reports`: 100 % de líneas y 96,9 % de ramas.

**Criterios de aceptación**
- **Los números de E10 aparecen tal cual en la UI:**
  - Lo verifica `report.test.tsx`: tarjetas, sideout 2/3 (67 %), break 2/5 (40 %), rotaciones, filas de cada jugador y del equipo, origen de los puntos, K1/K2 y recepción.
  - También lo revisé en el navegador a 1280×800 cargando E10.
- **El PDF cabe en A4 horizontal sin cortar tablas:**
  - Generé el PDF de Estadísticas y el de Mapas con Edge sin interfaz (Playwright, `@page` A4 horizontal).
  - Estadísticas ocupa 2 hojas: en la primera van las tarjetas, el resumen y la tabla de jugadores completa; en la segunda, el ataque y la evolución. Mapas ocupa 1 hoja. Ninguna tabla queda cortada.
  - Falta que el usuario lo imprima desde su navegador.
- **El CSV abre bien en Excel en español:** confirmado por el usuario el 2026-12-09. Cómo se comprobó: Descargar el CSV desde Estadísticas, abrirlo con doble clic en Excel y revisar que las columnas se separen y que los acentos (p. ej. "Recepción", nombres con tilde) se vean bien.

**Revisión en el navegador**
- 1280×800: Estadísticas y Mapas con E10.
- 844×390: el reporte se desplaza en vertical y la tabla de jugadores tiene su propio desplazamiento horizontal.

**Pendientes**
- Comprobar el CSV en Excel y el PDF impreso desde el navegador.
- La compilación avisa que el paquete pasa de 500 kB por Recharts. Se puede cargar el reporte bajo demanda en la Fase 6.

### 2026-12-09 — Fase 5: Voleibol de playa (falta la validación humana)

Las Fases 3 y 4 siguen esperando la validación humana. El usuario pidió continuar.

**Qué se hizo**
- `rules/beach.ts`: valida el orden de saque y calcula los avisos tras cada punto (`SWITCH_SIDES` cada 7 puntos, o cada 5 en el set 3; `TECHNICAL_TIMEOUT` a los 21 en los sets 1 y 2).
- `replay` de playa:
  - Saque alterno según `servingOrder`, con `nextServerIndex`.
  - `rotation` es `null`.
  - Cambios, líbero y armador → `error` `INVALID_FOR_BEACH`.
  - `lineupCorrection` acepta `servingOrder` y `servingSide`.
  - Los sets van a 21 y el 3.º a 15, al mejor de 3.
- `suggestNext`: para el armado propone al compañero de quien recibió o defendió. `codeParser` ya decía "no está en la pareja".
- Reportes: `sideoutBreak` agrega `byServer` (break por sacador).
- Pantallas:
  - **Nuevo partido:** se elige Piso o Playa. En playa se eligen los 2 jugadores de la pareja; los sets van a 21.
  - **Inicio de set de playa:** quién saca primero en la pareja y qué equipo saca. Propone el orden del set anterior.
  - **Registro:**
    - La cancha muestra los 2 jugadores y el marcador dice quién saca.
    - No hay botones de Cambio ni Líbero. En "Más" no está "Cambiar armador", y "Corregir orden de saque" reemplaza a la corrección de alineación.
    - Aviso grande de cambio de cancha o tiempo técnico que se cierra con un toque.
  - **Estadísticas:** sección "Sacadores" con el break por sacador, en lugar de "Rotaciones", y sin filtro de rotación.
- Pruebas: `scenarios.beach.test.ts` (E13–E16, inicio de set, correcciones, sugerencias, código rápido y propiedades de playa con fast-check) y `features/beach.flow.test.tsx` (4). En total hay 234 pruebas en verde.

**Criterios de aceptación**
- **E13 a E16 pasan; E1 a E12 siguen pasando:** cumplido; `npm run check` está en verde. E13 también se registró a toques desde la interfaz (3–2, sacador n2).
- **Validación humana:** confirmada por el usuario el 2026-12-09 (set real de playa; el marcador coincide).

**Revisión en el navegador**
- 1024×768 y 844×390: registro de playa con 2 jugadores y aviso de cambio de cancha en 4–3.
- 1280×800: Estadísticas con la sección Sacadores.

**Pendientes**
- La validación humana.
- Si se recarga la página justo después de un punto con aviso, el aviso grande vuelve a salir, porque el cierre no se guarda.

### 2026-12-09 — Fase 6: Pulido y lanzamiento (falta publicar)

**Qué se hizo**
- **Celular solo en horizontal**, sin diseño vertical (el usuario lo confirmó otra vez el 2026-12-09). Se cambió la tarea 1 en `docs/04`.
- **Accesibilidad:**
  - Contraste AA en los botones de evaluación: `+` verde 700, `!` gris 600, `-` naranja 700, `/` morado 700 y `#` verde 900, todos con texto blanco.
  - Los números de zona de la cancha pasaron a gris 500.
  - Ya estaban hechos: el foco visible (contorno turquesa) y las etiquetas ARIA de los jugadores en cancha (número, nombre, posición, si saca, si es líbero), de las zonas y de las evaluaciones.
- **Rendimiento:** la gráfica (Recharts) se carga solo al abrir Estadísticas. Desaparece la advertencia de paquete de más de 500 kB: el código principal pesa 365 kB (112 kB comprimido).
- **E2E (Playwright)** en 1280×800 y 844×390 (celular horizontal):
  - `e2e/indoor.spec.ts`: plantilla → partido de piso a 3 sets → estadísticas, CSV y recarga.
  - `e2e/beach.spec.ts`: pareja → partido de playa a 2 sets con el aviso de cambio de cancha → sacadores.
  - En local las 6 pruebas pasan con el Edge instalado (`PW_CHANNEL=msedge`). En CI se instala Chromium y corre `npm run test:e2e`.
- **Guía de usuario:** `docs/GUIA-USUARIO.md` con el flujo, los códigos, las evaluaciones, el código rápido, los atajos y las salidas.
- **README:** uso, desarrollo y pasos para publicar en Cloudflare Pages.
- **Pedidos del usuario del 2026-12-09, después de la mejora visual:**
  - **Mapa de calor térmico:** cada acción es un punto difuminado y la densidad se tiñe de azul a amarillo, naranja y rojo. La intensidad es relativa a la zona con más acciones y solo se dibujan las 8 trayectorias más frecuentes, para que un partido completo (143 ataques) se siga leyendo.
  - **Apartado PDF** (`#/partido/pdf`): se eligen las secciones (estadísticas, mapa de ataque, mapa de saque, rendimiento por jugador) y el set. "Descargar PDF" genera el archivo `sporixdata-fecha-rival.pdf` con jsPDF (antes abría la impresión; ver Decisiones). Con un partido de 5 sets salen 12 páginas A4 horizontales.
  - **Sin CSV:** se quitó la descarga CSV (`export/csv.ts`, `lib/download.ts`); el reporte sale solo en PDF. Se actualizaron `docs/02`, `docs/03`, `docs/04` y `CLAUDE.md`.
  - **Apartado Jugadores** (`#/partido/jugadores`): rendimiento de cada jugador por set y en el partido, con la función de dominio `playerPerformance` y sus pruebas.
  - Tiempo máximo de las pruebas subido a 15 s: las pruebas de pantallas completas pasaban de 5 s cuando corren todas juntas.
- **Mejora visual** pedida por el usuario el 2026-12-09:
  - Colores del logo: azul marino `#011428`, azul `#0b74de`, celeste `#0aa6dc` y turquesa `#10d9c4`.
  - Degradado azul → turquesa en los botones principales, la línea bajo la cabecera y el texto "Data" del logo.
  - Portada con el logo, tarjetas con sombra azulada y marcador del registro en azul marino.
  - Cancha del registro rediseñada: celeste grisáceo con franjas, líneas azul marino, líneas de 3 m que siguen punteadas por fuera, red con malla y postes, jugadores en círculos blancos con halo celeste al seleccionarlos.
  - Mapa de calor como el de la imagen de referencia: fondo celeste, cancha color arena, manchas de calor difuminadas de rojo a amarillo y trayectorias curvas con degradado (rojo en ataque, azul en saque).

- **Nueva dirección de la demo (2026-12-09, pedido del usuario):** https://sporixdata.pages.dev, proyecto `sporixdata` de Cloudflare Pages (versión clásica, creada con `--force` por decisión del usuario, para que la dirección no lleve el subdominio de la cuenta). `wrangler.jsonc` pasa al formato de Pages y se publica con `npm run deploy`. La demo vieja en workers.dev queda sin uso.
- **Publicación (2026-12-09):** subida directa con `wrangler deploy` a la dirección antigua en workers.dev (Cloudflare Pages, ahora dentro de Workers; solo archivos estáticos de `dist/`). Wrangler intentó configurar el proyecto por su cuenta (plugin `@cloudflare/vite-plugin`, dependencias sin versión fija y el script `preview` cambiado); se deshizo y queda solo `wrangler.jsonc` mínimo, sin registros (`observability` apagado).

**Criterios de aceptación**
- **`npm run check` y `npm run test:e2e` en verde en la integración continua:**
  - En local los dos pasan: 234 pruebas y 6 E2E.
  - El repositorio todavía no tiene remoto en GitHub, así que la integración continua aún no ha corrido.
- **Un usuario nuevo registra un set sin ayuda: pendiente** (validación humana, con `docs/GUIA-USUARIO.md` a mano).

**Pendientes (los hace el usuario)**
- Subir el repositorio a GitHub y revisar que CI quede en verde.
- Conectar Cloudflare Pages con los pasos del README.
- Crear la etiqueta `v1.0.0`.

## Decisiones tomadas fuera de la especificación

<!-- Toda decisión que no esté en docs/01–05 se anota aquí y, si es permanente, se pasa al documento correspondiente. -->

- **Nombre de nuestro equipo (2026-12-09, pedido por el usuario):** campo opcional "Mi equipo" en Nuevo partido (`Match.teamName`), para cuando se juega con equipos distintos. Reemplaza "Nosotros" en marcador, cancha, reportes y PDF; vacío o ausente sigue diciendo "Nosotros". Propone el nombre del partido anterior.
- **PDF real con jsPDF (2026-12-09, aprobado por el usuario):** desde el ícono de inicio del iPhone `window.print()` no hace nada. El PDF se genera en la app con jsPDF 4.2.1 (fijada) y se comparte o descarga. Se quita la regla "sin librerías de PDF" de `docs/02` §5. También: botón "← Volver" en la barra superior en todas las pantallas salvo el inicio (sin barra del navegador no había cómo regresar).

- **TypeScript 6.0.3, no 7.x:** typescript-eslint 8.75 solo admite TypeScript `<6.1`. Revisar cuando typescript-eslint soporte TS 7.
- **`react-router` 8 en lugar de `react-router-dom`:** desde la v7 el paquete único es `react-router` y exporta `HashRouter`.
- **Logo:** `public/logo.png` es el isotipo "S" del logo original, convertido a PNG 512×512. Las imágenes originales se quitaron del repositorio.
- **Colores de marca** tomados del logo: azul marino `#011428`, azul `#1f7fe0`, turquesa `#10d9c4` (tokens `brand-*` en `src/index.css`).
- La regla de importación del dominio también bloquea `@/components`, `@/lib` y `@/app` (docs/02: "domain no importa nada fuera de sí mismo").
- **Fase 1, casos que la especificación no cubre** (aprobados por el usuario el 2026-12-08):
  - `setStart` con un set en juego → `error` `SET_IN_PROGRESS`, se ignora. `setStart` o `lineupCorrection` con un lineup que no tiene 6 ids distintos → `error` `INVALID_LINEUP`. Sin `setterId`, la rotación es `null`.
  - El número de set es el orden de los `setStart` aceptados; el campo `setNumber` del evento no se usa.
  - Un rally toma saque, sacador y rotación cuando ocurre su primer evento (acción o punto), no al cerrarse el anterior. Así un cambio o una corrección entre rallies se refleja en el rally siguiente.
  - `currentSet` es solo el set en juego (`null` entre sets). `rallies` incluye el rally abierto. Si un set se cierra con un rally abierto, ese rally queda con `winner null`.
  - `phase` y `receptionEvalBefore` se llenan solo en acciones A; en las demás son `null`.
  - Acción con evaluación o tipo no permitido → `error` (`INVALID_EVALUATION`, `INVALID_KIND`), se ignora. `scoreCorrection` con valores negativos o no enteros → `error` `INVALID_SCORE`.
  - `WRONG_SERVER` no se emite para el jugador desconocido (`playerId null`).
  - Cambio con un jugador que entra y ya está en cancha → `error` `PLAYER_ALREADY_ON_COURT`. `liberoIn` con un líbero ya en cancha → `LIBERO_ALREADY_ON_COURT`; si el reemplazado no está en cancha → `PLAYER_NOT_ON_COURT`. `liberoOut` sin ese líbero en cancha → `LIBERO_NOT_ON_COURT`. Si el líbero sale por un cambio o una corrección de alineación, se olvida el jugador recordado.
  - `SETTER_NOT_ON_COURT` y `LIBERO_SERVING` se emiten una vez cuando aparece la situación y otra vez solo si desaparece y vuelve a aparecer. `setterChange` a un jugador fuera de cancha siempre avisa.
  - `parseCode` recibe `(text, match)` sin el `state` de `docs/02`, porque no lo necesita. Con más de dos zonas da "Zona inválida".
- **Fase 2** (aprobadas por el usuario el 2026-12-08):
  - El nombre del rival es obligatorio. Un partido de piso exige al menos 6 jugadores en la plantilla. "Playa" aparece deshabilitada en Nuevo partido hasta la Fase 5.
  - Deshacer quita el último evento y lo pone en la pila de rehacer. Agregar, editar o borrar un evento vacía esa pila. La pila no se guarda: se pierde al recargar.
  - Un partido corrupto se descarta (se borra de `localStorage`). Una plantilla corrupta no se borra: se muestra "No se pudo recuperar la plantilla guardada" y se reemplaza al guardar la siguiente. Si falla una escritura, se avisa.
  - Inicio de set: propone la alineación, el armador y los líberos del set anterior. En el set 1 preselecciona los líberos por rol L y el armador por rol S al llenar la cancha. Quién saca se elige en cada set: no se propone.
  - "Continuar partido" lleva al registro si hay un set en juego, al inicio de set si falta iniciarlo y al reporte si el partido terminó.
  - Nombres de los roles en la interfaz: Armador, Punta, Central, Opuesto, Líbero y Universal.
- **Referencias visuales (2026-12-08):** el usuario compartió 3 imágenes (no se incluyen en el repositorio). Decisiones del usuario, ya pasadas a `docs/01`, `docs/03` y `docs/04`:
  - Cancha completa en horizontal en el registro.
  - 6 botones de evaluación (se mantiene `/`) con el estilo de la imagen.
  - Pestañas Registro · Estadísticas · Mapas, sin avatar ni menú de Equipos o Partidos.
  - Panel de eventos a la derecha.
  - Las zonas de la cancha rival se numeran desde su propio fondo.
  - Nueva ruta `#/partido/mapas`.
  - No se incluyen las alertas automáticas, los apuntes tácticos ni las comparaciones entre sets de las imágenes.
- **Fase 3** (aprobadas por el usuario el 2026-12-09):
  - Las zonas se piden solo para saque y ataque, y solo con "Pedir zonas" activado. El interruptor no se guarda.
  - El código rápido recibe el foco automático solo con puntero fino (teclado o ratón), para que en la tablet no se abra el teclado.
  - El fin de set es un panel en la página, no un diálogo modal.
  - El panel de eventos muestra solo el set actual.
  - Solo se editan acciones y puntos del rival; los demás eventos solo se pueden borrar.
  - PDF y CSV quedan para la Fase 4, como dice el plan.
  - Celular: el aviso de girar no bloquea la orientación, porque sin PWA no se puede.
- **Fase 4** (aprobadas por el usuario el 2026-12-09):
  - La tabla de jugadores muestra solo a quienes tienen acciones, ordenados por número. El jugador desconocido aparece como "Desconocido" al final. La fila "Equipo" suma todo, incluido el desconocido.
  - La tarjeta "Errores" es el total de errores del equipo según la fórmula de `docs/01` (sin las defensas falladas, que se muestran debajo).
  - El filtro de rotación usa la rotación al inicio del rally, tanto para las acciones como para sideout y break.
  - La distribución del armador cuenta todos los ataques (A) por su zona de inicio, no solo los que siguen a un armado.
  - En "Ataque K1 según la recepción", la fila "Sin recepción" aparece solo si hay ataques K1 sin recepción previa.
  - Mapas: el calor usa la zona de destino; una flecha necesita zona de inicio y de destino. El fundamento por defecto es Ataque. La "Distribución del armador" de Mapas sigue el filtro de set.
  - La evolución muestra una gráfica por set (o solo el set filtrado).
  - CSV: `saca` y `punto_para` dicen "nosotros" o "rival"; `sacador` es el número del jugador; en `PUNTO_RIVAL` la columna `tipo` dice cómo ganó el rival (ataque, saque, bloqueo, otro); `hora` es la hora local `HH:MM:SS`. El archivo se llama `sporixdata-AAAA-MM-DD-rival.csv`.
  - Las eficiencias negativas se escriben con el guion normal (`-0,25`).
- **Fase 5** (aprobadas por el usuario el 2026-12-09):
  - La pareja se elige en "Nuevo partido" y queda como `match.players`, como dice `docs/02`. El inicio de set solo fija el orden de saque y qué equipo saca. Hacen falta al menos 2 jugadores en la plantilla.
  - Un `setStart` de playa sin un orden de 2 jugadores distintos → `error` `INVALID_SERVING_ORDER` y el set no empieza. Lo mismo para una corrección con un orden inválido.
  - Corrección en playa: si pasamos a sacar, saca el siguiente del orden. Si ya sacábamos y el sacador sigue en la pareja, no cambia. Una `lineupCorrection` con `lineup` en playa → `error` `INVALID_FOR_BEACH`.
  - El punto que cierra el set no genera avisos de cambio de cancha ni de tiempo técnico.
  - Si en un mismo punto hay tiempo técnico y cambio de cancha, se avisa primero el tiempo técnico.
- **Fase 6:**
  - Celular solo en horizontal, también en la Fase 6 (decisión del usuario).
  - Las E2E usan en local el navegador instalado (`PW_CHANNEL`) para no descargar Chromium. En CI se usa el Chromium de Playwright.
