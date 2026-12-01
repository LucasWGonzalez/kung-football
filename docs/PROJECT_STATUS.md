# Kung Football 8 bits — Estado del proyecto

Rama: `feat/8bit-v1` · Versión: **0.2.1 (base Goal 3)** · Actualizado: 30 de noviembre de 2026

"Verificado" significa que hay una prueba automática o una revisión en navegador que lo respalda.

Referencias: [análisis de la ROM](ANALISIS_ROM.md) · [diseño](superpowers/specs/2026-11-30-kung-football-8bit-design.md)

## Qué cambió en 0.2.0

La versión 0.1 era un prototipo genérico. La 0.2 se rehízo desde cero con las mediciones de Goal 3 tomadas en el emulador y las reglas de la guía FAQ: misma cancha, formación, velocidades, salto, tiros, reloj y controles. Gráficos, nombres y sonidos son propios (no se copió nada del original).

## Verificado

| Qué | Cómo |
|---|---|
| 19/19 pruebas automáticas | `npx vitest run` |
| Tipos y compilación | `npx tsc --noEmit -p .` y `npx vite build` |
| Formación de saque medida (6 contra 6) y el saque espera al jugador | `tests/engine/match.test.ts` |
| Gol, pelota alta sobre el travesaño, lateral | `tests/engine/match.test.ts` |
| Reloj de 2:00 por tiempo a 69 cuadros por segundo; entretiempo y final | `tests/engine/match.test.ts` |
| Caminar 0,62 px/cuadro con respuesta en el primer cuadro; correr con doble toque | `tests/engine/controls.test.ts` |
| Salto A+B de ~18 px y ~32 cuadros | `tests/engine/controls.test.ts` |
| Pase (A), pedido de pase al capitán (A cuando la tiene un compañero), tiro recto (B), supertiro al patear en el punto más alto, derribo por supertiro | `tests/engine/controls.test.ts` |
| Tres partidos IA contra IA completos: con goles, sin trabas, sin NaN, menos de 10 derribos por minuto | `tests/engine/ai.test.ts` |
| Sprites 16×32, cabeza y cuerpo con 4 colores cada uno, carrera de dos poses | `tests/render/sprites.test.ts` |
| La cámara nunca muestra la cancha completa | `tests/render/sprites.test.ts` |
| Abre sin errores en Chrome de escritorio y en vista táctil horizontal (800×360) | Revisión con Chrome sin interfaz y capturas |

## Cómo se juega

- Se controla siempre al capitán (el "1"), como en Goal 3.
- Teclado: flechas (doble toque = correr), X = A, Z = B, Espacio = A+B, P = pausa.
- Con pelota: A pasa, B tira (B con solo arriba/abajo = globo). Corriendo con pelota, A+B salta llevándola; B en el punto más alto = supertiro.
- Sin pelota: si un rival la tiene, A = barrida y B = embestida (si está lejos, se lo ordena a un compañero). Si la tiene un compañero, A le pide el pase y B le ordena tirar.
- `?demo` en la dirección: partido IA contra IA. `?speed=4` lo acelera.

## Implementado, no verificado

- Sensación de juego: nadie jugó todavía un partido completo.
- Teléfono real: solo se probó la emulación táctil.
- Sonido: programado, sin comprobar que suene.

## Diseño del modo parodia (documentos, no implementado)

- [Canchas y clásicos](CANCHAS_Y_CLASICOS.md): 18 estadios parodia aprobados; 9 clásicos con versión de local y de visitante.
- [Estrellas y especiales](ESTRELLAS_Y_ESPECIALES.md): una estrella por equipo con supertiro y especial (la pelota se transforma), movimiento de equipo y balance por puntos.
- Decisiones: 18 equipos por ahora; no hay cambio de jugador (verificado en la ROM y en la guía); el pedido de pase con A va al capitán.

## Pendiente

1. Que Lucas juegue y anote lo que se siente distinto de Goal 3.
2. Supertiros distintos por jugador (hay cinco tipos: cañón, curva, zigzag, bomba y pique); falta medir los del original.
3. Más poses: cabezazo, chilena, festejo, atajada en el aire.
4. Clima, menú de equipos y modo parodia con equipos argentinos.
5. Medir lo que falta en la ROM: velocidades de pase y supertiros, reanudación al salir la pelota, IA del arquero.
