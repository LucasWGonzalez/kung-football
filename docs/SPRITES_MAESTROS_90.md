# Kung Football — Revisión del cuerpo maestro y 90 rostros

**Fecha:** 9 de diciembre de 2026. **Rama de prueba:** `feat/master-sprites-all-90`.
**Referencia visual:** imagen «KUNG FOOTBALL · CUERPO MAESTRO – PLANTILLA COMPLETA (36 POSES)» aportada en el proyecto.

## Qué cambia en la partida

- Los 90 jugadores (18 equipos por 5 posiciones) utilizan **su propio rostro y peinado corregido** con los cuerpos maestros comunes del proyecto, sin mezclar cabezas entre jugadores.
- El catálogo del motor tiene **40 identificadores de pose**, que corresponden a los 36 movimientos o estados de la referencia más sus variaciones de cuadros.
- Siete reacciones que antes caían en «parado girado» tienen un **dibujo completo nuevo**, reutilizable para cada jugador: golpeado, electrocutado, mareado, caído boca arriba, rodando, sobre compañero y compañero abajo.
- La pose **golpeado tiene dos siluetas** de impacto con expresión exagerada, brazos abiertos o levantados, rodillas dobladas y estrellas de golpe.
- La pose **electrocutado tiene tres siluetas diferentes**: cayendo hacia atrás, contraído y rígido con esqueleto visible. El esqueleto, los ojos y los relámpagos forman parte del sprite **antes** de aplicar los destellos opcionales del partido; no es una caída con filtro.
- Se ajustó el tamaño de las reacciones a **40×38 px**, incluidos el aura y los puños, manteniendo la cabeza individual de **24×15 px nativos**, sin suavizado. Las figuras paradas originales continúan en 24×32.
- Las otras poses del atlas original se mantienen intactas y se revisan sus cabezas con los parches existentes de `pose-head.ts`.
- Cuando la importación no provee un cuadro exacto, `SAME_PLAYER_POSE_ALIASES` reutiliza una pose semejante **del mismo futbolista**, sin girar la figura parada. En el laboratorio se indica cuál es un sustituto.

## Importante: fidelidad respecto de la imagen maestra

La referencia aportada es una lámina ilustrativa y no incluye archivos editables de cada sprite individual. Las nuevas reacciones son **diseños de píxeles de código basados en su proporción, expresión y estructura**, no una extracción exacta de los píxeles de la imagen comprimida. Los cuadros sustitutos tampoco son copias exactas de las 36 poses de la lámina; siguen identificados como pendientes de una producción maestra definitiva.

Las reacciones usan un solo cuerpo por cuadro, con variación de cara, pelo, tono de piel, camiseta y guantes para cada personaje; las figuras especiales más anchas admiten el movimiento cartoon y el aura fuera de la caja 24×32 del jugador parado.

## Cómo comprobarlo

1. Abrir `npm run dev`, ir a `/?lab`. Seleccionar equipo y jugador; por defecto se muestra Vélez.
2. «Golpeado» muestra los **dos cuadros distintos**; «Electrocutado», los **tres cuadros completos**. Pausar, observar a 8×, comprobar que no aparezcan cabezas ajenas ni partes del cuerpo rotadas desde el sprite parado.
3. Ajustar FPS y recorrer todas las poses: el laboratorio distingue sprites maestros, cuadros importados y alternativas del mismo futbolista.
4. En la partida comprobar los rayos X/destellos adicionales del estado electro y el tamaño de las reacciones cerca de otros jugadores.
5. Descargar los artifacts de GitHub Actions: galería de **90 golpeados y 90 electrocutados**, y el test de **630 reacciones maestras**. Validaciones unitarias verifican **90×40 = 3.600** combinaciones con un cuerpo del mismo jugador o uno de los maestros especiales.

## Criterios antes de fusionar

- Ejecutar pruebas y compilación TypeScript/Vite con CI en verde.
- Comprobar la estética frente a la lámina: silueta cómica, ojos exagerados, fuerza del impacto y tres fases distintas de electricidad.
- Corregir cuadros sustitutos restantes con atlas maestro definitivo para que el catálogo tenga realmente los 40 dibujos propios si se exige equivalencia exacta.
- Validación visual de una partida, incluidas colisiones y animación con desplazamiento.
- **No modificar ni fusionar en `feat/8bit-v1` hasta esta aprobación.**
