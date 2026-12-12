# 01 — Especificación del dominio (fuente de verdad)

Reglas que el motor (`src/domain`) debe implementar. Los resultados exactos de ejemplo están en `05-escenarios-de-prueba.md`.

## 1. Conceptos

| Término | Definición |
| --- | --- |
| Lado (`Side`) | `'us'` (nuestro equipo) o `'them'` (rival). `opp(side)` devuelve el otro. |
| Modalidad (`Modality`) | `'indoor'` (piso) o `'beach'` (playa). |
| Acción | Toque de balón de **nuestro** equipo: jugador, fundamento, evaluación y datos opcionales. El rival no tiene acciones. |
| Rally | Secuencia entre dos puntos. Cada rally termina con **un** punto. |
| Lineup (piso) | 6 ids. Índice 0 = P1 (saque), 1 = P2, 2 = P3, 3 = P4, 4 = P5, 5 = P6. Delanteros: índices 1, 2, 3. Zagueros: 0, 4, 5. |
| Armador rastreado (piso) | Jugador cuya posición define la rotación. |
| Rotación (piso) | 1–6 = posición del armador rastreado (`índice + 1`). Si sale de la cancha sin `setterChange`: se sigue la última rotación conocida (en cada rotación del equipo se le resta 1; de 1 pasa a 6) y se emite **una sola vez** `warning` `SETTER_NOT_ON_COURT`. |
| Orden de saque (playa) | `[jugadorA, jugadorB]`, fijado en cada `setStart`. |

## 2. Fundamentos (`Skill`)

| Código | Nombre en la UI | Tipos (`kind`, opcional) |
| --- | --- | --- |
| `S` | Saque | `Q` salto potencia, `M` salto flotado, `H` flotado parado |
| `R` | Recepción | — |
| `E` | Armado | — |
| `A` | Ataque | `H` alta, `M` media, `Q` rápida, `T` tensa, `O` otra |
| `B` | Bloqueo | — |
| `D` | Defensa | — |
| `F` | Balón fácil | — |

## 3. Evaluaciones (`Evaluation`)

Permitidas: S, R, A, D, F → `# + ! - / =`; E y B → `# + ! - =`. Cualquier otra combinación es inválida.

Etiquetas de los botones:

| Símbolo | S | R | E | A | B | D / F |
| --- | --- | --- | --- | --- | --- | --- |
| `#` | Ace | Perfecta | Perfecto | Punto | Punto | Perfecta |
| `+` | Positivo | Buena | Bueno | Positivo | Toque a favor | Buena |
| `!` | Neutro | Regular | Regular | Cubierto | Toque neutro | Regular |
| `-` | Negativo | Mala | Malo | Negativo | Toque en contra | Mala |
| `/` | Devuelta | Pasa al rival | — | Bloqueado | — | Pasa al rival |
| `=` | Error | Error | Error | Error | Error | Error |

Colores: `#` verde fuerte, `+` verde claro, `!` gris, `-` naranja, `/` morado, `=` rojo (siempre con el símbolo visible).

## 4. Eventos que dan punto

| Evento | Punto para |
| --- | --- |
| Acción S#, A# o B# | `us` |
| Acción con `=` (cualquier fundamento) o A/ | `them` |
| `opponentError` | `us` |
| `opponentPoint {how}` (`how`: `attack`, `serve`, `block`, `other`; con `attack`, zonas opcionales: §12) | `them` |
| Cualquier otra acción | nadie (el rally sigue) |

**Rally:** al iniciar un set el rally está abierto. Un evento que da punto cierra el rally. Si el rally ya está cerrado,
la siguiente acción, `opponentError` u `opponentPoint` abre un **rally nuevo**. Así cada rally tiene exactamente un punto.

## 5. Otorgar un punto

```
award(winner):
  score[winner] += 1
  if winner !== servingSide:            // sideout
      if winner === 'us': gainServe()   // piso: rotar; playa: siguiente sacador
      servingSide = winner
  checkNotices(); checkSetEnd()

piso  gainServe(): lineup = [l[1], l[2], l[3], l[4], l[5], l[0]]   // el de P2 pasa a P1
                   server = lineup[0]
playa gainServe(): server = servingOrder[nextServerIndex]; nextServerIndex = 1 - nextServerIndex
```

- Piso: si sacamos, `server = lineup[0]`. Si saca el rival, `server = null`.
- Playa al iniciar el set: si `firstServe = 'us'`, `server = servingOrder[0]` y `nextServerIndex = 1`; si saca el rival, `nextServerIndex = 0`.
- Acción S de un jugador que no es el sacador, o mientras saca el rival → `warning` `WRONG_SERVER` (la acción cuenta igual y no cambia quién saca).

## 6. Tipo de punto

