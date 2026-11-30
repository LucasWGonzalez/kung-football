# Kung Football 8 bits — diseño de la versión de prueba

Fecha: 2026-11-30 · Estado: aprobado por Lucas (versión 8 bits) · Tamaño: proyecto

## Intención

Juego de fútbol arcade personal. La primera versión toma la jugabilidad y el esquema de Goal 3 (Kunio-kun no Nekketsu Soccer League, Famicom, 1993) y lo presenta con un visual de 8 bits parecido al original. El objetivo es comprobar si esa base funciona antes de agregar nada propio. Es un juego personal, no un producto comercial, así que todo el arte y el sonido se dibujan y se programan desde cero.

## Objetivos

- Partido completo jugable en navegador: dos equipos, cámara que sigue la pelota, pases, tiros, barrida, salto, cabezazo, cambio de jugador, arquero, goles, marcador y reloj.
- Visual de 8 bits con paleta limitada, sprites chicos y sonido de chip, comparable al original.
- Controles de teclado y táctiles.

## No objetivos (por ahora)

- Modo parodia con equipos argentinos, estrellas y especiales por puesto. Va después, cuando la base funcione.
- Clima, monetización, modos de juego, selección de equipo.
- Empaquetado para Android/iOS.

## Anti-objetivos (lo que haría que esto fracase aunque funcione)

- Copiar sprites, música, nombres o escudos del juego original.
- Que la estética quede a medio camino entre 8 bits y el LCD anterior.

## Restricciones

- Stack: React + Vite + TypeScript, con Canvas 2D para el dibujo. Decisión mía, no acordada: el dibujo es sencillo y Canvas alcanza.
- Sin ROM: el juego no carga ni incluye archivos del juego original.
- Sin revisar el código de la versión 0.1.1, porque no está en ningún lugar accesible. Se empieza desde cero.

## Enfoques considerados

1. **Cambiar solo el renderizador** de la versión 0.1.1. Descartado: el código no está disponible.
2. **Empezar de cero con el visual de 8 bits.** Elegido. Permite validar la jugabilidad de Goal 3 desde el primer día.
3. **Usar un motor de juegos (Phaser) con sprites de 8 bits.** No elegido por ahora: suma dependencias para un juego de este tamaño. Puede reconsiderarse si el rendimiento lo exige.

## Diseño

- **Motor de partido** (independiente del dibujo): posiciones, física de la pelota, colisiones, estados y reglas de la IA, reloj y marcador. Actualiza a 60 Hz.
- **Renderizador 8 bits:** dibuja la cancha en perspectiva oblicua, los jugadores con sprites de paleta limitada (cuatro colores por sprite como máximo) y el marcador con una fuente de píxeles propia.
- **Sprites:** matrices de píxeles escritas en el código, con dos poses de carrera. Decisión mía, no confirmada: no se usa SpriteCook por ahora.
- **Sonido:** tonos de onda cuadrada con la Web Audio API para pases, tiros, goles y pitido.
- **Controles:** teclado y cruceta táctil con A (pase), B (tiro), CAMBIO y SALTO.

## Partes que quedan a criterio del constructor

- Forma exacta de cada sprite y número de cuadros de cada pose, siempre dentro de la paleta de 8 bits.
- Tamaño de la cancha en píxeles y escala de la cámara.
- Tono y duración de cada efecto de sonido.

## Criterios de aceptación

- Un partido completo se juega de principio a fin sin errores en la consola.
- Los jugadores se distinguen del campo y de la pelota en pantalla chica.
- Correr se reconoce con dos poses.
- La respuesta del control es inmediata.
- La carpeta de pruebas incluye una simulación de partido sin renderizado.
