# Resultado de Playwright — Kung Football / Vélez

Fecha: **9 diciembre 2026**. Rama: `feat/sprite-visual-lab`. [PR #2](https://github.com/LucasWGonzalez/kung-football/pull/2).

## Evidencia técnica confirmada
- [Ejecución completa de GitHub Actions](https://github.com/LucasWGonzalez/kung-football/actions/runs/48425846144): **ÉXITO** en `validate` (Vitest, TypeScript y build Vite) y `visual` (Chromium/Playwright).
- Playwright comprobó **40 selecciones**: cinco figuras de Vélez —Chilavert, Trotta, Bassedas, Bianchi y Asad— por ocho movimientos: `stand`, `walkA`, `runA`, `kick`, `fall`, `electro`, `cryA`, `cryB`.
- Se guardaron **80 PNG** de sprites (original/actual), 1 captura general del laboratorio, 1 PNG exportado desde su botón y 1 reporte JSON (83 archivos). `resultado.json`: 40/40 selecciones válidas, **0 errores JavaScript** reportados.
- [Archivo ZIP con toda la evidencia en Drive](https://drive.google.com/file/d/1P-mRNWv4RlLepHfGk-ijMqhkPa9ctYbt/view), en la carpeta Kung Football.
- [Lámina de resumen de las cinco figuras](https://drive.google.com/file/d/1KUm1JoJReG0c_zFP6dF9IW9vMLm5A4JF/view).

## Observaciones visuales reales
1. La figura de cada jugador en parado y la pose de impacto mantienen peinados distintos. Hay que juzgar aún su parecido histórico a 1× en movimiento.
2. Para los **5 jugadores**, las capturas de `electro` y `fall` son pixel a pixel idénticas en el laboratorio: es la **misma silueta**, según el requisito. **El efecto de rayos X y parpadeo no se muestra en el laboratorio**, pues pertenece a la escena del partido; eso sigue requiriendo QA jugable.
3. Los cuadros de **llanto** conservan la acción caricaturesca (lágrimas, caída/arrodillado), pero se ven demasiado similares entre los cinco jugadores; revisar que la cabeza individual y el peinado permanezcan reconocibles dentro de cada cuadro de `cryA/A2` y `cryB/B2`. El test no certifica aún esta condición artística.
4. `fall` / `electro` aparecen como **respaldo del motor** en los cinco casos de Vélez, no como poses definitivas del atlas. La diferencia grande respecto del panel antiguo se explica porque el respaldo antiguo muestra el dibujo parado. No confundirla con una deformación provocada por retoques de cabeza.
5. En los movimientos importados, donde la cabeza ya tiene un parche de rostro, el render actual aplica transferencia solo al superar confianza suficiente. Los cuadros dudosos conservan el original. El resultado debe inspeccionarse visualmente en todos los personajes con parches.

## Criterio de continuación
- Revisar primero cuadros de llanto y diferenciar los rasgos faciales entre futbolistas.
- Verificar golpeado/electrocutado con **efecto eléctrico en la cancha**, no solo su cuerpo.
- Auditar las 40 poses de Vélez; la prueba automática actual muestrea 8 por personaje.
- Extender el robot de Chromium a los 90 personajes solo después de corregir o aprobar las diferencias encontradas en Vélez.

**Estado de integración:** PR #2 abierto en borrador, basado en `feat/personajes-cuerpo-maestro-v1`; no fusionado con `feat/8bit-v1`. Build verde y capturas disponibles no equivalen a aprobación artística.
