# 03 — Interfaz y flujos

Objetivo: **registrar una acción con 3 toques como máximo**, y casi siempre con 1 o 2 gracias a las sugerencias.
Dispositivo de referencia: tablet en horizontal (1280 × 800, mínimo 1024 × 768). Debe poder usarse en celular (390 × 844) y en portátil con teclado.
Logo de SporixData en la barra superior de todas las pantallas.

## 1. Pantallas

| Ruta (hash) | Pantalla | Contenido |
| --- | --- | --- |
| `#/` | Inicio | "Continuar partido" (si hay uno guardado), "Nuevo partido", "Plantilla" |
| `#/plantilla` | Plantilla | Tabla de jugadores: número (0–99, único), nombre, rol |
| `#/partido/nuevo` | Nuevo partido | Modalidad (piso o playa), rival, fecha, competencia, y en piso sets a 25 o 21 |
| `#/partido/set` | Inicio de set | **Piso:** tocar P1–P6 y elegir jugador, armador (preselecciona el de rol S), líbero y quién saca. **Playa:** los 2 jugadores, orden de saque y quién saca. Propone lo del set anterior. |
| `#/partido/registro` | Registro en vivo | Sección 2 |
| `#/partido/reporte` | Reporte | Sección 6 |

## 2. Pantalla de registro (horizontal)

```
┌──────────────────────────────────────────────────────────────────────────┐
│ [logo] NOSOTROS 18 ● 16 RIVAL   Sets 1–0   Set 2   Rot P3   T: 1|0  C: 2   │
├──────────────────────────────┬───────────────────────────────────────────┤
│   NUESTRA CANCHA (red arriba) │ FUNDAMENTO: [S][R][E][A][B][D][F]         │
│     4    3    2               │ EVALUACIÓN: [# Punto][+ Positivo][! Cub.] │
│     5    6    1               │             [- Negativo][/ Bloq.][= Error] │
│  (botones con número grande,  │ Zonas (si están activas): rejilla 3×3     │
│   sacador marcado, líbero de  │ Código rápido: [ 12A#48      ]            │
│   otro color, botón "?")      │                                           │
├──────────────────────────────┴───────────────────────────────────────────┤
│ Rally: S 7 + · D 5 + · E 1 # · A 4 ...                     [Deshacer]      │
│ [Error rival] [Punto rival ▾ ataque/saque/bloqueo/otro] [Cambio] [Líbero]  │
│ [Tiempo] [Más ▾ corregir / cerrar set]                                     │
└──────────────────────────────────────────────────────────────────────────┘
```

- Playa: la cancha muestra solo los 2 jugadores y no hay botones de Cambio ni Líbero. Al aparecer `SWITCH_SIDES` o `TECHNICAL_TIMEOUT` se muestra un aviso grande que se cierra con un toque.
- Las etiquetas de evaluación cambian según el fundamento (tabla de `docs/01`, sección 3); las no permitidas se deshabilitan.
- "Punto rival" con un toque registra `how: 'other'`; el menú ▾ permite elegir ataque, saque o bloqueo.
- El historial muestra el rally actual y los 2 anteriores; tocar una acción abre el editor (cambiar cualquier campo o borrarla).
- Siempre visible: el último punto otorgado y por qué ("Punto rival: bloqueo"), para evitar dobles puntos.
- Al terminar un set: diálogo "Set 2 para NOSOTROS 25–21" con botones "Descargar reporte" e "Iniciar set 3".
- Al terminar el partido: pantalla de cierre con "Ver reporte", "Imprimir / PDF" y "Descargar CSV".
- Wake Lock activo mientras se está en esta pantalla.

## 3. Flujo de registro

1. **Jugador**: tocarlo en la cancha (si la sugerencia ya lo preseleccionó, este paso se salta).
2. **Fundamento**: viene preseleccionado; se cambia con un toque.
3. **Evaluación**: al tocarla, la acción **se guarda de inmediato**.
4. **Zonas** (solo si el interruptor "Pedir zonas" está activo): rejilla 3×3 para la zona de inicio y luego para la de fin, con "Omitir". También se pueden agregar después desde el editor.

Si se toca la evaluación sin jugador, se usa el preseleccionado; si no hay, el jugador desconocido.

## 4. Sugerencias (`suggestNext`)

| Situación | Fundamento | Jugador preseleccionado |
| --- | --- | --- |
| Rally nuevo y sacamos | S | el sacador |
| Rally nuevo y saca el rival | R | — |
| Después de S que no cerró el rally | D | — |
| Después de R `#`, `+`, `!`, `-` | E | piso: el armador si está en cancha; playa: el compañero de quien recibió |
| Después de R `/` | D | — |
| Después de E | A | — |
| Después de A `+`, `-`, `!` | D | — |
| Después de B (cualquiera que no cierre) | D | — |
| Después de D o F (no `/`) | E | piso: el armador; playa: el compañero de quien defendió |
| Después de D o F `/` | D | — |

## 5. Teclado

- El campo "Código rápido" tiene el foco por defecto; `Enter` registra; si hay error, el campo se pone rojo con el mensaje.
- Vista previa en lenguaje natural: "#12 · Ataque · Punto · zona 4 → 8".
- `Ctrl+Z` deshacer · `Ctrl+Shift+Z` rehacer · `F2` error del rival · `F3` punto rival · `Esc` limpiar selección.

## 6. Reporte

Pestañas, con filtro por set:

- **Resumen:** marcador por set, origen de los puntos de cada lado (tabla de `pointType`), sideout % y break %.
- **Jugadores:** Saque (Tot, Err, Ace, Ef), Recepción (Tot, Err, Pos %, Perf %), Ataque (Tot, Err, Bloq, Pts, Kill %, Ef), Bloqueo (Pts), Defensa (Tot, Falladas), Puntos, Balance. Fila de totales. Ordenable.
- **Rotaciones (piso) / Sacadores (playa):** sideout y break por rotación P1–P6, o break por sacador.
- **Ataque:** K1 frente a K2, ataque según la calidad de la recepción y distribución del armador por zona.
- **Mapas:** saque y ataque por zona de destino (SVG de la cancha).
- **Evolución:** gráfica del marcador por rally.
- Cada indicador tiene un "?" con su fórmula. Botones: "Imprimir / PDF" y "Descargar CSV".

## 7. Estilo y accesibilidad

- Objetivos táctiles ≥ 48 px en registro, ≥ 44 px en lo demás. Contraste AA. Foco visible.
- Colores de evaluación siempre acompañados del símbolo.
- Al registrar: destello breve en el historial y `navigator.vibrate(15)` si existe.
- Textos en español de Colombia; coma decimal en los reportes.
