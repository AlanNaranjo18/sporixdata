# 03 — Interfaz y flujos

Objetivo: **registrar una acción con 3 toques como máximo**, y casi siempre con 1 o 2 gracias a las sugerencias.
Dispositivo de referencia: tablet en horizontal (1280 × 800, mínimo 1024 × 768). Debe poder usarse en portátil con teclado y en
celular **solo en horizontal** (referencia 844 × 390; decisión del usuario del 2026-12-09).

- **Celular en vertical** (ancho menor de 768 px): se ven todas las pantallas **menos el registro** (decisión del usuario del 2026-12-12). La pestaña "Registro" se oculta y, si se abre el registro, en su lugar sale el aviso "Gira el teléfono para registrar". Sin PWA no se puede bloquear la orientación.
- **Celular en horizontal (poca altura, ≤ 520 px):** en el registro se oculta la barra superior (logo, "Volver" y pestañas), para que solo se vea el registro y no se toque otra pantalla sin querer; para ir a otra pantalla se gira el teléfono a vertical. El registro usa un diseño compacto. La cancha va a la izquierda; a la derecha, los fundamentos, la evaluación, los botones del rival y los controles, todo con objetivos de 48 px. El panel de eventos y el código rápido se abren con el botón "Eventos".
Logo de SporixData en la barra superior de todas las pantallas.

**Referencias visuales** (aprobadas por el usuario el 2026-12-08; las imágenes no se incluyen en el repositorio):

| Imagen | Se toma de ella | No se toma |
| --- | --- | --- |
| `registro-en-vivo.png` | Cancha completa en horizontal, jugadores como fichas circulares con su número, botones de evaluación grandes de colores, panel de eventos a la derecha, barra superior con marcador, set y rotación, pestañas y botones inferiores con icono (Deshacer, Cambio, Tiempo) | El avatar de usuario (no hay cuentas) y que haya solo 5 evaluaciones (se usan las 6 de `docs/01`) |
| `estadisticas.png` | Tarjetas de indicadores grandes (recepción, ataque, saque, errores), filtros de set y rotación arriba a la derecha y tabla de jugadores con porcentajes en etiquetas de color | El menú lateral de Equipos, Partidos y Ajustes, el avatar, las comparaciones "vs. Set anterior" y las alertas automáticas ("Alerta de rotación"): no están en la especificación |
| `mapas-trayectorias.webp` | Cancha horizontal con mapa de calor por zona, flechas de trayectoria de la zona de inicio a la de fin y el panel de distribución del armador por zona | El texto de "apuntes tácticos" generado automáticamente y el filtro por partido (hay un solo partido) |

Estilo general: fondo gris claro, tarjetas blancas con esquinas redondeadas y sombra suave, y los colores de la marca (`brand-navy`, `brand-blue` y `brand-teal`).

**Navegación durante el partido:** pestañas en la barra superior, **Registro · Estadísticas · Mapas · Jugadores · PDF**, disponibles en cualquier momento del partido (no solo al final). No hay menú lateral, avatar ni secciones de Equipos o Partidos.

## 1. Pantallas

| Ruta (hash) | Pantalla | Contenido |
| --- | --- | --- |
| `#/` | Inicio | "Continuar partido" (si hay uno guardado), "Nuevo partido", "Plantilla" |
| `#/plantilla` | Plantilla | Tabla de jugadores: número (0–99, único), nombre, rol |
| `#/partido/nuevo` | Nuevo partido | Modalidad (piso o playa), mi equipo (opcional; propone el del partido anterior, vacío = "Nosotros"), rival, fecha, competencia, y en piso sets a 25 o 21 |
| `#/partido/set` | Inicio de set | **Piso:** tocar P1–P6 y elegir jugador, armador (preselecciona el de rol S), líbero y quién saca. **Playa:** los 2 jugadores, orden de saque y quién saca. Propone lo del set anterior. |
| `#/partido/registro` | Registro en vivo | Sección 2 |
| `#/partido/reporte` | Estadísticas (reporte) | Sección 6, sin los mapas. Pestaña "Estadísticas" |
| `#/partido/mapas` | Mapas | Sección 6, mapas de saque y ataque. Pestaña "Mapas" |
| `#/partido/jugadores` | Jugadores | Sección 6, rendimiento de cada jugador por set y en el partido. Pestaña "Jugadores" |
| `#/partido/pdf` | Reporte en PDF | Sección 6, elegir secciones y descargar el PDF. Pestaña "PDF" |

