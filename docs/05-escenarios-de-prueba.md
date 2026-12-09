# 05 — Escenarios de prueba (resultados exactos)

Cada escenario se convierte en al menos un test en `src/domain/__tests__/`. Si el código no da estos resultados, **el error
está en el código**, salvo que se encuentre una contradicción con `docs/01`: en ese caso, detenerse y preguntar.

## Fixture de piso (E1 a E12)

- Plantilla (id = `n` + número): n1 (S), n2 (OH), n3 (MB), n4 (OPP), n5 (OH), n6 (MB), n7 (S), n8 (OH), n10 (L).
- `modality 'indoor'`, `setPoints 25`.
- `setStart` set 1: `lineup [n1,n2,n3,n4,n5,n6]`, `setterId n1`, `liberoIds [n10]`, `firstServe 'us'` (salvo que se indique otra cosa).
- Notación: `S n1 +` = acción de n1, fundamento S, evaluación `+`. `ER` = `opponentError`. `PR(attack)` = `opponentPoint` con `how: 'attack'`.
- Estado inicial con `firstServe 'us'`: 0–0, sacamos, sacador n1, rotación 1.

## E1 — Ace
Eventos: `S n1 #`
- 1–0, sacamos, sacador n1, rotación 1. Rally 1: `winner us`, `pointType 'ace'`.

## E2 — Sideout con rotación (`firstServe 'them'`)
Eventos: `R n2 -`, `E n1 -`, `A n4 #`
- Antes del primer evento: saca el rival, `server null`.
- 1–0, sacamos. Lineup `[n2,n3,n4,n5,n6,n1]`, sacador n2, rotación 6.
- `A n4`: `phase 'K1'`, `receptionEvalBefore '-'`. Rally 1: `pointType 'attack'`, `rotation 1` (al inicio del rally).

## E3 — Error propio y error del rival
Eventos: `S n1 =`, `ER`
- Tras `S n1 =`: 0–1, saca el rival, lineup sin cambios. Rally 1: `winner them`, `pointType 'ourError'`.
- Tras `ER`: 1–1, sacamos, lineup `[n2,n3,n4,n5,n6,n1]`, sacador n2, rotación 6. Rally 2: `pointType 'opponentError'`.

## E4 — Nos bloquean
Eventos: `S n1 -`, `D n5 +`, `E n1 #`, `A n4 /`
- 0–1, saca el rival. Rally 1: `pointType 'block'` para el rival. Errores de n4: 1. `A n4`: `K2`.

## E5 — K1 y K2 en el mismo rally (`firstServe 'them'`)
Eventos: `R n5 #`, `E n1 #`, `A n2 -`, `D n6 +`, `E n1 +`, `A n3 #`
- 1–0, sacamos, rotación 6.
- `A n2`: `K1`, `receptionEvalBefore '#'`. `A n3`: `K2`, `receptionEvalBefore null`.

## E6 — Puntos del rival
Eventos: `PR(attack)`, `PR(serve)`, `R n2 =`, `ER`, `S n2 +`, `D n6 =`
- Marcadores tras cada punto: 0–1, 0–2, 0–3, 1–3 (sideout: lineup `[n2,n3,n4,n5,n6,n1]`, sacador n2), 1–4.
- Final: saca el rival, `server null`, rotación 6.
- `pointType` del rival: `attack`, `serve`, `serve` (R=), `attack` (D=). Origen de los puntos del rival: attack 2, serve 2.

## E7 — Fin de set y de partido
- E7a: `scoreCorrection 24–23`, `S n1 #` → 25–23, set 1 para nosotros. Otro `S n1 #` → `error` `SET_NOT_STARTED`, ignorado; sigue 25–23.
- E7b: `scoreCorrection 24–24`, `S n1 #` → 25–24 (sigue el set); `S n1 #` → 26–24 (termina).
- E7c (`setPoints 21`): `scoreCorrection 20–19`, `ER` → 21–19, termina el set.
- E7d (`setPoints 25`): set 1 `scoreCorrection 24–0` + `ER` → 25–0 nuestro; set 2 `scoreCorrection 0–24` + `PR(other)` → 0–25 del rival; set 3 como el 1; set 4 como el 2; set 5 (objetivo 15) `scoreCorrection 14–13` + `ER` → 15–13. Partido terminado, `winner us`, `setsWon {us: 3, them: 2}`. Otro `setStart` → `error` `MATCH_FINISHED`.
  (Cada set empieza con su `setStart` con el lineup del fixture.)

