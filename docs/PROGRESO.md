# Progreso del proyecto SporixData

| Fase | Estado | Fecha de cierre |
| --- | --- | --- |
| 0 — Base del proyecto | Cerrada | 2026-12-08 |
| 1 — Motor del dominio (piso) | Pendiente | |
| 2 — Plantilla, partido nuevo y guardado local | Pendiente | |
| 3 — Pantalla de registro | Pendiente | |
| 4 — Reportes y descargas | Pendiente | |
| 5 — Voleibol de playa | Pendiente | |
| 6 — Pulido y lanzamiento | Pendiente | |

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

## Decisiones tomadas fuera de la especificación

<!-- Toda decisión que no esté en docs/01–05 se anota aquí y, si es permanente, se pasa al documento correspondiente. -->

- **TypeScript 6.0.3, no 7.x:** typescript-eslint 8.75 solo admite TypeScript `<6.1`. Revisar cuando typescript-eslint soporte TS 7.
- **`react-router` 8 en lugar de `react-router-dom`:** desde la v7 el paquete único es `react-router` y exporta `HashRouter`.
- **Logo:** `public/logo.png` es el isotipo "S" (de `WhatsApp Image … (2).jpeg`) convertido a PNG 512×512. Las imágenes originales siguen en `public/`.
- **Colores de marca** tomados del logo: azul marino `#011428`, azul `#1f7fe0`, turquesa `#10d9c4` (tokens `brand-*` en `src/index.css`).
- La regla de importación del dominio también bloquea `@/components`, `@/lib` y `@/app` (docs/02: "domain no importa nada fuera de sí mismo").