## 2. Pantalla de registro (horizontal)

Basada en la referencia visual `registro-en-vivo.png` (ver arriba).

```
┌────────────────────────────────────────────────────────────────────────────────┐
│ [logo] ● 18 – 16 ●  │ SET 2 │ Rotación P3 │ T 1|0 · C 2 │ [Registro] Estadísticas  Mapas │
├──────────────────────────────────────────────────────────────┬─────────────────┤
│        NOSOTROS            ║ red ║           RIVAL           │ EVENTOS         │
│   P5      ·      P4        ║     ║   zonas de destino        │ (lo último      │
│   P6      ·      P3        ║     ║   (se tocan para          │  arriba,        │
│   P1      ·      P2        ║     ║    endZone)               │  con scroll)    │
│  (fichas redondas con el número; sacador y líbero marcados)  │ #10 Saque +     │
│                                                              │ Punto rival =   │
├──────────────────────────────────────────────────────────────┤ …               │
│ FUNDAMENTO: [S][R][E][A][B][D][F]   Código rápido: [12A#48]  │                 │
│ EVALUACIÓN: [#] [+] [!] [-] [/] [=]   (botones grandes)      │                 │
├──────────────────────────────────────────────────────────────┴─────────────────┤
│ [Error rival] [Punto rival ▾]      [↶ Deshacer] [⇄ Cambio] [Líbero] [✋ Tiempo] [Más ▾] │
└────────────────────────────────────────────────────────────────────────────────┘
```

- **Cancha completa en horizontal**: nuestra cancha a la izquierda, la del rival a la derecha y la red al centro. Nuestros jugadores se ubican por posición: la columna junto a la red tiene P4 (arriba), P3 y P2 (abajo); la del fondo, P5 (arriba), P6 y P1 (abajo). Se usa la vista desde nuestro fondo, mirando a la red.
- Fichas circulares con el número grande (objetivo táctil ≥ 48 px). El sacador va resaltado, el líbero de otro color y el jugador seleccionado con un anillo. Hay un botón "?" para el jugador desconocido.
- La cancha rival sirve para marcar la zona de destino (`endZone`) de saques y ataques, con una marca en forma de mira donde se tocó. La de nuestra cancha sirve para la zona de inicio (`startZone`). La numeración de las zonas está en `docs/01` §12.
- **6 botones de evaluación** grandes y de colores (`#` verde fuerte, `+` verde claro, `!` gris o naranja suave, `-` naranja/rojo, `/` morado, `=` rojo oscuro), siempre con el símbolo visible.
- **Panel de eventos a la derecha**: todo el historial del set con scroll, lo más reciente arriba. Cada fila muestra "#número Fundamento" y el símbolo de la evaluación con su color, o "Punto rival" / "Error rival". Una barra lateral de color distingue los puntos.
- Barra superior: marcador con un punto de color del lado que saca, set, rotación, tiempos y cambios usados, y las pestañas.

- Playa: la cancha muestra solo los 2 jugadores y no hay botones de Cambio ni Líbero. Al aparecer `SWITCH_SIDES` o `TECHNICAL_TIMEOUT` se muestra un aviso grande que se cierra con un toque.
- Las etiquetas de evaluación cambian según el fundamento (tabla de `docs/01`, sección 3); las no permitidas se deshabilitan.
- "Punto rival" con un toque registra `how: 'other'`; el menú ▾ permite elegir ataque, saque o bloqueo.
- Tocar un evento del panel abre el editor (cambiar cualquier campo o borrarlo).
- Siempre visible: el último punto otorgado y por qué ("Punto rival: bloqueo"), para evitar dobles puntos.
- Al terminar un set: diálogo "Set 2 para NOSOTROS 25–21" con botones "Descargar reporte" e "Iniciar set 3".
- Al terminar el partido: pantalla de cierre con "Ver reporte" y "Descargar PDF".
- Wake Lock activo mientras se está en esta pantalla.

