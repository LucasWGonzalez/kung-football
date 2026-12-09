# Kung Football — personaje maestro y consistencia visual

Estado: implementación incremental en la rama `feat/personajes-cuerpo-maestro-v1`.
Referencia aprobada: lámina de Lucas v0.9 y sus sprites de movimiento inspirados en Goal 3. Mantener gráficos originales de Kung Football, no copiar la ROM.

## Regla visual

- **Un esqueleto corporal por pose**, compartido por los 90 futbolistas. No cambiar torso, brazos, piernas, pies o punto de apoyo para distinguir jugadores.
- **Identidad por cabeza**, conservando la mandíbula y la boca base: peinado, color de pelo, cejas, ojos, vello facial y tono de piel son parámetros del futbolista.
- **Ropa por club**: camiseta, franja/banda/rayas, pantalón, medias y guantes/buzo de arquero; no reinterpretar el cuerpo.
- **24 × 32 px parado** en la lámina v0.9; las poses horizontales requieren espacio suficiente y NO deben estirarse para encajar a la fuerza.
- Golpeado y electrocutado usan la **misma silueta de impacto**: electrocutado agrega rayos X/parpadeo, no un rostro alternativo; mareado sí tiene una reacción diferente.
- La comedia está en la secuencia: carreras exageradas, cabezazos, caídas, vueltas, llanto y festejos diferentes, no en reutilizar el sprite parado.

## Estado del código

- `src/render/lamina-data.ts`: 90 personajes de la lámina v0.9 (fuente existente).
- `src/render/lamina-poses-data.ts`: biblioteca de poses importadas; prioritaria al dibujar.
- `tools/cuerpos_comunes.py`: genera movimientos compartiendo el cuerpo de Boca, cambia cabeza y colores para los 17 equipos restantes.
- `src/render/poses.ts`: biblioteca corporal común dibujada por código y reutilizada como respaldo.
- `src/render/lamina.ts`: a falta de una pose importada, usa `buildPose` para las acciones mapeadas en `MASTER_BODY_FALLBACK`; evita girar o desplazar simplemente al personaje parado cuando hay un cuerpo válido. Las poses de la lámina siguen teniendo prioridad.
- `tests/render/master-body.test.ts`: comprueba que las equivalencias apunten a cuerpos disponibles y que el golpe/electro sean el mismo cuerpo.

## Aún pendiente (no confundir con implementado)

1. Crear sprites maestros definitivos revisados píxel por píxel para todas las poses del catálogo, especialmente las que hoy usan respaldo.
2. Verificar uno por uno los **90 rostros** contra fotos de los futbolistas reales. **Christian Bassedas tiene pelo**, no corresponde representarlo calvo. No alterar sus rasgos por suposiciones.
3. Inspeccionar las 90 combinaciones en una vista comparativa a escala nativa, con QA de mandíbula, cuello, colores y alineación de pies.
4. Validar las animaciones de golpe, mareado, electrocutado, llanto y festejos a velocidad real en el juego.
5. Ejecutar `npm test`, `npm run build` y una prueba visual en navegador/celular antes de integrar cambios en la rama jugable.

No se incluyen imágenes generadas por IA en este cambio: las láminas recientes son **referencias visuales**, no atlas de píxeles comprobados o segmentados para el motor.

## Auditoría histórica (8 diciembre 2026)

- 90 fichas de dirección artística histórica en `src/render/perfiles-historicos.ts`, una por jugador; **no todas son observaciones fotográficas**, distinguir `historical-proposal` de `photo-compared`.
- 90 identidades conservadas en `src/render/rostros.ts`; la corrección de Bassedas permanece como parche solo de cabeza.
- Archivo de auditoría visual: `docs/rostros90-auditoria.svg`.
- Informe y enlaces a las fuentes guardados en el Drive del proyecto: https://docs.google.com/document/d/1rV9KiiMLB6zeoBwAzSc2AoO2Orvk8DgG7p_9JAR6rsc/edit
- Próximo objetivo: fotos individuales identificadas y fechadas de los 89 pendientes, aprobación artística, regeneración de `LAMINA_POSES`, pruebas unitarias y visuales.

## Tercera pasada de fotos y comparación individual (8 diciembre 2026)
- Inventario: **90/90** jugadores asociados a sus sprites y fichas históricas.
- **21/90** cabezas cotejadas contra fotografías identificadas: **7 retocadas** exclusivamente en la cabeza y **14 conformes** sin modificar sus píxeles. **69/90** sin prueba fotográfica individual suficiente.
- Casos corregidos: Bassedas, Spontón, Garrafa Sánchez, Bianchi, Erviti, Heinze y Calderón.
- La hoja `docs/rostros90-auditoria.svg` distingue en amarillo (foto + cambio), verde (foto + conforme) y celeste (sin cotejo).
- La verificación se limita a atributos visibles relevantes en una cabeza 24×32: pelo, entrada, longitud, barba; **no constituye validación fotográfica integral de ojos, nariz y rostro ni de todas las animaciones**.
- Informe completo y fuentes: https://docs.google.com/document/d/1rV9KiiMLB6zeoBwAzSc2AoO2Orvk8DgG7p_9JAR6rsc/edit
- Pruebas locales y build pendientes; conexión GitHub no permite ejecutar comandos del repositorio en esta sesión.

## Cuarta pasada histórica — 8 diciembre 2026

