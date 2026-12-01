# Kung Football 8 bits — Estado del proyecto

Rama: `feat/8bit-v1` · Versión: **0.1.0 (8 bits)** · Actualizado: 30 de noviembre de 2026

Este archivo describe el estado real. "Verificado" significa que hay una prueba automática o una comprobación concreta que lo respalda; lo demás está indicado como pendiente.

Referencias: [diseño](docs/superpowers/specs/2026-11-30-kung-football-8bit-design.md) · [plan](docs/superpowers/plans/2026-11-30-kung-football-8bit.md)

## Verificado

| Qué | Cómo se verificó |
|---|---|
| Pruebas automáticas: 44 de 44 en 17 archivos | `npx vitest run` |
| Tipos sin errores | `npx tsc -b` |
| Compilación de producción | `npx vite build` (JS 153 kB, 50 kB comprimido) |
| Partido completo IA contra IA sin NaN ni errores | `tests/e2e/match.test.ts` |
| Gol al entrar por la boca del arco | `tests/engine/match.test.ts` |
| Pelota que rebota en laterales y fondo, sale solo por la boca | `tests/engine/ball.test.ts` |
| Pelota alta que pasa sobre el arco se queda dentro del campo | `tests/engine/ball.test.ts` (corregido en esta revisión) |
| Sprites rectangulares, máximo 4 colores por sprite | `tests/render/sprites.test.ts` |
| Cámara centrada en la pelota, sin salir de la cancha | `tests/render/camera.test.ts` |
| Formación 2-2-1 con arquero, 6 jugadores por equipo | `tests/engine/team.test.ts` |

## Implementado, no verificado

- **Jugabilidad:** nadie jugó un partido. Dificultad, ritmo y comodidad de los controles no están validados.
- **Visual 8 bits:** los sprites y la cancha se programaron, pero no se revisaron en navegador.
- **Sonido:** los tonos están programados con Web Audio; no se comprobó que suenen ni que el audio se active tras el primer toque.
- **Controles:** teclado y táctiles están mapeados; no se probaron en un teléfono real.
- **IA:** en una corrida de medición (dos minutos, IA contra IA) hubo 57 tiros y 1 gol. Con una sola corrida no se puede decir si el equilibrio es correcto.

## Gaps frente al diseño y al plan

1. **Cabezazo no alcanzable.** `header()` existe en el motor, pero nadie lo llama: el jugador humano siempre envía `header: false` y la IA no lo usa.
2. **Perspectiva oblicua de la cancha no implementada.** `drawField` dibuja una vista plana; el diseño pide perspectiva oblicua.
3. **Marcador con fuente del sistema.** `drawHud` usa `8px monospace`; el diseño pide una fuente de píxeles propia.
4. **Barrida sin control táctil.** La barrida está en el teclado (S), pero los botones táctiles no la incluyen.
5. **Sin pantalla de fin ni reinicio.** Al terminar el segundo tiempo el reloj muestra "FIN" y nada más; no hay forma de volver a jugar sin recargar.
6. **Pausa sin control.** `paused` existe en el estado del partido, pero ninguna tecla ni botón lo activa.
7. **Pruebas débiles en dos puntos.** La prueba de "pestaña en segundo plano" solo comprueba dos pasos seguidos; el tope de 100 ms vive en `App.tsx` y no tiene prueba. La prueba de diseño de `layout.test.ts` usa 288×162, no la ventana de 360 px que pide el plan.
8. **Pase humano sin destino.** El jugador controlado pasa en su dirección; el pase dirigido a compañero solo lo usa la IA.

## Corregido en esta revisión

- Una pelota alta que pasaba sobre el arco salía del campo y no volvía (medido: x = 928 en un campo de 780). Ahora una pelota alta rebota en el fondo, y solo una pelota baja cuenta como gol al entrar por la boca.

## Próximos pasos sugeridos, en orden

1. Jugar el partido en navegador y anotar lo que se siente mal (dificultad, controles, equilibrio de la IA).
2. Decidir la tecla o el botón para el cabezazo y para la barrida táctil.
3. Agregar pantalla de fin con reinicio.
4. Perspectiva oblicua de la cancha y fuente de píxeles para el marcador.
5. Pruebas reales de la ventana de 360 px y del tope de pestaña.
