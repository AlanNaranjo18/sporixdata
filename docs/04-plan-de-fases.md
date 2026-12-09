# 04 — Plan de fases

Regla: **no se empieza una fase sin cumplir todos los criterios de aceptación de la anterior.** Al cerrar cada fase se actualiza `docs/PROGRESO.md`.

## Fase 0 — Base del proyecto (2 o 3 días)

Tareas:
1. Proyecto Vite (React + TypeScript) en la raíz, sin borrar `CLAUDE.md`, `docs/` ni `public/`.
2. `tsconfig` con `strict`, `noUncheckedIndexedAccess` y alias `@/` → `src/`.
3. ESLint + Prettier. Regla `no-restricted-imports` que impida importar `react`, `zustand`, `@/storage`, `@/store`, `@/features` o `@/export` desde `src/domain/**`.
4. Vitest + Testing Library + cobertura (umbral del 95 % solo en `src/domain/**`). Tailwind. HashRouter con las rutas de `docs/03` como páginas vacías con su título.
5. Layout con el logo (`public/logo.svg` o `public/logo.png`; si no existe, el texto "SporixData"). Título de la pestaña y favicon "SporixData".
6. Scripts de `CLAUDE.md`, workflow de GitHub Actions y estructura de carpetas de `docs/02`.

Aceptación:
- [ ] `npm run check` y `npm run build` pasan.
- [ ] Todas las rutas muestran su título y el logo.
- [ ] Importar `react` dentro de `src/domain` hace fallar el lint (comprobado y revertido).

## Fase 1 — Motor del dominio para piso (1,5 a 2 semanas)

Tareas:
1. `types.ts` y `constants.ts` como en `docs/02` y `docs/01`.
2. `rules/common.ts` y `rules/indoor.ts`.
3. `replay.ts` para piso: puntos, rallies, rotación, sacador, líbero, cambios, armador, correcciones, sets, partido, fases K1/K2 y diagnósticos.
4. `codeParser.ts` y `suggestions.ts` (en piso).
5. `src/domain/__tests__/helpers.ts` con `buildIndoorMatch(events)` y fábricas de eventos.
6. Pruebas: escenarios E1 a E12 de `docs/05`, las propiedades con fast-check (piso) y la prueba de rendimiento.

Aceptación:
- [ ] E1 a E12 pasan con los valores exactos.
- [ ] Cobertura de `src/domain` ≥ 95 %.
- [ ] `replay` no usa `Date`, `Math.random` ni APIs del navegador.

## Fase 2 — Plantilla, partido nuevo y guardado local (1 semana)

Tareas:
1. `storage/` (plantilla y partido en curso, con `try/catch` y `schemaVersion`) y sus pruebas.
2. `rosterStore` y pantalla de Plantilla (número único 0–99, nombre obligatorio, rol).
3. `matchStore`: crear partido (copia de la plantilla), agregar, editar y borrar eventos, deshacer/rehacer, estado memoizado y guardado tras cada cambio.
4. Pantallas de Inicio, Nuevo partido (por ahora solo piso) e Inicio de set de piso.

Aceptación:
- [ ] Se carga la plantilla, se crea un partido, se arma la alineación del set 1 y se llega a la pantalla de registro.
- [ ] Al recargar en cualquier paso, todo sigue ahí; con un JSON corrupto en `localStorage` la app no se rompe y muestra el aviso.
- [ ] Crear un partido nuevo pide confirmación si ya hay uno.

## Fase 3 — Pantalla de registro (2 a 3 semanas)

Tareas:
1. Barra superior con las pestañas Registro · Estadísticas · Mapas, cancha completa en horizontal con los jugadores en su posición, panel de eventos a la derecha, y botones de fundamento y evaluación con etiquetas dinámicas (`docs/03` §2 y `docs/referencias/registro-en-vivo.png`).
2. Flujo de registro, sugerencias, jugador desconocido, zonas opcionales, código rápido y atajos.
3. Historial con editor, deshacer/rehacer, último punto visible.
4. Error rival, punto rival (con su tipo), cambios, líbero, tiempos, correcciones, cierre de set manual y automático, siguiente set, fin del partido.
5. Avisos de diagnóstico (`warning` discreto, `error` destacado). Wake Lock. Pruebas de componentes.

Aceptación:
- [ ] Registrar E2, E4 y E10 desde la UI da exactamente el marcador y la rotación esperados.
- [ ] Una acción común se registra con 3 toques o menos.
- [ ] Deshacer 10 veces y rehacer 10 veces devuelve el mismo estado.
- [ ] **Validación humana:** el usuario registra un set real (de un video) y el marcador final coincide con el oficial. Ajustar según sus comentarios antes de cerrar la fase.

## Fase 4 — Reportes y descargas (1,5 semanas)

Tareas:
1. `domain/reports/*` puros con pruebas (E10 como referencia numérica).
2. Pestaña Estadísticas (`#/partido/reporte`) con las tarjetas de indicadores, las secciones y los filtros de `docs/03` §6, y la gráfica de evolución. Pestaña Mapas (`#/partido/mapas`) con mapa de calor, flechas de trayectoria y distribución del armador en SVG. Ver `docs/referencias/`.
3. Vista de impresión (A4 horizontal con el logo) y descarga CSV (`docs/02`, sección 5). *El CSV se quitó en la Fase 6 por decisión del usuario; el reporte sale solo en PDF.*
4. Ayuda "?" con la fórmula de cada indicador.

Aceptación:
- [ ] Los números de E10 aparecen tal cual en la UI.
- [ ] El PDF impreso cabe en hojas A4 horizontales sin cortar tablas.
- [ ] El CSV abre bien en Excel en español (comprobación manual).

## Fase 5 — Voleibol de playa (1 a 1,5 semanas)

Tareas:
1. `rules/beach.ts` y soporte de playa en `replay`, `suggestions` y `codeParser`.
2. Pruebas: escenarios E13 a E16 y las propiedades de playa.
3. Nuevo partido con modalidad playa, inicio de set de playa, pantalla de registro con 2 jugadores y avisos de cambio de cancha y tiempo técnico.
4. Reportes de playa (por sacador en lugar de por rotación).

Aceptación:
- [ ] E13 a E16 pasan; E1 a E12 siguen pasando.
- [ ] **Validación humana:** se registra un set real de playa y el marcador coincide.

## Fase 6 — Pulido y lanzamiento (1 semana)

Tareas:
1. Celular **solo en horizontal**, sin diseño vertical (decisión del usuario del 2026-12-09: en vertical se pide girar el teléfono; el diseño compacto horizontal se hizo en la Fase 3). Accesibilidad (foco, contraste, etiquetas ARIA en los botones de la cancha).
2. E2E de un partido completo de piso (3 sets) y uno de playa (2 sets) en 1280×800 y 844×390 (celular horizontal).
3. `docs/GUIA-USUARIO.md` corta, con los códigos y los atajos.
4. Publicación en Cloudflare Pages y etiqueta `v1.0.0`.

Aceptación:
- [ ] `npm run check` y `npm run test:e2e` en verde en la integración continua.
- [ ] Un usuario nuevo registra un set sin ayuda.

## Después del MVP (no implementar sin pedirlo)

Historial de partidos y acumulados por temporada (necesitará almacenamiento, por ejemplo Cloudflare D1 o Supabase en su plan gratuito), registro del rival, llamadas del armador, video.
