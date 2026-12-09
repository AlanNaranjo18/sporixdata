# SporixData — instrucciones para Claude Code

**SporixData** es una página web (SPA estática) para registrar en vivo las estadísticas de **nuestro equipo** durante un
partido de voleibol y ver el reporte al terminar. Inspirada en la lógica de DataVolley 4, **sin video** y mucho más simple.

- Una sola persona la usa. **Sin usuarios, cuentas ni inicio de sesión.**
- Se usa desde el navegador **con internet**. No es PWA, no se instala, no necesita funcionar sin conexión.
- **Solo se registra nuestro equipo.** Del rival solo se anota cómo ganó cada punto.
- Modalidades: **piso** (principal) y **playa**.
- **Un partido a la vez.** Sin historial ni base de datos. El partido en curso se copia a `localStorage` solo para sobrevivir a una recarga.
- Marca: nombre SporixData y logo propio en `public/logo.svg` (o `public/logo.png`). Si no existe, mostrar el texto "SporixData".

Idioma: interfaz y documentación en **español**; identificadores de código en **inglés**.

## Documentos fuente (leer antes de programar)

| Archivo | Contenido | Prioridad |
| --- | --- | --- |
| `docs/01-especificacion-dominio.md` | Códigos, evaluaciones, reglas de punto, rotación, playa, fases, fórmulas | **Fuente de verdad** |
| `docs/02-arquitectura.md` | Carpetas, tipos TypeScript, eventos, guardado local, salidas | Alta |
| `docs/03-interfaz.md` | Pantallas, flujo de registro, sugerencias, atajos | Alta |
| `docs/04-plan-de-fases.md` | Tareas y criterios de aceptación por fase | Guía de trabajo |
| `docs/05-escenarios-de-prueba.md` | Escenarios con resultado exacto | Obligatorio convertirlos en tests |
| `docs/PROGRESO.md` | Bitácora de avance | Actualizar al cerrar cada fase |

Si el código y la documentación no coinciden, **manda la documentación**. Si la documentación es ambigua o
contradictoria, **detente y pregunta**; no inventes reglas del voleibol.

## Restricciones no negociables

- **Sin backend, sin base de datos, sin servicios de pago, sin cuentas.**
- **Sin PWA ni service worker.** No hace falta funcionar sin internet.
- **Sin video** y sin registrar acciones del rival.
- Nada de telemetría, analíticas ni llamadas de red a terceros.

## Stack

- Vite + React (versión estable actual) + TypeScript con `"strict": true` y `noUncheckedIndexedAccess: true`
- Zustand (estado), React Router con **HashRouter** (hosting estático sin reglas de reescritura), Tailwind CSS
- Vitest + @testing-library/react (unitarias), fast-check (propiedades del motor), Playwright (e2e)
- Recharts solo para la gráfica del marcador; la cancha y los mapas son SVG propios
- Publicación: Cloudflare Pages (estático)

Usa las versiones estables vigentes al crear el proyecto, fíjalas en `package.json` y no subas versiones mayores a mitad del proyecto sin preguntar.

## Comandos

```
npm run dev          # servidor de desarrollo
npm run build        # build de producción
npm run preview      # previsualizar el build
npm run test         # vitest run
npm run test:e2e     # playwright
npm run lint         # eslint
npm run typecheck    # tsc --noEmit
npm run check        # typecheck + lint + test  (debe pasar antes de dar algo por terminado)
npm run coverage     # cobertura (src/domain >= 95 % líneas y ramas)
```

## Arquitectura (resumen; detalle en docs/02)

```
src/
  domain/     # TypeScript PURO. Prohibido importar React, Zustand o APIs del navegador.
  storage/    # localStorage: plantilla y partido en curso (con try/catch y schemaVersion)
  export/     # utilidades del PDF (nombre del archivo)
  store/      # Zustand: conecta UI <-> domain <-> storage
  features/   # pantallas: home, roster, match-setup, scouting, report
  components/ # componentes de UI reutilizables
  lib/        # utilidades (uuid, fecha local, wake lock, descarga)
```

Reglas:

1. **Event sourcing.** Un partido es `Match.events: MatchEvent[]`. El estado (marcador, rotación, sacador, rally, fase)
   **nunca se guarda**: se calcula con `replay(match)`, una función pura y determinista.
2. Deshacer = quitar el último evento. Editar o borrar un evento antiguo = modificar el arreglo y volver a ejecutar `replay`.
3. Los reportes son funciones puras sobre el resultado de `replay`.
4. **Advertir, no bloquear**: las violaciones de reglamento son `Diagnostic` con severidad `warning`; solo los eventos
   imposibles de procesar son `error` y se ignoran en el replay.
5. Piso y playa comparten el motor; las diferencias están en `rules/indoor.ts` y `rules/beach.ts`.
6. Copiar el partido a `localStorage` después de cada cambio de eventos.

## Convenciones

- Sin `any`. Sin `as` para forzar tipos, salvo al leer de `localStorage` después de validar.
- Uniones discriminadas para eventos (`type`), `switch` exhaustivo con `assertNever`.
- Fecha del partido como `YYYY-MM-DD` en hora **local** (no usar `toISOString()` para la fecha).
- `camelCase.ts` para lógica, `PascalCase.tsx` para componentes.
- Textos visibles en español; códigos internos `S R E A B D F` y `# + ! - / =` como en la especificación.
- Objetivos táctiles de 48 × 48 px como mínimo en la pantalla de registro.
- Cada función nueva del dominio llega con sus pruebas en el mismo cambio.

## Definición de terminado (por tarea)

- [ ] `npm run check` pasa sin errores ni advertencias nuevas
- [ ] Pruebas para la lógica añadida (dominio: escenarios de `docs/05` relacionados)
- [ ] Sin `console.log` olvidados ni código comentado
- [ ] La UI se probó manualmente a 1024 × 768 y en celular horizontal (844 × 390)
- [ ] `docs/PROGRESO.md` actualizado si se cerró una fase

## Forma de trabajar

- **Una fase a la vez** (`/fase N`). No adelantes trabajo de fases futuras.
- En el dominio: **primero las pruebas** (escenarios de `docs/05`), luego la implementación.
- Al terminar una fase: resume qué se hizo, cada criterio de aceptación (uno por uno) y qué quedó pendiente.
- No hagas `git commit` ni `git push` a menos que el usuario lo pida.