- **34/90** fotografías de época cotejadas (13 nuevas respecto de la tercera pasada).
- **8 cabezas retocadas** acumuladas: Bassedas, Bianchi, Spontón, Garrafa Sánchez, Erviti, Heinze, Calderón y **Edgardo Bauza**.
- Bauza: se añadieron **22 píxeles de rulos** sobre el pelo, manteniendo mandíbula, boca y cuerpo maestro.
- **56/90 pendientes** de cotejo individual. Fotos revisadas ≠ retratos aprobados: Pavoni y Carrascosa requieren revisar el bigote y otros rostros todavía pueden necesitar retoques de detalle.
- Fuentes fotográficas y fichas en Google Drive: https://docs.google.com/document/d/1rV9KiiMLB6zeoBwAzSc2AoO2Orvk8DgG7p_9JAR6rsc/edit
- Antes de integrar, regenerar las poses `LAMINA_POSES` y ejecutar build/tests/QA visual.

## Quinta pasada histórica — 8 diciembre 2026
- **53/90** identidades cotejadas a nivel de peinado y silueta mediante fuentes visuales de etapa como futbolista (19 nuevas respecto de la cuarta tanda).
- Se mantienen **8** cabezas editadas por parches de píxeles, **45** rostros cotejados sin retoque y **37** todavía sin contraste individual. Esto no constituye aprobación integral de la semejanza ni de las animaciones.
- Fuentes y observaciones de 19 casos nuevos, más inventario de los 37 pendientes, en Google Drive: https://docs.google.com/document/d/1rV9KiiMLB6zeoBwAzSc2AoO2Orvk8DgG7p_9JAR6rsc/edit
- La galería `docs/rostros90-auditoria.svg` y las pruebas de estado fueron actualizadas. Faltan QA de ojos, nariz, cejas y barba, atlas animado, build y tests ejecutados.

## Sexta pasada de auditoría histórica — 8 diciembre 2026
- De los 56 que estaban pendientes, se añadieron **51 cotejos de rasgos dominantes** con referencias visuales de la época de jugador.
- Estado acumulado: **85/90** fichas con referencia fotográfica, **9** cabezas retocadas píxel a píxel, **5** sin contraste individual suficiente. La única cabeza retocada en la sexta tanda es **Sessa**, con vincha incorporada.
- Los 5 pendientes: Pedro Troglio, Norberto Scoponi, Carlos Barisio, Miguel Ángel Juárez y Nicolás Mainero. No declararlos verificados hasta poder identificar fotografías adecuadas.
- El registro fotográfico no garantiza semejanza total: aún faltan cotejos finos de barba, ojos, nariz y expresiones, y propagación a `LAMINA_POSES`.
- Informe y todas las fuentes: https://docs.google.com/document/d/1rV9KiiMLB6zeoBwAzSc2AoO2Orvk8DgG7p_9JAR6rsc/edit
- Rama de revisión, sin merge ni pruebas de build/juego ejecutadas.

## Cierre de referencias históricas y animaciones — 8 diciembre 2026, noche

Esta sección actualiza el recuento anterior de 85/90.

- **90 de 90 fichas**: ahora tienen referencia histórica de apariencia de su etapa de jugador y URL asociada. Se identificó un error en el nombre de Platense: **Guido Mainero**, no Nicolás Mainero; la documentación oficial del club de 2024 lo confirma.
- Los cinco que faltaban: Pedro Troglio (Gimnasia), Norberto Scoponi (Newell's), Carlos Barisio y Miguel Ángel Juárez (Ferro), y Guido Mainero (Platense). Las fotografías difieren en calidad y época; una fuente histórica no equivale a una cara aprobada.
- **9 sprites base con retoques de cabeza**. No se redibujaron cuerpos ni mandíbula maestra. La lista no equivale a 90 retratos redibujados.
- **Integración de animaciones**: `src/render/pose-head.ts` busca la cabeza original por orientación (0/90/180/270°, espejado y desplazamiento), comprueba coincidencia cromática y traslada únicamente píxeles revisados de la cabeza a `LAMINA_POSES` cuando existe reconocimiento fiable. La pose corporal original permanece intacta. Si falla la detección se conserva el sprite anterior sin deformaciones.
- **Validación puntual**: comprobación programática con 27 cuadros reales (`walkA`, `runA`, `kick` de los nueve jugadores retocados): 26 detecciones fiables y una pose no reconocida (patada de Bianchi), que se conserva sin alterar. Esta comprobación no reemplaza `npm test` ni pruebas visuales.
- Nuevos tests: `tests/render/pose-head.test.ts` y `tests/render/pose-head-real.test.ts`. Workflow de GitHub Actions: `.github/workflows/sprites-qa.yml` para `npm ci`, `npm test` y `npm run build`.
- **No hay ejecución de GitHub Actions confirmada**: las consultas a GitHub muestran 0 runs. Requiere habilitar/ejecutar CI en el repositorio y revisar las poses dudosas con una lámina visual en el juego antes del merge.
- El juego estable en `feat/8bit-v1` sigue sin modificarse. PR #1 en borrador.

## Validación CI confirmada — 8 de diciembre de 2026, cierre

- GitHub Actions completó con éxito el workflow Sprite QA: **14 archivos de tests aprobados, 87 pruebas aprobadas**; `npm run build` (TypeScript `tsc -b` y Vite) terminó correctamente.
- Ejecución verificable: https://github.com/LucasWGonzalez/kung-football/actions/runs/48208955924 · commit `e3e7a053f98ed40fed65e60c851067db262aa957`.
- Las fallas previas fueron solucionadas: cadenas con apóstrofes en notas históricas y expectativa equivocada sobre detección de cabeza de Bianchi. La detección real en la patada supera 0,94 de confianza.
- **No confundir CI aprobado con validación visual de todos los movimientos en una partida real**. El PR continúa en borrador hasta revisar la estética y el humor de las poses importadas.
