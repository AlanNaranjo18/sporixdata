# Cómo se construyó SporixData

SporixData se desarrolló **guiado por especificación**, con [Claude Code](https://claude.com/claude-code)
como asistente de programación. Este documento explica el método y cómo repetirlo.

## La especificación manda

Antes de escribir código se redactaron los documentos de `docs/`:

| Documento | Contenido |
| --- | --- |
| [`01-especificacion-dominio.md`](01-especificacion-dominio.md) | Códigos, evaluaciones, reglas de punto, rotación, playa, fases y fórmulas. **Fuente de verdad.** |
| [`02-arquitectura.md`](02-arquitectura.md) | Carpetas, tipos TypeScript, eventos, guardado local y salidas |
| [`03-interfaz.md`](03-interfaz.md) | Pantallas, flujo de registro, sugerencias y atajos |
| [`04-plan-de-fases.md`](04-plan-de-fases.md) | Tareas y criterios de aceptación de cada fase |
| [`05-escenarios-de-prueba.md`](05-escenarios-de-prueba.md) | Escenarios con resultado exacto, convertidos en pruebas |
| [`PROGRESO.md`](PROGRESO.md) | Bitácora: qué se hizo en cada fase, decisiones y pendientes |

Reglas de trabajo (también en [`CLAUDE.md`](../CLAUDE.md)):

- Si el código y la documentación no coinciden, **manda la documentación**. Para cambiar una regla, se cambia
  primero el documento y después el código.
- Si la especificación es ambigua, se pregunta: no se inventan reglas del voleibol.
- En el dominio, **primero las pruebas** (escenarios de `docs/05`) y después la implementación.
- Una tarea está terminada cuando `npm run check` pasa sin errores ni advertencias, tiene pruebas y se revisó en
  la interfaz a 1024 × 768 y en celular horizontal (844 × 390).
- Toda decisión que no estaba en la especificación se anota en `docs/PROGRESO.md` y, si es permanente, se pasa
  al documento correspondiente.

## Fases

| Fase | Contenido |
| --- | --- |
| 0 | Base del proyecto: Vite, TypeScript estricto, ESLint con el dominio aislado, pruebas, CI |
| 1 | Motor del dominio para piso: eventos, `replay`, reglas, pruebas de propiedades |
| 2 | Plantilla, partido nuevo y guardado local |
| 3 | Pantalla de registro en vivo y celular en horizontal |
| 4 | Reportes, mapas y descargas |
| 5 | Voleibol de playa |
| 6 | Pulido visual, E2E, PDF, guía de usuario y publicación |

Cada fase termina verificando sus criterios de aceptación uno por uno (cómo se comprobó cada uno) y con una
entrada en la bitácora.

## Cómo repetirlo con Claude Code

El repositorio incluye el comando [`.claude/commands/fase.md`](../.claude/commands/fase.md), que ejecuta una
fase completa del plan.

1. Copia el paquete de especificación (`CLAUDE.md`, `docs/`, `.claude/`) en una carpeta vacía y pon el logo en
   `public/logo.svg` (o `public/logo.png`).
2. `git init && git add . && git commit -m "Especificación inicial"`
3. Abre Claude Code en la carpeta y ejecuta `/fase 0`.
4. Al terminar cada fase: revisa, prueba con `npm run dev`, haz commit y sigue con `/fase 1`, `/fase 2`…
5. Después de la fase 3, valida con un partido real antes de continuar.
