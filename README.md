<p align="center">
  <img src="public/logo.png" alt="Logo de SporixData" width="96" />
</p>

<h1 align="center">SporixData</h1>

<p align="center">
  Scouting estadístico de voleibol <strong>en vivo</strong>, para piso y playa: registras cada acción de tu equipo
  desde la tablet o el celular y al final tienes estadísticas, mapas de calor y un reporte en PDF.
</p>

<p align="center">
  <a href="https://github.com/AlanNaranjo18/sporixdata/actions/workflows/ci.yml"><img src="https://github.com/AlanNaranjo18/sporixdata/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  &nbsp;
  <a href="https://sporixdata.pages.dev"><strong>▶ Ver la demo</strong></a>
</p>

---

## Qué hace

SporixData es una aplicación web (SPA estática) para que **una persona** registre durante el partido las
acciones de **su propio equipo** con un sistema de códigos inspirado en el scouting profesional
(fundamento + evaluación `# + ! - / =`), sin video, sin cuentas y sin servidor.

- **Piso (indoor):** alineación P1–P6, rotación automática, armador, líbero, sustituciones, tiempos, fases K1/K2
  y reglas de 25/15 puntos con diferencia de 2.
- **Playa:** pareja, orden de saque alterno, sets a 21/15 y avisos de cambio de lado.
- Del rival solo se anota **cómo ganó cada punto** (ataque, saque, bloqueo, otro) o si cometió un error.
- El reglamento **advierte, no bloquea**: un dato raro se registra con un aviso y se puede corregir después.

## Capturas

| Registro en vivo | Inicio de set |
| --- | --- |
| ![Pantalla de registro en vivo con la cancha, los botones de evaluación y el panel de eventos](docs/capturas/registro-en-vivo.png) | ![Inicio de set con la alineación, el armador, el líbero y quién saca](docs/capturas/inicio-de-set.png) |
| **Estadísticas** | **Mapas de cancha** |
| ![Reporte de estadísticas con tarjetas, marcador por set, origen de los puntos y rotaciones](docs/capturas/estadisticas.png) | ![Mapa de calor del ataque con trayectorias y distribución del armador](docs/capturas/mapas.png) |

<sub>Partido ficticio contra "Club Ejemplo", generado con `npm run capturas`.</sub>

## Funcionalidades

- **Registro rápido:** toques sobre la cancha (jugador → fundamento → evaluación) o un **código rápido**
  por teclado (`12A#48` = jugador 12, ataque perfecto de zona 4 a zona 8). Sugiere el siguiente fundamento
  según la fase del rally.
- **Deshacer / rehacer** y edición de cualquier evento pasado; el marcador se recalcula solo.
- **Marcador, rotación y sacador automáticos**, con avisos de reglamento (rotación, sustituciones, líbero).
- **Estadísticas por set y rotación:** eficiencia de saque, recepción positiva/perfecta, kill % y eficiencia de
  ataque, sideout y break point, origen de los puntos, ataque por fase y según la calidad de la recepción.
- **Mapas térmicos** de saque y ataque con trayectorias zona de inicio → zona de destino, y distribución del
  armador.
- **Rendimiento por jugador**, por set y en el partido completo.
- **Reporte en PDF** generado en el navegador (jsPDF): en el celular abre el menú Compartir, en el computador
  se descarga.
- **Diseño horizontal** pensado para tablet y celular en horizontal; el partido se guarda en el navegador y
  sobrevive a una recarga.

## Stack

| Capa | Herramientas |
| --- | --- |
| Interfaz | React 19, TypeScript 6 (`strict`, `noUncheckedIndexedAccess`), Tailwind CSS 4, React Router (HashRouter) |
| Estado | Zustand |
| Gráficas y mapas | Recharts (evolución del marcador), SVG y canvas propios (cancha y mapas térmicos) |
| PDF | jsPDF (carga diferida) |
| Pruebas | Vitest, Testing Library, fast-check (propiedades), Playwright (E2E) |
| Build y publicación | Vite 8, GitHub Actions, Cloudflare (archivos estáticos) |

## Arquitectura

```
UI (features/)  ──►  store (Zustand)  ──►  domain (TypeScript puro)
      ▲                    │                        │
      └──── estado ◄── replay(match) ◄──────────────┘
                           │
                     storage (localStorage)
```

- **Event sourcing.** Un partido es solo una lista de eventos (`setStart`, `action`, `opponentPoint`,
  `substitution`, …). El marcador, la rotación, el sacador y la fase **nunca se guardan**: se calculan con
  `replay(match)`, una función pura y determinista. Deshacer es quitar el último evento; corregir un evento
  antiguo es editar la lista y volver a ejecutar `replay`.
- **Motor de dominio puro.** `src/domain/` no conoce React, Zustand ni el navegador. Los reportes son funciones
  puras sobre el resultado de `replay`, y piso y playa comparten el motor (las diferencias viven en
  `rules/indoor.ts` y `rules/beach.ts`).
- **Aislamiento verificado por ESLint.** En `src/domain/**` las reglas `no-restricted-imports` y
  `no-restricted-globals` prohíben importar React, Zustand o las otras capas y usar `window`, `document`,
  `localStorage`, `fetch`…: si alguien rompe la frontera, el lint falla.