## E8 — Líbero (`firstServe 'them'`)
E8a: `liberoIn (n10 por n6)`, `ER`, `PR(other)`, `ER`
- Tras el primer `ER`: lineup `[n2,n3,n4,n5,n10,n1]`.
- Tras el segundo `ER` el líbero llegaría a P4 → sale solo: lineup `[n3,n4,n5,n6,n1,n2]`, `liberoOnCourt null`, `info` `LIBERO_AUTO_OUT`.
- Final 2–1, sacamos, sacador n3, rotación 5.

E8b (`firstServe 'us'`): `liberoIn (n10 por n1)`
- Sacador n10 → `warning` `LIBERO_SERVING`. El armador n1 salió → `warning` `SETTER_NOT_ON_COURT` (una sola vez); rotación 1.

## E9 — Cambios
1. `substitution n1 → n7`: lineup `[n7,n2,n3,n4,n5,n6]`, armador rastreado n7, rotación 1, `subsUsed 1`.
2. Seis cambios más alternando `n7 → n1`, `n1 → n7`, …: el 7.º cambio del set da `warning` `SUB_LIMIT_EXCEEDED` y se aplica igual.
3. `substitution n9 → n1` (n9 no está en cancha): `error` `PLAYER_NOT_ON_COURT`, ignorado.

## E10 — Set de referencia para los reportes (`firstServe 'us'`)

| Rally | Eventos |
| --- | --- |
| R1 | `S n1 -`, `D n6 +`, `E n1 #`, `A n4 #` |
| R2 | `S n1 =` |
| R3 | `R n2 #`, `E n1 #`, `A n3 #` |
| R4 | `S n2 +`, `B n4 #` |
| R5 | `S n2 !`, `D n5 -`, `A n2 =` |
| R6 | `R n5 +`, `E n1 +`, `A n4 /` |
| R7 | `R n2 -`, `E n1 -`, `A n4 +`, `D n6 !`, `E n1 #`, `A n3 #` |
| R8 | `PR(attack)` |

Estado final: 4–4, saca el rival, lineup `[n3,n4,n5,n6,n1,n2]`, rotación 5. Evolución: 1–0, 1–1, 2–1, 3–1, 3–2, 3–3, 4–3, 4–4. Sin `warning` ni `error`.

| Rally | Saca | Rotación al inicio | Gana | Tipo |
| --- | --- | --- | --- | --- |
| R1 | us | 1 | us | attack |
| R2 | us | 1 | them | ourError |
| R3 | them | 1 | us | attack |
| R4 | us | 6 | us | block |
| R5 | us | 6 | them | ourError |
| R6 | them | 6 | them | block |
| R7 | them | 6 | us | attack |
| R8 | us | 5 | them | attack |

Fases: `A n4` R1 K2 · `A n3` R3 K1 (rec `#`) · `A n2` R5 K2 · `A n4` R6 K1 (rec `+`) · `A n4` R7 K1 (rec `-`) · `A n3` R7 K2.

| Indicador | Valor |
| --- | --- |
| Saque del equipo | tot 4, aces 0, errores 1, eficiencia −0,25 |
| Recepción del equipo | tot 3, perfecta 33 %, positiva 67 %, eficiencia 0,67 |
| Recepción n2 | tot 2, perfecta 50 %, positiva 50 %, eficiencia 0,50 |
| Ataque n4 | tot 3, puntos 1, errores 0, bloqueados 1, kill 33 %, eficiencia 0,00 |
| Ataque n3 | tot 2, puntos 2, kill 100 %, eficiencia 1,00 |
| Ataque n2 | tot 1, errores 1, eficiencia −1,00 |
| Ataque del equipo | tot 6, puntos 3, errores 1, bloqueados 1, kill 50 %, eficiencia 0,17 |
| Ataque K1 | tot 3, puntos 1, bloqueados 1, kill 33 %, eficiencia 0,00 |
| Ataque K2 | tot 3, puntos 2, errores 1, kill 67 %, eficiencia 0,33 |
| K1 con recepción buena / regular / mala | tot 2, ef 0,00 / tot 0, `—` / tot 1, ef 0,00 |
| Bloqueo n4 | 1 punto |
| Puntos por jugador | n4 2, n3 2 |
| Errores por jugador | n1 1 (S=), n2 1 (A=), n4 1 (A/) |
| Balance | n4 +1, n3 +2, n1 −1, n2 −1 |
| Origen de nuestros puntos | attack 3, block 1 |
| Origen de los puntos del rival | ourError 2, block 1, attack 1 |
| Sideout | 2/3 (67 %); rotación 1: 1/1; rotación 6: 1/2 |
| Break point | 2/5 (40 %); rotación 1: 1/2; rotación 6: 1/2; rotación 5: 0/1 |