| Ganador | Causa | `pointType` |
| --- | --- | --- |
| us | S# | `ace` |
| us | A# | `attack` |
| us | B# | `block` |
| us | `opponentError` | `opponentError` |
| them | R= | `serve` (ace del rival) |
| them | A/ | `block` (nos bloquearon) |
| them | D= | `attack` (ataque del rival) |
| them | S=, E=, A=, B=, F= | `ourError` |
| them | `opponentPoint {how}` | `attack`, `serve`, `block` u `other` según `how` |

## 7. Eventos de piso: cambios, líbero, armador, correcciones

| Evento | Efecto | Diagnósticos |
| --- | --- | --- |
| `substitution {outId, inId}` | Reemplaza en el lineup; `subsUsed++`. Si sale el armador rastreado, el que entra pasa a ser el armador rastreado. | `error` `PLAYER_NOT_ON_COURT` si `outId` no está (se ignora). `warning` `SUB_LIMIT_EXCEEDED` al pasar de `MAX_SUBS_PER_SET = 6`. |
| `liberoIn {liberoId, replacedId}` | Pone al líbero en lugar de `replacedId` y lo recuerda. No cuenta como cambio. | `warning` `LIBERO_FRONT_ROW` si reemplaza a un delantero; `error` si el líbero ya está en cancha. |
| `liberoOut {liberoId}` | Devuelve al jugador recordado. | `error` si el líbero no está en cancha. |
| Salida automática | Si tras rotar el líbero queda en P4 (índice 3), el motor lo cambia por el jugador recordado. | `info` `LIBERO_AUTO_OUT` |
| Líbero en P1 cuando sacamos | Permitido. | `warning` `LIBERO_SERVING` |
| `setterChange {playerId}` | Cambia el armador rastreado. | `warning` `SETTER_NOT_ON_COURT` si no está en cancha |
| `lineupCorrection {lineup?, servingSide?}` | Reemplaza el lineup y/o quién saca. | `error` si el lineup no tiene 6 ids distintos |

En playa, `substitution`, `liberoIn`, `liberoOut` y `setterChange` → `error` `INVALID_FOR_BEACH` (se ignoran).
`lineupCorrection` en playa acepta `servingOrder?` y `servingSide?`.

Eventos comunes: `timeout {side}` (`warning` `TIMEOUT_LIMIT_EXCEEDED` si se pasa de 2 por set en piso o de 1 en playa);
`scoreCorrection {us, them}` fija el marcador sin rotar ni cambiar el saque y luego evalúa el fin de set.

## 8. Sets y partido

| | Piso | Playa |
| --- | --- | --- |
| Sets | al mejor de 5 (`setsToWin 3`) | al mejor de 3 (`setsToWin 2`) |
| Puntos por set | `setPoints` = 25 o 21 (se elige al crear el partido) | 21 |
| Set decisivo | 5.º a 15 | 3.º a 15 |
| Diferencia mínima | 2 | 2 |

- `setStart` inicia el set: piso `{lineup, setterId, liberoIds, firstServe}`; playa `{servingOrder, firstServe}`. Reinicia marcador, cambios y tiempos.
- El set termina solo al alcanzar los puntos con 2 de diferencia. `setEnd {reason: 'manual'}` lo cierra con el marcador actual (gana quien va arriba; si hay empate, nadie).
- El partido termina al llegar a `setsToWin`.
- Evento (no `setStart`) después de terminar un set y antes del siguiente `setStart` → `error` `SET_NOT_STARTED`, se ignora.
- `setStart` con el partido terminado → `error` `MATCH_FINISHED`, se ignora.
- Avisos de playa después de cada punto (`info`, no cambian nada): `SWITCH_SIDES` cuando la suma del marcador es múltiplo de 7 (sets 1 y 2) o de 5 (set 3); `TECHNICAL_TIMEOUT` cuando la suma llega exactamente a 21 en los sets 1 y 2.

## 9. Posesión y fase de ataque

Como el rival no se registra, una **posesión nueva** de nuestro equipo empieza con cada acción S, R, D, F o B. Las acciones E
y A continúan la posesión actual (si el rally empieza con E o A, esa acción abre la posesión).

- Ataque **K1** (sideout): su posesión empieza con R, o es la primera posesión de un rally en que sacaba el rival.
- Ataque **K2** (transición): cualquier otro caso.
- `receptionEvalBefore` de un ataque K1 = evaluación de la R de su posesión (o `null`).
- Calidad de recepción: `#` y `+` = buena; `!` = regular; `-` y `/` = mala.

## 10. Datos que produce `replay`

Por acción: `setNumber`, `rallyIndex` (desde 1 en cada set), `servingSide`, `server` y `rotation` al inicio del rally
(`rotation` = `null` en playa), `scoreBefore`, `pointTo`, `phase` (`'K1' | 'K2' | null`), `receptionEvalBefore`.