- **Sin base de datos ni backend.** Un partido a la vez, copiado a `localStorage` (con `schemaVersion` y
  validación al leer) solo para sobrevivir a una recarga. Sin cuentas, sin telemetría, sin llamadas a terceros.

## Calidad

- **250 pruebas** unitarias y de integración (Vitest, 23 archivos), incluidos los escenarios de
  [`docs/05-escenarios-de-prueba.md`](docs/05-escenarios-de-prueba.md) convertidos en pruebas con resultado
  exacto.
- **Cobertura del dominio: 98,7 % de líneas y 97,0 % de ramas** (`npm run coverage`; el umbral mínimo
  configurado es 95 %).
- **Pruebas de propiedades** con fast-check sobre el motor de piso y playa, con partidos aleatorios: el marcador
  siempre coincide con los rallies, nunca hay puntos negativos, quitar el último evento deja exactamente el
  estado anterior y el mismo arreglo de eventos da siempre el mismo resultado.
- **E2E con Playwright:** partido de piso de 3 sets con PDF y partido de playa, en tablet (1280×800) y en
  celular horizontal (844×390).
- **CI en GitHub Actions:** tipos, lint (0 advertencias), pruebas, build y E2E en cada push.

## Cómo ejecutarlo

Requisitos: Node.js 24.

```bash
npm ci
npm run dev          # http://localhost:5173
npm run check        # tipos + lint + pruebas
npm run coverage     # cobertura del dominio
npm run test:e2e     # E2E (1280×800 y 844×390)
npm run capturas     # regenera las capturas de docs/capturas/
npm run build        # build de producción en dist/
```

En local, Playwright puede usar el Edge o el Chrome instalados en lugar de descargar Chromium
(PowerShell: `$env:PW_CHANNEL='msedge'; npm run test:e2e`).

**Publicar** en Cloudflare Pages (solo archivos estáticos de `dist/`, configuración en `wrangler.jsonc`;
la primera vez, `npx wrangler@4.172.1 login`):

```bash
npm run deploy       # build + wrangler pages deploy → https://sporixdata.pages.dev
```

## Estructura de carpetas

```
src/
  domain/       motor puro: tipos, replay, reglas de piso y playa, reportes, parser de códigos
  storage/      lectura y escritura validada en localStorage
  store/        Zustand: conecta la interfaz con el dominio y el guardado
  features/     pantallas: inicio, plantilla, nuevo partido, registro, reportes, PDF
  components/   componentes de interfaz reutilizables
  export/       generador del PDF (jsPDF) y nombre del archivo
  lib/          utilidades: fecha local, wake lock, guardar/compartir archivos, mapa térmico
e2e/            pruebas E2E y script de capturas
docs/           especificación, plan de fases, bitácora, guía de usuario y capturas
```

## Cómo se construyó

Desarrollo **guiado por especificación con [Claude Code](https://claude.com/claude-code)**:

- La carpeta [`docs/`](docs/) es la **fuente de verdad**: dominio y fórmulas (`01`), arquitectura (`02`),
  interfaz (`03`), plan de fases (`04`) y escenarios de prueba con resultado exacto (`05`). Si el código y la
  documentación no coinciden, manda la documentación; para cambiar una regla se cambia primero el documento.
- El trabajo avanzó en **7 fases (0–6) con criterios de aceptación**, cada una verificada criterio por criterio
  antes de cerrarla.
- En el dominio se escribieron **primero las pruebas** (escenarios de `docs/05`) y después el código.
- Cada fase, decisión y pendiente quedó en la bitácora [`docs/PROGRESO.md`](docs/PROGRESO.md).

Detalle del método y de cómo repetirlo: [`docs/COMO-SE-CONSTRUYO.md`](docs/COMO-SE-CONSTRUYO.md).
Guía para quien registra los partidos: [`docs/GUIA-USUARIO.md`](docs/GUIA-USUARIO.md).

## Licencia

Código disponible solo para consulta. Todos los derechos reservados. Ver [LICENSE](LICENSE).

## Autor

**Milton Bolaños** — [GitHub](https://github.com/AlanNaranjo18)

---

## English summary

**SporixData** is a static single-page app for **live volleyball scouting** (indoor and beach). One person
records every action of their own team during the match — by tapping on the court or typing quick codes such
as `12A#48` — and gets set-by-set statistics, attack and serve heat maps with trajectories, per-player
performance and a PDF report generated in the browser.

Built with React 19, TypeScript, Zustand, Tailwind CSS and Vite. The core is an **event-sourced, pure
TypeScript domain engine**: the match is a list of events and all state (score, rotation, server, rally phase)
is derived by a deterministic `replay()` function; ESLint rules keep the domain free of React and browser APIs.
No backend or database: the current match lives in `localStorage`. Quality: 250 Vitest tests, 98.7 % line
coverage of the domain, fast-check property tests, Playwright E2E on tablet and landscape phone viewports, and
CI on GitHub Actions. Developed spec-first with Claude Code, phase by phase, with the specs in `docs/` as the
source of truth.

All rights reserved — source available for viewing only. See [LICENSE](LICENSE).