## 3. Flujo de registro

1. **Jugador**: tocarlo en la cancha (si la sugerencia ya lo preseleccionó, este paso se salta).
2. **Fundamento**: viene preseleccionado; se cambia con un toque.
3. **Evaluación**: al tocarla, la acción **se guarda de inmediato**.
4. **Zonas** (siempre en saque y ataque, para que los mapas de calor tengan datos): se toca la zona de inicio en nuestra cancha y luego la de fin en la cancha rival, con "Omitir". También se pueden agregar después desde el editor.
5. **Ataques del rival:** después de "Punto rival ▾ → Ataque" o de una defensa fallada (`D=`), se toca en la cancha rival desde dónde atacó (las zonas de la red dicen Punta, Central y Opuesto) y luego en nuestra cancha dónde cayó, con "Omitir". Registrar otra acción cancela la zona pendiente.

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

## 6. Reporte (pestañas "Estadísticas" y "Mapas")

Basado en las referencias visuales `estadisticas.png` y `mapas-trayectorias.webp`. Disponible durante el partido y al final.
Arriba de **Estadísticas** van tarjetas grandes con indicadores del equipo: recepción positiva %, eficiencia de ataque, eficiencia de saque y errores. Los filtros por set y por rotación van arriba a la derecha.

Secciones de Estadísticas, con filtro por set:

- **Resumen:** marcador por set, origen de los puntos de cada lado (tabla de `pointType`), sideout % y break %.
- **Jugadores:** Saque (Tot, Err, Ace, Ef), Recepción (Tot, Err, Pos %, Perf %), Ataque (Tot, Err, Bloq, Pts, Kill %, Ef), Bloqueo (Pts), Defensa (Tot, Falladas), Puntos, Balance. Fila de totales. Ordenable.
- **Rotaciones (piso) / Sacadores (playa):** sideout y break por rotación P1–P6, o break por sacador.
- **Ataque:** K1 frente a K2, ataque según la calidad de la recepción y distribución del armador por zona.
- **Mapas** (pestaña propia): cancha horizontal en SVG con un mapa de calor por zona de destino y flechas de la zona de inicio a la de fin, para saque y ataque. Se filtran por set, fundamento y jugador. Al lado va el panel de distribución del armador por zona, con barras. La opción **"Ataque rival"** muestra el calor sobre **nuestra** cancha (dónde nos hicieron punto atacando) con flechas desde la zona rival, y al lado el panel "Atacante del rival" (Punta, Central, Opuesto, Zaguero).
- **Jugadores** (pestaña propia; pedido del usuario del 2026-12-09): se elige un jugador (por defecto, el de más puntos) y se ve su tarjeta del partido (puntos, balance, kill % de ataque, recepción positiva, eficiencia de saque), barras de puntos y errores por set y una tabla con una fila por set (con su marcador) y la fila "Partido". Vale para el partido en curso y el terminado.
- **PDF** (pestaña propia; única salida): se eligen las secciones (estadísticas, mapa de ataque, mapa de saque, ataques del rival y, opcional, una página por jugador) y el set, y "Descargar PDF" genera el archivo en la app: en el celular abre Compartir, en computador lo descarga (`docs/02` §5).
- **Evolución:** gráfica del marcador por rally.
- Cada indicador tiene un "?" con su fórmula. Botón "Descargar PDF", que lleva al apartado PDF (estadísticas y mapas en un solo documento; sin CSV).

## 7. Estilo y accesibilidad

- Objetivos táctiles ≥ 48 px en registro, ≥ 44 px en lo demás. Contraste AA. Foco visible.
- Colores de evaluación siempre acompañados del símbolo.
- Al registrar: destello breve en el historial y `navigator.vibrate(15)` si existe.
- Textos en español de Colombia; coma decimal en los reportes.