Por rally: `setNumber`, `index`, `servingSide`, `server`, `rotation`, `winner`, `pointType`, `scoreAfter`, `endedBy` (id del evento).

## 11. Fórmulas

`tot` = acciones del fundamento; `n(e)` = cantidad con evaluación `e`. Porcentajes sin decimales; eficiencias con 2 decimales.
Si `tot = 0` se muestra `—`.

| Indicador | Fórmula |
| --- | --- |
| Saque: eficiencia | `(n(#) − n(=)) / tot` |
| Recepción: positiva % / perfecta % | `(n(#) + n(+)) / tot` / `n(#) / tot` |
| Recepción: eficiencia | `(n(#) + n(+) − n(=) − n(/)) / tot` |
| Ataque: kill % / eficiencia | `n(#) / tot` / `(n(#) − n(=) − n(/)) / tot` |
| Bloqueo: puntos | `n(#)` en B |
| Puntos del jugador | `S# + A# + B#` |
| Errores del jugador | `=` en S, R, E, A, B, F + A/ (los D= se muestran aparte como "defensas falladas") |
| Balance | `puntos − errores` |
| Sideout % | rallies ganados cuando sacaba el rival / rallies en que sacaba el rival |
| Break point % | rallies ganados cuando sacábamos / rallies en que sacábamos |
| Por rotación (piso) | sideout y break agrupados por la rotación al inicio del rally |
| Por sacador (playa) | break agrupado por el sacador del rally |
| Ataque por fase / por recepción | indicadores de ataque separados por K1 y K2 / ataques K1 por calidad de la recepción |
| Distribución del armador | % de ataques por `startZone` (o "sin zona"), por rotación (piso) y por fase |
| Origen de los puntos | conteo de `pointType` de cada lado |
| Evolución | marcador después de cada rally |

## 12. Zonas

Cancha vista desde nuestra línea de fondo, red arriba:

```
 4 | 3 | 2
 7 | 8 | 9
 5 | 6 | 1
```

`startZone` = desde dónde sale el balón; `endZone` = dónde cae (en la cancha rival para S y A). Ambas opcionales (`1..9`).

**Ataques del rival** (decisión del usuario del 2026-12-12): del rival no se registran acciones, pero en los puntos que
gana **atacando** se puede anotar de dónde vino y dónde cayó, para saber por dónde nos hacen daño. Vale para
`opponentPoint {how: 'attack'}` y para la defensa fallada `D=`. En ambos, `startZone` es la zona de la **cancha rival**
desde donde atacó (4 = punta, 3 = central, 2 = opuesto, 1/6/5/7/8/9 = zaguero) y `endZone` es la zona de **nuestra
cancha** donde cayó o donde defendimos. Ambas opcionales. En `opponentPoint` con otro `how` se ignoran.

| Reporte | Cálculo |
| --- | --- |
| Ataques del rival (mapa) | calor por `endZone` en nuestra cancha y flechas `startZone → endZone`, de los `opponentPoint(attack)` y `D=` del set elegido |
| Atacante del rival | % de esos puntos por `startZone` (o "sin zona") |

**Cancha rival:** cada cancha numera sus zonas vista desde **su propio** fondo (convención de DataVolley). La zona 1 del rival es
su fondo derecho, que desde nuestro lado se ve a la izquierda y lejos de la red. En la vista horizontal de `docs/03`
(nuestra cancha a la izquierda), las zonas quedan así (arriba = nuestro lado izquierdo):

```
      NOSOTROS        red        RIVAL
   5 | 7 | 4           ║        2 | 9 | 1
   6 | 8 | 3           ║        3 | 8 | 6
   1 | 9 | 2           ║        4 | 7 | 5
 (fondo)   (red)       ║     (red)   (fondo)
```

## 13. Código rápido (teclado)

```
codigo     := jugador fundamento [tipo] evaluacion [zonaInicio] [zonaFin]
jugador    := 1–2 dígitos (número de camiseta); '00' = jugador desconocido
fundamento := S | R | E | A | B | D | F      tipo := Q | M | H | T | O (si el fundamento lo permite)
evaluacion := # | + | ! | - | / | =          zona := 1..9
comandos   := 'er' error del rival · 'pr' punto rival (otro) · 'pra' / 'prs' / 'prb' punto rival por ataque / saque / bloqueo · 'u' deshacer
```

Expresión regular de referencia (flag `i`): `^(\d{1,2})([sreabdf])([qmhto])?([#+!\-/=])([1-9])?([1-9])?$`.
Mensajes de error en español: número que no está en la plantilla (o en la pareja, en playa), fundamento inválido, tipo no
permitido, evaluación no permitida, zona inválida.