## E11 — Código rápido

| Entrada | Resultado |
| --- | --- |
| `4A#48` | n4, A, `#`, startZone 4, endZone 8 |
| `5SQ+1` | n5, S, kind Q, `+`, startZone 1 |
| `4a#` | n4, A, `#` (sin distinguir mayúsculas) |
| `00R+` | `playerId null`, R, `+` |
| `er` / `pr` / `pra` / `prs` / `prb` / `u` | error del rival / punto rival otro / ataque / saque / bloqueo / deshacer |
| `4X#` | error: fundamento inválido |
| `4RQ#` | error: el tipo Q no está permitido para Recepción |
| `4E/` | error: la evaluación / no está permitida para Armado |
| `4R#0` | error: zona inválida |
| `99A#` | error: el número 99 no está en la plantilla |

## E12 — Deshacer y editar (sobre E10)
- Quitar el último evento → 4–3, sacamos, sacador n3.
- Cambiar `A n4 #` de R1 a `A n4 =`: R1 lo gana el rival (0–1) y pasa a sacar; `S n1 =` de R2 da `warning` `WRONG_SERVER` y punto al rival (0–2); el resto sigue igual. Final 3–5, saca el rival, lineup `[n3,n4,n5,n6,n1,n2]`.

## Fixture de playa (E13 a E16)

- `modality 'beach'`, jugadores n2 y n5. `setStart` set 1: `servingOrder [n2, n5]`, `firstServe 'us'` (salvo que se indique otra cosa).
- `rotation` siempre `null`.

## E13 — Saque alterno
Eventos: `S n2 #`, `S n2 =`, `R n5 #`, `E n2 +`, `A n5 #`, `S n5 =`, `ER`
- Marcadores: 1–0, 1–1, 2–1, 2–2, 3–2. Sacadores de nuestros turnos: n2, luego n5, luego n2.
- Final: sacamos, sacador n2, `nextServerIndex 1`.
- `A n5`: `K1`, rec `#`. Break por sacador: n2 1/2, n5 0/1. Sideout 2/2.

## E14 — Empieza sacando el rival (`firstServe 'them'`)
Eventos: `ER`, `PR(other)`, `ER`
- 1–0 con sacador n2; 1–1; 2–1 con sacador n5.

## E15 — Avisos y formato de playa
Las correcciones no generan avisos; solo los puntos.
1. Set 1: `scoreCorrection 3–3`, `ER` → 4–3 y `info` `SWITCH_SIDES`.
2. `scoreCorrection 10–10`, `ER` → 11–10 y `info` `TECHNICAL_TIMEOUT` y `SWITCH_SIDES`.
3. `scoreCorrection 20–18`, `ER` → 21–18, set 1 para nosotros.
4. Set 2: `scoreCorrection 18–20`, `PR(other)` → 18–21, set 2 para el rival.
5. Set 3 (objetivo 15): `scoreCorrection 2–2`, `ER` → 3–2 y `SWITCH_SIDES`. `scoreCorrection 10–10`, `ER` → 11–10 **sin** avisos. `scoreCorrection 14–13`, `ER` → 15–13: partido terminado, `setsWon {us: 2, them: 1}`.

## E16 — Eventos no válidos en playa
- `substitution n2 → n4` → `error` `INVALID_FOR_BEACH`, ignorado. Lo mismo con `liberoIn` y `setterChange`.
- `S n4 #` (n4 no está en la pareja) → `warning` `WRONG_SERVER`; el punto cuenta.
