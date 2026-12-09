---
description: Ejecuta una fase completa del plan de SporixData (uso: /fase 1)
argument-hint: número de fase (0-6)
---

Ejecuta la **Fase $ARGUMENTS** de `docs/04-plan-de-fases.md`.

1. Lee `CLAUDE.md`, `docs/PROGRESO.md` y la sección de la Fase $ARGUMENTS, más los documentos de `docs/` que necesite (las reglas siempre están en `docs/01`).
2. Comprueba en `docs/PROGRESO.md` que la fase anterior está cerrada. Si no lo está, detente y avísame.
3. Crea una lista de tareas (TodoWrite) con cada tarea y cada criterio de aceptación.
4. Implementa tarea por tarea. En `src/domain`, primero las pruebas de los escenarios de `docs/05` y después el código.
5. Después de cada tarea ejecuta `npm run check`; no avances con errores.
6. Si la especificación es ambigua o contradictoria, **detente y pregúntame**. No inventes reglas.
7. Al final: verifica cada criterio de aceptación uno por uno e indica cómo lo comprobaste; señala los que requieren validación humana y cómo hacerla; agrega la entrada en `docs/PROGRESO.md`.
8. No empieces la siguiente fase ni hagas commit; espera mis instrucciones.
