# Guía rápida de SporixData

SporixData registra en vivo las estadísticas de **tu equipo** (piso o playa) y arma el reporte al terminar.
Se usa en el navegador; no hay cuentas. Un partido a la vez: el partido en curso queda guardado en ese navegador
aunque recargues la página.

- **Tablet:** en horizontal.
- **Celular:** solo en horizontal. Si lo pones en vertical, la app te pide girarlo.

## Antes del partido

1. **Plantilla:** agrega a tus jugadores con número, nombre y rol.
2. **Nuevo partido:**
   - **Piso:** necesita al menos 6 jugadores en la plantilla. Eliges si los sets van a 25 o a 21; el 5.º set va a 15.
   - **Playa:** eliges a los 2 jugadores de la pareja. Los sets van a 21 y el 3.º va a 15.
   - Si ya hay un partido guardado, la app te avisa que se va a borrar. Descarga antes el reporte.
3. **Inicio de set:**
   - **Piso:** eliges la alineación de P1 a P6, el armador, el líbero y quién saca.
   - **Playa:** eliges quién de la pareja saca primero y qué equipo saca.
   - Desde el segundo set, la app propone lo del set anterior.

## Registrar una acción (3 toques o menos)

1. Toca al **jugador** en la cancha. Usa **?** si no sabes quién fue.
2. Toca el **fundamento**. El **tipo** (por ejemplo, salto flotado) es opcional.
3. Toca la **evaluación**.

La app sugiere el siguiente jugador y fundamento (el sacador, el armador, o en playa el compañero), así que muchas
veces basta con tocar la evaluación. Los botones que no aplican al fundamento quedan apagados.

| Código | Fundamento | Tipos |
| --- | --- | --- |
| S | Saque | Tipo (opcional): Potencia (Q) · Salto flotado (M) · Parado (H) |
| R | Recepción | — |
| E | Armado | — |
| A | Ataque | H alta · M media · Q rápida · T tensa · O otra |
| B | Bloqueo | — |
| D | Defensa | — |
| F | Balón fácil | — |

| Evaluación | Saque | Recepción | Armado | Ataque | Bloqueo | Defensa / Balón fácil |
| --- | --- | --- | --- | --- | --- | --- |
| `#` | Ace | Perfecta | Perfecto | Punto | Punto | Perfecta |
| `+` | Positivo | Buena | Bueno | Positivo | Toque a favor | Buena |
| `!` | Neutro | Regular | Regular | Cubierto | Toque neutro | Regular |
| `-` | Negativo | Mala | Malo | Negativo | Toque en contra | Mala |
| `/` | Devuelta | Pasa al rival | — | Bloqueado | — | Pasa al rival |
| `=` | Error | Error | Error | Error | Error | Error |

Dan punto a nuestro favor `S#`, `A#` y `B#`. Dan punto al rival cualquier `=` y `A/`.

**Del rival** solo se anota cómo ganó o perdió el punto. "Error rival" es punto nuestro. "Punto rival" es punto suyo, y
con la flecha ▾ eliges si fue de ataque, saque, bloqueo u otro.

**Zonas:** después de cada saque o ataque la app las pide sola. Toca dónde salió el balón en nuestra
cancha y dónde cayó en la del rival. "Omitir" salta el paso.

**Ataques del rival:** con "Punto rival ▾ → Ataque" o con una defensa fallada (`D =`), la app pregunta desde dónde
atacó el rival (en su cancha; las zonas de la red dicen Punta, Central y Opuesto) y dónde cayó en nuestra cancha. En
Mapas, "Ataque rival" muestra dónde nos hacen punto y quién nos ataca más.

## Código rápido (teclado)

Escribe en "Código rápido" y presiona `Enter`. Debajo ves qué se va a registrar; si hay un error, sale en rojo.

```
número + fundamento + [tipo] + evaluación + [zona inicio] + [zona fin]
```

| Ejemplo | Qué registra |
| --- | --- |
| `12A#48` | #12, ataque, punto, de la zona 4 a la 8 |
| `7sm+` | #7, saque salto flotado, positivo |
| `00D-` | Jugador desconocido, defensa mala |
| `er` / `pr` | Error del rival / punto rival (otro) |
| `pra` / `prs` / `prb` | Punto rival por ataque / saque / bloqueo |
| `u` | Deshacer |

Zonas vistas desde nuestro fondo, con la red arriba:

```
4 | 3 | 2
7 | 8 | 9
5 | 6 | 1
```

## Atajos de teclado

| Tecla | Acción |
| --- | --- |
| `F2` | Error del rival |
| `F3` | Punto rival |
| `Ctrl+Z` | Deshacer |
| `Ctrl+Shift+Z` | Rehacer |
| `Esc` | Limpiar la selección |

## Durante el partido

- **Deshacer / Rehacer:** quita o repone el último evento.
- **Corregir algo anterior:** toca el evento en el panel "Eventos" para editarlo o borrarlo. En el celular, el panel
  y el código rápido se abren con el botón "Eventos".
- **Cambio, Líbero y Tiempo** (en playa solo Tiempo).
- **Más ▾:** corregir el marcador, corregir la alineación o el saque (en playa, el orden de saque), cambiar el armador
  y cerrar el set a mano.
- **Avisos:** un aviso amarillo es una advertencia (por ejemplo, saque de alguien que no es el sacador) y el evento
  cuenta igual. Un aviso rojo indica que el evento no se pudo aplicar.
- **Playa:** cuando toca cambio de cancha o tiempo técnico, sale un aviso grande. Tócalo para cerrarlo.
- El set se cierra solo al llegar a los puntos con 2 de diferencia. Luego, "Iniciar set" siguiente.

## Después del partido

- **Jugadores:** toca un jugador para ver su rendimiento: tarjeta del partido, puntos y errores por set y una tabla con
  cada set y el total del partido. Sirve también durante el partido.

- **Estadísticas:**
  - Tarjetas de recepción, ataque, saque y errores.
  - Marcador por set, sideout y break, origen de los puntos y rotaciones (en playa, sacadores).
  - Tabla de jugadores, que se ordena tocando cada columna.
  - Ataque por fase y según la recepción, distribución del armador y evolución del marcador.
  - Filtros por set y por rotación. Cada "?" muestra la fórmula del indicador.
- **Mapas:** dónde cayeron los saques o ataques y sus trayectorias, por set y por jugador. En el celular, gira el
  teléfono a horizontal para ver el mapa más grande.
- **PDF:** en la pestaña "PDF" (o con "⬇ Descargar PDF" desde Estadísticas y Mapas) elige qué incluir
  (estadísticas, mapa de ataque, mapa de saque, ataques del rival) y el set, y toca "Descargar PDF". En la computadora el archivo se descarga solo; en el celular se abre
  el menú Compartir: elige "Guardar en Archivos" o envíalo por WhatsApp o correo. Sale en A4 horizontal, con el logo
  y una sección por página.

Descarga el reporte antes de crear el siguiente partido: al crearlo se borra el anterior.
