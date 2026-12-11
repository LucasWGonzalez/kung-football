# Movimientos de los jugadores — lista completa de Goal 3

Fuente: guía "FAQ/Move List" de Dammit9x (v1.0, 2008), secciones de controles, movimientos especiales y clima. Los festejos y el lateral no figuran en la guía; se agregan porque el juego los muestra.

Plantilla para dibujarlos: [plantilla-movimientos-boca.png](plantilla-movimientos-boca.png) (`tools/plantilla_movimientos.py` la arma para cualquier equipo). De pie 24×32, acostado 32×24, rodando 16×16; mirando a la derecha; ampliado 4× sin suavizar.

Cómo se dibujan (desde la v0.7.0): como en Goal 3, hay un solo juego de cuerpos. Son las poses que Lucas dibujó para Boca; los otros 17 equipos usan ese mismo cuerpo con los colores de su club y la cabeza de cada jugador (`tools/cuerpos_comunes.py`). Para mejorar una pose en los 18 equipos alcanza con redibujarla en Boca.

"En el juego": desde la v0.6.0 todas las jugadas están programadas menos el electrocutado (llega con el clima). Mientras Lucas no dibuja una pose, se ve su dibujo parado de la lámina girado o espejado (chilena cabeza abajo, palomita y patada voladora acostado, rodando girando, tornado dándose vuelta). "Clave" es el nombre de la pose en el juego (`POSE_KEYS`).

| Grupo | Pose | Cómo se hace en Goal 3 | En el juego |
|---|---|---|---|
| Moverse | Parado (guardia) | — | Sí (lámina v0.9) |
| Moverse | Caminar (`walkA`, `walkB`) | Cruz | Sí (cuadros propios, separados de correr) |
| Moverse | Correr (2 cuadros) | Doble toque | Sí |
| Moverse | Agachado (`crouch`) | Al caer de un salto o al levantarse | Sí |
| Saltos | Salto: subida y en el aire | A+B | Sí |
| Saltos | Parado sobre la pelota (`onball`) | Saltar y caer encima de la pelota; A+B salta llevándola (supertiro), A pasa, B tira, la cruz lo baja | Sí |
| Saltos | Sobre un compañero / con un compañero encima (`onmate`, `under`) | Saltar y caer sobre un compañero; A+B salta más alto, A pasa, B tira o chilena | Sí |
| Pelota | Pase / tiro | A / B | Sí |
| Pelota | Volea (`volley`) | B en el aire sin dirección | Sí |
| Pelota | Cabezazo (`header`) | Adelante/arriba/abajo + B en el aire con la pelota a la altura de la cabeza | Sí |
| Pelota | Chilena (`flip`) | Atrás + B en el aire | Sí |
| Pelota | Palomita (`diveHeader`) | B sin pelota con la pelota en el aire cerca | Sí |
| Pelota | Tornado (`tornadoA`, `tornadoB`) | Salto en carrera + B con la pelota en el aire; voltea a los rivales que toca | Sí |
| Pelota | Gambeta (`dribble`) | Corriendo con la pelota: arriba y abajo seguidos; mientras dura no se la pueden sacar | Sí |
| Defensa | Barrida | A con el rival con pelota | Sí |
| Defensa | Hombro (embestida) | B con el rival con pelota | Sí |
| Defensa | Patada voladora (`dropkick`) | Saltar + A con el rival con pelota | Sí |
| Golpes | Golpeado (sale despedido) | Al recibir un supertiro o un golpe | Sí |
| Golpes | Caído boca arriba | — | Sí |
| Golpes | Rodando (`roll`) | Mantener la cruz al caer | Sí |
| Golpes | Mareado | — | Sí (caño) |
| Golpes | Electrocutado (`electro`) | Rayo de la tormenta | Falta: llega con el clima |
| Pelota parada | Lateral (`throwin`) | — | Sí |
| Arquero | Con la pelota en las manos | La agarra al tocarla | Sí |
| Arquero | Saque con la mano (`throw`) | — | Sí |
| Arquero | Volada | Arriba/abajo + A o B | Sí |
| Arquero | Salto para atajar (`gkjump`) | Automático ante una pelota alta a su altura | Sí |
| Arquero | Puñetazo (`punch`) | Automático: a veces despeja de puño los supertiros | Sí |
| Festejos | Festejo (2 cuadros) | Después del gol | Sí |
| Festejos | Bronca (`sad`) | Al recibir un gol | Sí |

Otros de la guía que no necesitan pose nueva: sprint (correr más rápido), pase y tiro ordenados a un compañero, el arquero no se cae mientras ataja y no recibe golpes directos.

Clima de la guía, para más adelante: viento (cambia la velocidad), rayo (desmaya, voltea y electrifica la pelota), tornado (arrastra jugadores y pelota) y piso mojado (frena y pone la pelota azul y lenta).

## Auditoría de compatibilidad de sprites — 2026-12-10 (en revisión)

**Estado:** documentación auditada; **NO** hay reemplazos gráficos definitivos ni equivalencia cuadro a cuadro certificada contra la ROM.

### Hallazgos comprobados

- `docs/ANALISIS_ROM.md` documenta que el sprite original medido en la ROM es **16 × 32 px** y la versión anterior del motor tenía tests con esa medida. Las celdas artísticas de esta plantilla (24 × 32 de pie, 32 × 24 acostado, 16 × 16 rodando) no deben presentarse como medidas originales de la ROM. Revisar diferencia entre lienzo de importación, sprite visible y tamaño lógico del render antes de cambiar medidas.
- Las láminas ilustradas recientemente en el chat (jugador rojo y Boca) **no** constituyen un atlas importable: no tienen verificados los mismos IDs, cuadros de cada movimiento, duraciones, anclajes, transparencias ni dimensiones que exige el juego. No sustituir los activos existentes con esas imágenes.
- El estado v0.9.10 deja explícito que **electrocutado comparte la pose base de golpeado (`fall`)** y alterna la representación normal con un aspecto de rayos X. La última lámina muestra un esqueleto autónomo de pie: **incorrecto para este proyecto**. La deformación debe partir del mismo golpeado y conservar silueta, pivote y trayectoria.
- El estado v0.9.8 documenta **dos tipos distintos de llanto**, cada uno animado con dos cuadros: de pie a gritos y de rodillas golpeando el piso. La lámina reciente los sustituyó por dos personajes llorando de pie: **no reproduce el comportamiento definido**.
- El proceso actual ya dispone de `tools/cuerpos_comunes.py`, `tools/llanto_import.py`, plantillas Boca y un atlas de poses para 90 jugadores. **Corregir una base existente**, no rehacer las 90 variantes desde cero.

### Orden de reparación sin romper la versión jugable

1. Inventariar `POSE_KEYS`, archivos y cuadros efectivos en el código, distinguiendo estado funcional y visual.
2. Contrastar las secuencias con capturas o análisis medido de Goal 3; **el número exacto de cuadros originales sigue sin certificar**.
3. Prioridad 1: `fall` y su variante rayos X con idéntica pose; prioridad 2: ambos llantos en sus dos cuadros; prioridad 3: fallback de poses donde aparece el personaje parado girado.
4. Alinear pivotes y boxes, mantener la cabeza y uniformes de cada personaje, exportar sprites separados sin interpolación y validar en render y prueba jugable.
5. Nunca reemplazar activos de producción solo porque una lámina se parece al original. Guardar las comparaciones visuales como evidencia.

**Nota de alcance:** esta actualización es documental; no modifica el motor ni certifica pruebas nuevas.
