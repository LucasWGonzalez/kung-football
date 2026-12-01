# Análisis de Goal 3 (Kunio-kun no Nekketsu Soccer League, Famicom 1993)

Fecha: 30/11/2026. Método: emulador jsnes en Node, con guiones de entrada, lectura de RAM y capturas. La ROM se usó solo para medir: no está en el repositorio y no se copió ningún gráfico, sonido, texto ni código del juego.

Confianza: **alta** = medido varias veces y coherente; **media** = medido una vez o inferido de capturas; **baja** = estimado o sin medir.

## Mapa de RAM (para reproducir las mediciones)

| Dato | Dirección | Confianza |
|---|---|---|
| Tablas de objetos, 19 entradas cada una | `$301` X sub, `$314` X baja, `$327` X alta, `$33A` Y sub, `$34D` Y baja, `$360` Y alta, `$373` Z sub, `$386` Z baja, `$399` Z alta | alta |
| Objetos 0–11: jugadores (pares = equipo izquierdo, impares = derecho; 10 y 11 arqueros); 12: pelota | | alta |
| Cámara | `$EC/$ED` X, `$EE/$EF` Y | alta |
| Y = posición de los pies (base del sprite) | | alta |

## Cancha (coordenadas de mundo en píxeles)

| Medida | Valor | Confianza |
|---|---|---|
| Centro de la cancha | (512, 192) | alta |
| Arqueros en el saque | x = 160 y x = 864 | alta |
| Fondo de la red | x ≈ 112 y x ≈ 913 (red de ~32 px de profundidad) | media |
| Línea de gol (inferida) | x ≈ 144 y x ≈ 880 | media |
| Centro del arco | y ≈ 192 | media |
| Línea lateral inferior | y ≈ 345 | media |
| Cámara | X entre ~64 y 704; Y entre 0 y 175 | alta |
| Vista de juego | 256 × 176 px; debajo, panel de 64 px con nombres, reloj y minimapa | alta |
| Perspectiva | La línea central es vertical; las demás líneas verticales convergen hacia arriba (la cancha se ve como un trapecio). La línea de gol derecha se separa del centro ~0,73 veces su distancia real arriba y ~1,04 abajo. Los sprites no se escalan. | media |
| Arcos | Dibujados en 3D con postes, travesaño y red con profundidad | media (capturas) |

## Jugadores

| Medida | Valor | Confianza |
|---|---|---|
| Equipos | 6 contra 6 (arquero + 5) | alta |
| Tamaño del sprite | 16 × 32 px (cabeza grande, ~8 px de cabeza sobre 24 de cuerpo) | alta |
| Saque, equipo izquierdo | capitán (500,192) con la pelota; compañeros (500,152) y (500,232); atrás (304,128) y (304,256); arquero (160,192) | alta |
| Saque, equipo derecho | (624,192), (560,128), (560,256), (768,128), (768,256), arquero (864,192) | alta |
| Control | El jugador 1 maneja siempre al capitán; no hay cambio de jugador | alta (FAQ + RAM) |
| Caminar | ≈ 0,60 px/cuadro en horizontal y vertical; en diagonal ≈ 0,44 por eje | alta |
| Correr (doble toque) | ≈ 0,73 px/cuadro | media |
| Salto (A+B) | altura máxima ≈ 18 px; dura ≈ 32 cuadros | alta |
| Actualización | El juego mueve los objetos a saltos (≈3 px cada 3–4 cuadros); la nueva versión lo hace suave | alta |

## Pelota

| Medida | Valor | Confianza |
|---|---|---|
| Gravedad | ≈ 0,5 px por paso² (≈ 0,4 px/cuadro² en tiempo real) | media |
| Globo alto | velocidad vertical inicial hasta ≈ 12 px/paso; altura máxima ≈ 150 px | media |
| Tiro con B | sale casi recto a altura constante (8–46 px) a ≈ 2,4–2,7 px/cuadro hasta chocar o entrar | media |
| A+B con pelota | la pelota sube recta hasta ≈ 68 px | alta |
| Pase con A | sale bajo, puede picar; ≈ 1,5–2 px/cuadro | baja |
| Rebote en el piso | conserva ≈ ¼ de la velocidad vertical | media |
| Conducción | la pelota va pegada a los pies del jugador | alta |

## Partido

| Medida | Valor | Confianza |
|---|---|---|
| Duración | 2 tiempos de 2:00 | alta |
| Ritmo del reloj | ≈ 69 cuadros por segundo de reloj (≈ 2:18 reales por tiempo) | media |
| Gol | El reloj se detiene; ~6 s de festejo y pantalla de marcador; saca el equipo que recibió el gol | alta |
| Saque | Espera la entrada del jugador humano; A pasa a un compañero del costado | alta |
| Pelota fuera de la cancha | sale (se midió fuera de los límites); la regla de reanudación no está medida | baja |

## Reglas y controles (de la guía FAQ de Dammit9x, 2008, no medidos en RAM)

- Cruceta: 8 direcciones. Doble toque: correr.
- A+B: saltar. Con pelota: levantarla.
- Con pelota: A pasa, B tira. B con dirección: tiro con efecto (globo largo o pique).
- Sin pelota, rival con pelota: A barrida (roba), B embestida (derriba).
- Compañero con pelota: A le ordena pasar, B le ordena tirar.
- En el aire: B tira de volea o cabeza; atrás + B: chilena.
- **Supertiro**: saltar y patear en el punto más alto; la pelota brilla y derriba a quien toca. Cada jugador tiene el suyo.
- Arquero: no se lo puede atacar; es el único que atrapa; puede volar y bloquear.
- Clima (viento, rayos, tornados, barro): existe en el original; queda fuera de esta versión.
- Sin faltas ni fuera de juego.

## Pendiente de medir

- Velocidad exacta de pases, tiros con dirección y supertiros.
- Reanudación cuando la pelota sale por los costados o el fondo.
- Comportamiento detallado del arquero y de la IA.
