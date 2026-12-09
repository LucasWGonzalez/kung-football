# Laboratorio visual de sprites — Kung Football

## Objetivo
Validar a escala de píxel el mismo arte que usa el juego, comparando la lámina v0.9 con el resultado actual. Primera tanda: Chilavert, Trotta, Bassedas, Bianchi y Asad (Vélez). La interfaz ya permite elegir cualquiera de los 90 futbolistas.

## Abrirlo
```bash
npm ci
npm run dev
```
Ingresar a `http://localhost:5173/?lab` (la consola de Vite informa el puerto real). Para volver al partido, pulsar «Volver al partido».

## Controles
- Equipo y jugador (18 × 5), con Vélez seleccionado inicialmente.
- Movimiento: 23 grupos que cubren los **40 códigos de pose** del juego, incluidos electrocutado, mareado, golpeado, llanto parado A/A2 y arrodillado B/B2.
- Cuadro y controles reproducir/pausar, anterior/siguiente, 1–12 FPS.
- Dos paneles: **ORIGINAL** desde la lámina/atlas importado y **ACTUAL** desde la función de render del partido.
- Rejilla opcional 8× y espejo; descarga de comparación PNG.
- Indicador de atlas real vs movimiento de respaldo. Las poses de respaldo pueden variar en el cuerpo: se distinguen antes de aprobarlas.
- El laboratorio no reemplaza el efecto relámpago del campo: electrocutado comparte silueta de golpeado y el efecto rayos X/parpadeo se procesa en la escena del partido.

## Prueba automatizada en Chromium
El archivo `tools/visual-sprite-lab.mjs` inicia Vite, abre `/?lab`, pausa la animación y recorre **5 personajes × 8 movimientos = 40 combinaciones**. Para cada una:
- valida selector y diagnóstico;
- captura ambos paneles, antes y después;
- informa errores JavaScript de navegador;
- toma captura general y prueba exportar PNG;
- guarda `resultado.json` y las imágenes bajo `artifacts/sprite-lab/`.

El workflow `.github/workflows/sprites-qa.yml` tiene dos trabajos: `validate` (Vitest y build) y `visual` (Playwright/Chromium en Ubuntu 24.04), y adjunta las capturas como artifact `kung-football-velez-visual-qa` en GitHub Actions. Descargar ese artifact desde la ejecución correspondiente para inspección. Las capturas son evidencia visual; **no se afirma aprobado el aspecto sin revisarlas**.

## Criterios de aprobación
1. **Cuerpo maestro**: no cambiar volumen de brazos/torso/piernas entre personajes en la misma pose.
2. **Parecido**: melena, entradas, barba, cejas y rasgos característicos de cada jugador, con mandíbula y boca base intactas.
3. **Animación**: las dos fases de caminar, correr, festejar y llorar deben diferenciarse; la versión golpeada y electrocutada usa la misma silueta con distinto efecto.
4. **Integridad**: no cortar pies ni cabeza, no mezclar colores de clubes o guantes de arquero; no reescalar arte.
5. **Legibilidad**: los 40 códigos de pose han de ser identificables también en movimiento, no solo en una lámina detenida.

## Estado
Experimento separado en `feat/sprite-visual-lab`, basado en `feat/personajes-cuerpo-maestro-v1`. No modifica `feat/8bit-v1` ni publica una versión jugable. Antes de integrar, revisar capturas del trabajo visual y controlar en partido las expresiones exageradas, golpes y electricidad.
