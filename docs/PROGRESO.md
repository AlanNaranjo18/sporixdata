# Progreso del proyecto SporixData

| Fase | Estado | Fecha de cierre |
| --- | --- | --- |
| 0 — Base del proyecto | Cerrada | 2026-12-08 |
| 1 — Motor del dominio (piso) | Cerrada | 2026-12-08 |
| 2 — Plantilla, partido nuevo y guardado local | Cerrada | 2026-12-08 |
| 3 — Pantalla de registro | Cerrada | 2026-12-09 |
| 4 — Reportes y descargas | Cerrada | 2026-12-09 |
| 5 — Voleibol de playa | Cerrada | 2026-12-09 |
| 6 — Pulido y lanzamiento | Cerrada | 2026-12-09 |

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

### 2026-12-09 — Fase 6: Pulido y lanzamiento

**Qué se hizo**
- **Celular solo en horizontal**, sin diseño vertical (el usuario lo confirmó otra vez el 2026-12-09). Se cambió la tarea 1 en `docs/04`.
- **Accesibilidad:**
  - Contraste AA en los botones de evaluación: `+` verde 700, `!` gris 600, `-` naranja 700, `/` morado 700 y `#` verde 900, todos con texto blanco.
  - Los números de zona de la cancha pasaron a gris 500.
  - Ya estaban hechos: el foco visible (contorno turquesa) y las etiquetas ARIA de los jugadores en cancha (número, nombre, posición, si saca, si es líbero), de las zonas y de las evaluaciones.
- **Rendimiento:** la gráfica (Recharts) se carga solo al abrir Estadísticas. Desaparece la advertencia de paquete de más de 500 kB: el código principal pesa 365 kB (112 kB comprimido).
- **E2E (Playwright)** en 1280×800 y 844×390 (celular horizontal):
  - `e2e/indoor.spec.ts`: plantilla → partido de piso a 3 sets → estadísticas, PDF (descarga en computador, Compartir en celular) y Jugadores.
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

**Preparación para el portafolio (2026-12-09)**
- Limpieza: se quitaron `docs/referencias/` y las imágenes originales del logo de `public/`, y se reescribió el historial de git para que no aparezcan en ningún commit.
- Capturas a 1280×800 en `docs/capturas/` con un partido ficticio contra "Club Ejemplo" (`npm run capturas`, script en `e2e/capturas/`).
- README de portafolio; las instrucciones del kit pasan a `docs/COMO-SE-CONSTRUYO.md`.
- Licencia: todos los derechos reservados, código solo para consulta (`LICENSE`, `"license": "UNLICENSED"`); versión 1.0.0.
- Demo en https://sporixdata.pages.dev.

**Criterios de aceptación**
- **`npm run check` y `npm run test:e2e` en verde:** en local pasan `npm run check` (250 pruebas en 23 archivos, 0 advertencias de lint), `npm run build` y las 6 E2E (Edge, 1280×800 y 844×390). Cobertura del dominio: 98,7 % de líneas y 97,0 % de ramas. La integración continua corre en GitHub Actions al subir el repositorio.
- **Un usuario nuevo registra un set sin ayuda: cumplido.** El usuario confirmó el 2026-12-09 que hizo la prueba y salió bien.

**Pendientes**
- Ninguno de la fase. Para el futuro, ver "Después del MVP" en `docs/04`.

## Ajustes tras el primer partido real (2026-12-12)

- Los botones de tipo de saque y de ataque muestran palabras cortas en vez de las letras Q, M, H, T, O (saque: Potencia, Salto flotado, Parado; ataque: Alta, Media, Rápida, Tensa, Otra). El código rápido sigue usando las letras.
- Las zonas se piden siempre después de un saque o un ataque (se quitó el interruptor "Pedir zonas"): sin zonas el mapa de calor quedaba vacío. "Omitir" salta el paso y registrar otra acción cancela la zona pendiente.
- Celular en horizontal: el registro ocupa toda la pantalla, sin la barra superior. Celular en vertical: se ven todas las pantallas menos el registro, que muestra "Gira el teléfono para registrar".
- Las tablas de Jugadores y Plantilla ya no se salen del ancho en celular vertical.
- Ataques del rival (decisión del usuario del 2026-12-12, `docs/01` §12): tras "Punto rival → Ataque" o `D=` se marca desde dónde atacó el rival (Punta, Central, Opuesto, Zaguero) y dónde cayó en nuestra cancha. En Mapas, "Ataque rival" muestra el calor en nuestra cancha y el panel "Atacante del rival"; también va en el PDF.
- PDF en el celular: se genera primero y "Guardar o compartir PDF" abre Compartir con un toque nuevo (antes, tras unos segundos generando, el celular podía bloquear Compartir).
- Pasada visual: Inicio con tarjetas simétricas, Partido nuevo en una tarjeta centrada de dos columnas, barra superior alineada con el contenido, pestañas parejas en vertical, fundamentos y controles del registro a lo ancho.
- Estadísticas: barras en Origen de los puntos (nosotros vs rival), Rotaciones, Sacadores y Sideout/Break; marcador del set ganado resaltado; encabezados de tabla uniformes; gráficas del marcador en tarjetas (3 por fila en pantallas grandes).
- Sin scroll horizontal: las tablas anchas de Jugadores (Estadísticas, PDF y pestaña Jugadores) se muestran como tarjetas en pantallas angostas, y la tabla de Plantilla se compacta en el celular.
- Jugadores: selector de jugador en cuadrícula pareja (número, nombre y rol); en Estadísticas, en pantallas angostas, lista compacta por jugador (Pts, Err, Bal) que se abre para ver el detalle.
- Pasada visual (2026-12-12): íconos lucide-react en lugar de emojis; tipografía Barlow Condensed (incluida en la app) para títulos y cifras; Inicio con líneas de cancha y marcador del partido guardado; evaluaciones con color propio (# verde, + azul, ! gris, - naranja, / rosa, = rojo) y destello del marcador al sumar; cancha de madera en piso y de arena en playa (registro, Mapas y PDF); íconos por fundamento en Estadísticas y en la ficha del jugador; transición suave entre pantallas (respeta "reducir movimiento"); pantallas vacías con dibujo; portada en el PDF.
