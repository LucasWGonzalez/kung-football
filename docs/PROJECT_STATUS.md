# Kung Football 8 bits — Estado del proyecto

Rama: `feat/8bit-v1` · Versión: **0.9.10 (electrocutado con el dibujo de golpeado)** · Actualizado: 8 de diciembre de 2026

"Verificado" significa que hay una prueba automática o una revisión en navegador que lo respalda.

Referencias: [análisis de la ROM](ANALISIS_ROM.md) · [diseño](superpowers/specs/2026-11-30-kung-football-8bit-design.md)

## Trabajo experimental pendiente de integración — rostros 90/90 (8 diciembre, noche)

- **Rama de trabajo separada**: `feat/personajes-cuerpo-maestro-v1`, PR #1 en borrador; no modificar aún la versión estable 0.9.10 de `feat/8bit-v1`.
- 90/90 futbolistas tienen ahora identidad y referencia fotográfica o histórica de época en `src/render/rostros.ts` y `src/render/perfiles-historicos.ts`. Nombre corregido: Guido Mainero de Platense (no Nicolás).
- 9 personajes tienen parches de cabeza en píxeles; el cuerpo maestro y las poses originales se preservan.
- Integración de cabeza corregida en animaciones por detección de traslación/giro/espejado: `src/render/pose-head.ts` + `src/render/lamina.ts`. Si la coincidencia es insuficiente se usa el cuadro anterior sin tocarlo.
- Comprobación exploratoria sobre 27 cuadros de caminar/correr/patear: **26 reconocidos**, 1 no reconocido (Bianchi pateando). No se verificaron todavía los demás centenares de cuadros ni el resultado visual en juego.
- Se agregaron tests y GitHub Actions para `npm test` y `npm run build`, pero no hay resultado de ejecución verificable: **no marcar build, tests ni integración como aprobados**.
- Referencias y bitácora: [Auditoría histórica en Drive](https://docs.google.com/document/d/1rV9KiiMLB6zeoBwAzSc2AoO2Orvk8DgG7p_9JAR6rsc/edit).

## Qué cambió en 0.9.10

- Lucas: el electrocutado "tiene que ser el mismo que cuando se golpean". Ahora el electrocutado usa el dibujo de golpeado (`fall`) con el parpadeo de rayos X encima, como en Goal 3.
- Plantilla para pedir el dibujo nuevo a la otra IA: [plantilla-golpe-electro.png](plantilla-golpe-electro.png), con las bases de hoy (parado, golpeado y en el piso de Boca) y dos cuadros para dibujar: **golpeado** (colores normales) y el **mismo golpeado en rayos X** (esqueleto). Un solo dibujo sirve para los golpes y para el rayo; cuando llegue se pasa a los 90 jugadores.

## Qué cambió en 0.9.9

- Lucas: lluvia, viento y rayos "medio flojos"; el trueno tiene que electrocutar a los jugadores, con la misma imagen para el rayo y la pelota electrificada.
- **Rayo**: la sombra de la nube crece y parpadea, y al final saltan chispitas del piso; cae un rayo grueso con ramas, con fogonazo, un instante oscuro y otro fogonazo; la imagen tiembla; queda una marca quemada con humo unos segundos. En la tormenta el cielo está más oscuro y hay relámpagos lejanos.
- **El rayo electrocuta de verdad**: apunta a un jugador cerca de la pelota (la sombra avisa ~1 s antes para escapar), radio más grande y rayos más seguidos. Medido: 10 rayos y 7 electrocutados en un partido IA contra IA en El Gigantito.
- **Electrocutado como en Goal 3**: parpadea entre su dibujo y una versión "rayos X" (contorno blanco, cuerpo oscuro, detalles amarillos), tiembla y lo rodean rayitos en zigzag. Es el mismo para el rayo y para la pelota electrificada, que ahora también electrocuta al que le pega, no solo al que la agarra. Dura un poco más (1 s).
- **Lluvia**: dos capas (gotas finitas atrás, chorros largos adelante, inclinados por el viento), salpicaduras que se abren en anillo, cortinas de agua que cruzan la pantalla y cielo más oscuro.
- **Viento**: corrientes de aire (rayas blancas largas con sombra, que se enrulan en la ráfaga), pasto o tierra volando bajito, más hojas y hojas grandes cerca de la cámara. Manga de viento arriba a la izquierda que muestra hacia dónde sopla y qué tan fuerte.
- En el modo demo el partido queda en `window.__match` para revisar efectos desde la consola.
- Revisión: [clima-v2.png](clima-v2.png) y [electrocutado.gif](electrocutado.gif).

## Qué cambió en 0.9.8

- Lucas: "son dos distintos... en Goal 3 eran dos sprites distintos" y pidió un movimiento chico de píxeles, las lágrimas y el signo de admiración animados.
- Ya no es una secuencia: son **dos llantos distintos**. Cada jugador hace uno (la mitad llora parado a los gritos, la otra mitad de rodillas golpeando el piso) y alterna dos cuadros cada 8 (unas 8 veces por segundo).
- `tools/llanto_import.py` arma el segundo cuadro de cada dibujo moviendo píxeles: **parado**, la cabeza baja un píxel (sollozo) y las lágrimas que vuelan saltan hacia afuera y abajo; **de rodillas**, la cabeza y la espalda bajan un píxel (golpe), los signos de admiración suben uno y las lágrimas salpican. Las lágrimas pegadas a la cara se mueven con la cabeza.
- Arreglado: a los arqueros les tomaba el naranja del buzo como color de piel.
- Revisión: [llanto-dos-animaciones.png](llanto-dos-animaciones.png), [llanto-loop.gif](llanto-loop.gif) y [en el partido](llanto-animado.gif).

## Qué cambió en 0.9.7

- **Llanto dibujado por Lucas** (`assets-src/llanto-lucas.png`, hecho con otra IA): dos cuadros, parado llorando a gritos con los puños en los ojos, y de rodillas golpeando el piso. `tools/llanto_import.py` los lleva a su tamaño real (grilla de 32×35, ~21,4×24,8 por píxel), separa cada color en su parte y los pinta para los 90 jugadores: camiseta de su club (con franja, rayas, banda, mitades), pantalón, medias, y el pelo y la piel de cada uno; los arqueros de naranja. La cara (de frente, llorando) es la misma para todos.
- En el partido es una secuencia: al recibir el gol lloran parados y, a los ~1,2 s, se tiran de rodillas (cada uno en un momento un poco distinto). Las lágrimas por código de la 0.9.5 ya no se usan. Revisión: [llanto-lucas-en-juego.png](llanto-lucas-en-juego.png).

## Qué cambió en 0.9.6

- Lucas: el llanto de la 0.9.5 "es muy malo, tiene que tener una animación particular". Las lágrimas por código sobre la pose de triste no alcanzan: hace falta una animación dibujada.
- El juego ya está listo para recibirla: dos poses nuevas, **cryA** y **cryB** ("llorar 1" y "llorar 2"), que se alternan cada 10 cuadros mientras el rival festeja. Mientras no estén dibujadas se ve la pose de triste con las lágrimas por código; cuando estén, las lágrimas por código se apagan (el dibujo trae las suyas).
- Plantilla para dibujarla: [plantilla-llanto.png](plantilla-llanto.png) (24×32 ampliado 8×, mirando a la derecha, con el volante de Boca de referencia). Se carga con `poses_import.py` y se pasa a los 18 equipos con `cuerpos_comunes.py`, como los demás movimientos.

## Qué cambió en 0.9.5

- **Llanto después del gol, como en Goal 3** (pedido de Lucas): los jugadores del equipo que se comió el gol, además de la pose de triste, lloran con dos chorros de lágrimas que salen de los ojos en arco hacia los costados y salpican el piso, y tiemblan con el sollozo. Solo es dibujo (`drawTears` en `src/render/scene.ts`). Revisión: [llanto-gol.png](llanto-gol.png).

## Qué cambió en 0.9.4

- **Palermo ya no cambia de color** (Lucas lo vio jugando): en 10 poses de la plantilla venía con camiseta blanca y pelo oscuro (correr, caminar, patear, gambeta, sobre la pelota, palomita, patada voladora, chilena y lateral). Las 8 que se pudieron armar ahora usan el cuerpo del volante de Boca con la cabeza de Palermo (`ONLY=ribera:DEL python3 tools/cuerpos_comunes.py …`); en chilena y lateral se ve su dibujo parado girado. Revisión: [palermo-corregido.png](palermo-corregido.png).
- **Ayuda para el supertiro**: cuando el capitán salta con la pelota, en el momento justo para apretar B aparece un destello amarillo sobre su cabeza. Así se puede hacer el Reloj de Arena de Riquelme (o el supertiro de cualquier capitán) sin adivinar.

## Qué cambió en 0.9.3

- **Bordes limpios en los jugadores** (Lucas: "hay algunos píxeles raros alrededor de los jugadores"): eran restos del fondo de la plantilla de movimientos, que vino suavizada: un halo gris o celeste grisáceo y puntitos blancos pegados al contorno. `tools/limpiar_bordes.py` los saca de las 1818 poses: píxeles de color fondo que tocan el exterior, blancos que sobresalen del contorno y grupitos sueltos de hasta 4 píxeles. No toca la pelota en las poses que la traen dibujada ni los blancos de las camisetas. Se corre una sola vez sobre lo que generan `poses_import.py` y `cuerpos_comunes.py`. Revisión: [bordes-y-letra.png](bordes-y-letra.png).
- **Letra nueva, gruesa como la de Goal 3** (Lucas: "la tipografía de la cancha está muy sencilla"): fuente propia de 7×7 con trazos de dos píxeles (`drawBold` en `src/render/font.ts`). Los carteles grandes (SAQUE, GOL, FINAL, ENTRETIEMPO, el nombre del estadio, los saques) van con contorno negro, sombra y dos tonos; los carteles de publicidad y los títulos del menú también la usan. Los carteles se agrandaron para que entre el nombre del estadio. El panel de abajo sigue con la letra chica porque los nombres no entrarían.

## Qué cambió en 0.9.2

- **La tribuna es la que dibujó Lucas** (`assets-src/tribuna-lucas.png`, hecha con otra IA). Vino como pixel art agrandado (~8,6×9,4 por píxel); `tools/tribuna_import.py` toma el centro de cada bloque y pasa cada píxel a su parte (contorno, pelo, piel, camiseta, sombras), así queda nítida a su tamaño real: 168×79, unos 7 filas de hinchas de 12×12. Se guarda en `src/render/tribuna-data.ts`.
- En el juego se repite a lo ancho (espejada, para que no se note el corte) y la camiseta toma los colores del local: azul y oro en Boca, blanco y rojo en River, etc. Los hinchas saltan de a grupos y en el gol saltan todos.
- La cámara sube un poco más arriba del lateral para que se vea más tribuna, como en Goal 3.
- Reemplaza a los hinchas armados por código de la 0.9.1. Revisión: [tribuna-lucas-en-juego.png](tribuna-lucas-en-juego.png).

## Qué cambió en 0.9.1

- **Caras del panel enteras** (Lucas: "las caras en el detalle inferior están cortadas"): el recuadro se agrandó a 24×26 y muestra la cabeza completa del dibujo de la lámina, centrada. La barra del especial pasó abajo de la cara.
- **Tribuna con hinchas como en Goal 3**: cada hincha es un muñequito de 8×10 con cabeza grande, pelo, ojos y la camiseta del local; filas corridas, alguna bandera, y de a ratos alguno salta y levanta los brazos. En el gol y al salir a la cancha saltan todos. Revisión: [tribuna-y-panel.png](tribuna-y-panel.png).

## Qué cambió en 0.9.0

- **Clima como en Goal 3** (pedido de Lucas: "el viento y cosas así, hojas"): viento con ráfagas (River), viento con hojas (Gimnasia), remolino con mini tornado que levanta jugadores y pelota (Racing), lluvia con charcos que crecen (Independiente), tormenta con rayos que electrocutan y electrifican la pelota (Central), niebla (Platense), polvo (Talleres, Belgrano), calor (Newell's) y el tren del Tablón (Ferro). Tabla completa en [CANCHAS_Y_CLASICOS.md](CANCHAS_Y_CLASICOS.md). Revisión: [clima-y-pelota.png](clima-y-pelota.png).
- **Electrocutado**: la jugada de Goal 3 que faltaba. Queda en el piso con el cuerpo parpadeando y rayitos.
- **Pelota nueva**: redonda, con contorno, sombra y gajos que giran según lo que rueda. La sombra se achica cuanto más alta va. Se aplasta al picar y levanta polvo, pasto o agua según el piso. Al patear sale una estrellita; en los tiros fuertes deja estela y rayitas. Mojada se pone azul y electrificada tira chispas.
- **Tiros con efecto**: después de patear, arriba o abajo hace doblar la pelota mientras vuela. La IA también le pega con efecto a veces.
- Arreglado: en el aire la pelota se frenaba del todo si iba muy despacio; ahora el viento la puede empujar de a poco.
- 7 pruebas nuevas de clima y efecto: 65/65.

## Qué cambió en 0.8.0

- **Tipos de terreno aprobados por Lucas**: tierra, pasto, pasto alto, pasto duro, pasto mojado, potrero, arena y barro (`src/engine/terrain.ts`). Cambian cómo rueda y pica la pelota, cuánto corren los jugadores y cuánto resbala una barrida; en potrero algunos piques salen torcidos. Canchas mixtas: Banfield (peladas de tierra) y Ferro (arena en las áreas). Detalle en [CANCHAS_Y_CLASICOS.md](CANCHAS_Y_CLASICOS.md).
- **Las 18 canchas en el juego**, cada una con su terreno, se eligen en el menú. Boca y Argentinos son más angostas.
- **Dibujo nuevo de la cancha** (Lucas: "quedaron muy feas"): en vez de ruido marrón, el piso se arma con dibujos chicos que se repiten, como en la NES, con un dibujo propio para cada terreno; líneas de cal de dos píxeles, parejas y con sombra; punto del penal y del medio; tribuna con hinchas en los colores del local y carteles con el nombre del estadio. Revisión: [canchas-18.png](canchas-18.png) y [captura en partido](captura-canchas-boca.png).
- 3 pruebas nuevas de terreno: 58/58.
- Falta: los efectos propios de cada estadio y el clima (lluvia, rayos, niebla, polvo, calor, tornado), salvo los de La Bombonchera y El Monumentazo, que ya estaban.

## Qué cambió en 0.7.0

- **Cuerpo común, como en Goal 3**: idea de Lucas. Goal 3 tiene un solo juego de cuerpos animados; cada equipo cambia la paleta y cada jugador pone su cabeza. `tools/cuerpos_comunes.py` lo hace con las poses que Lucas dibujó para Boca: toma el cuerpo del volante (los de campo) y del arquero (los arqueros), ubica en cada pose dónde está la cabeza de Boca (posición y giro), la cambia por la cabeza del jugador de la lámina v0.9, pasa la camiseta y el pantalón a los colores del club con su dibujo (franja, rayas, banda o mitades) y la piel al tono del jugador.
- Resultado: los 17 equipos que faltaban tienen movimientos (1683 poses) sin dibujar nada nuevo. Boca conserva sus 5 jugadores dibujados uno por uno. Revisión: [movimientos-17-equipos.png](movimientos-17-equipos.png).
- Las poses donde no se pudo ubicar bien la cabeza de Boca (agachado, chilena, barrida, caída, en el piso, rodando, lateral y alguna más) y las que vinieron con pelota de más (mareado, electrocutado, sobre/bajo un compañero) siguen con el dibujo parado girado. Se arreglan con una sola pose bien dibujada de Boca, que se copia sola a los 18.
- El juego pesa más (2,5 MB, 0,8 MB comprimido) por las 1818 poses; se puede achicar más adelante.

## Qué cambió en 0.6.1

- **Boca ya tiene sus movimientos dibujados por Lucas** (plantilla de 36 poses que mandó el 7/12). `tools/poses_import.py` recorta cada pose, la lleva al tamaño del juego con la misma escala para todas (la plantilla vino suavizada y a escala no entera) y pasa cada píxel al color más parecido de la paleta de ese jugador en la lámina v0.9, así quedan nítidas y con sus colores. 135 poses cargadas en `src/render/lamina-poses-data.ts`. Revisión: [movimientos-boca-cargados.png](movimientos-boca-cargados.png).
- Cuando el dibujo ya trae la pelota (sobre la pelota, gambeta, arquero con la pelota), el juego no dibuja otra encima.
- Quedaron afuera por ahora: mareado y electrocutado (traen una pelota que en esa jugada no está) y "sobre un compañero" / "con un compañero encima" (las dos filas vinieron casi iguales y con pelota). En esas se sigue viendo el dibujo parado.
- Para que Lucas corrija en su plantilla: Palermo (DEL) en correr 1 y 2, chilena y palomita aparece con pelo oscuro y camiseta blanca; el DEF y el ENG cambian de colores de camiseta en correr 2.

## Qué cambió en 0.6.0

- **Jugadas de Goal 3 que faltaban** (`src/engine/moves.ts`), con los controles de la guía: cabezazo (cruz + B en el aire), chilena (atrás + B en el aire), volea, tornado (B en un salto en carrera; voltea rivales), palomita (B a una pelota en el aire), gambeta (corriendo con la pelota, arriba y abajo seguidos; no te la sacan), patada voladora (saltar + A contra el que la tiene), pararse sobre la pelota y sobre un compañero (desde ahí A+B salta más alto), rodar al caer con la cruz apretada, agachado al caer o levantarse, y caminar con cuadros propios.
- Arquero: salta a atajar las pelotas altas, a veces despeja de puño los supertiros y saca con la mano. Lateral con su pose. Después de un gol, los que lo recibieron quedan con bronca.
- La IA usa casi todas: cabezazo y volea, tornado, palomita, gambeta, patada voladora, rodar, y el arquero las suyas. Contado en cuatro partidos completos.
- Hasta que Lucas dibuje cada pose, se ve su dibujo parado girado o espejado según la jugada (chilena cabeza abajo, palomita acostado, rodando girando, tornado dándose vuelta), así nada se ve roto.
- La plantilla de movimientos muestra la clave de cada pose en el juego; están todas listas para recibir los dibujos.
- 17 pruebas nuevas (`tests/engine/moves.test.ts`): 54/54.
- Medido: unos 10 goles por partido de 4 minutos entre la IA, igual que antes de este cambio (mismos partidos de prueba). Queda para el balance cuando Lucas juegue.

## Qué cambió en 0.5.1

- Lucas dijo que los cuerpos armados por código de la 0.5.0 se veían "muy rotos". Se sacaron del juego: en todas las poses se ve su dibujo de la lámina tal cual (al correr rebota un píxel; caído se ve girado 90° exactos, sin deformar). El código de `src/render/poses.ts` queda guardado pero no se usa.
- Plantilla para que Lucas dibuje los movimientos: [plantilla-movimientos-boca.png](plantilla-movimientos-boca.png), con la **lista completa de Goal 3: 36 poses** en 8 grupos (moverse, saltos, pelota, defensa, golpes, pelota parada, arquero y festejos). Detalle y qué falta programar: [MOVIMIENTOS_JUGADORES.md](MOVIMIENTOS_JUGADORES.md). De pie 24×32, acostado 32×24, rodando 16×16, mirando a la derecha, ampliado 4×. Cuando mande cada equipo dibujado, se carga píxel por píxel en `LAMINA_POSES` (`src/render/lamina.ts`) y reemplaza a su dibujo parado en esa pose.

## Qué cambió en 0.5.0 (descartado en 0.5.1)

- **Movimientos de todos los jugadores**: correr (dos cuadros), patear, saltar, cabezazo, festejar, embestir, arquero con la pelota, barrida, caída, en el piso y volada del arquero. Parado sigue siendo el dibujo de la lámina tal cual. En las demás poses va la cabeza de su dibujo, sin tocar, sobre un cuerpo dibujado con su estilo: contorno negro grueso, sombra abajo a la derecha, puños grandes, botines grises, la piel de cada jugador y la camiseta de cada club con su dibujo (rayas, franja, banda, mitades, V). Los arqueros van de naranja con guantes blancos. Código: `src/render/poses.ts`. Hoja de Boca: [movimientos-boca.png](movimientos-boca.png).
- Prueba nueva: los 90 jugadores tienen todas las poses y la cabeza entra entera en cada cuadro.
- `tools/poses-sheet.ts` + `tools/poses_sheet_png.py` arman la hoja de movimientos de cualquier equipo para revisarla.

## Qué cambió en 0.4.0

- **Fútbol 5**: cada equipo tiene arquero (ARQ), defensor (DEF), volante (VOL), enganche (ENG) y delantero (DEL). El saque y las posiciones de la IA van por puesto; el que no saca espera fuera del círculo y el saque va al compañero más cercano.
- **Los 18 equipos de la lámina**, con los 90 jugadores, su puesto y su estrella ([planteles](PLANTELES.md)). Se eligen en el menú. Las camisetas siguen los colores de cada club: rayas (Racing, San Lorenzo, Estudiantes, Talleres, Central, Banfield), mitades (Newell's), V (Vélez, Huracán), franja (Boca, Gimnasia, Platense, Argentinos) y banda (River).
- **Los personajes son los de la lámina "Planteles v0.9" de Lucas, píxel por píxel.** Su lámina es pixel art de 24×32 ampliado 4×; `tools/lamina_v09.py` toma cada píxel nativo y lo guarda en `src/render/lamina-data.ts`, sin achicar ni suavizar, así que en el juego se ven nítidos e idénticos. Nombres, puestos, estrellas y arqueros de naranja son los de su lámina ([planteles](PLANTELES.md)). La cara del panel también es la suya. Revisión: [planteles-lamina.png](planteles-lamina.png) y [Boca–River en partido](captura-boca-river.png).
- Intentos anteriores del mismo día descartados: dos dibujados por código ("no se parecen en nada") y uno recortado de la primera lámina (borrosa, achicada).
- Arreglado: los sprites se guardaban por número de jugador y, al empezar otro partido con otros equipos, podían reaparecer los del partido anterior.
- El panel muestra el puesto de la estrella (ENG, DEL…).
- `?demo&home=newells&away=central` juega cualquier cruce IA contra IA.
- Kung FC (equipo de prueba) tiene a "Zarpa".
- Los 16 equipos nuevos usan por ahora el supertiro genérico; sus especiales y canchas vienen después.

## Qué cambió en 0.3.0

- Pantalla de elección: tu equipo, rival y cancha. El dueño de la cancha juega de local.
- Primeros dos equipos parodia: **LA RIBERA** (azul con franja oro) y **NUÑEZ** (blanco con banda roja). Nombres de barrio; se cambian en `src/engine/teams.ts`.
- Estrellas con su supertiro (la pelota se transforma): **Riquelmo** con *Reloj de arena* (la pelota queda quieta en el aire y sale disparada) y **Labrona** con *Banda roja* (abre hacia afuera del palo y corta en diagonal).
- Especiales de juego con barra que se llena con pases, quites y tiros: **Caño** (la pelota se achica, pasa entre las piernas y el rival queda mareado) y **Globito** (globo altísimo que flota y cae sobre el arco; el arquero lo ataja 4 de cada 10). Se activan corriendo con la pelota y la barra llena: Caño con A, Globito con B.
- Movimientos de equipo: **Pared rápida** (La Ribera: el compañero devuelve al toque el pase del capitán que corre) y **Media vuelta** (Nuñez: los compañeros deciden y pasan más rápido).
- Canchas: **La Bombonchera** (más angosta; cada 9 s "late": la imagen tiembla, la pelota pica raro y el visitante corre más lento) y **El Monumentazo** (la pelota rueda más; viento del río que cambia y frena al visitante que corre en contra).
- Arreglado: el arquero que recogía una pelota lenta del piso se quedaba con ella para siempre.
- Camisetas con franja o banda: el cuerpo usa 5 colores (en la NES serían dos subpaletas).

## Qué cambió en 0.2.0

La versión 0.1 era un prototipo genérico. La 0.2 se rehízo desde cero con las mediciones de Goal 3 tomadas en el emulador y las reglas de la guía FAQ: misma cancha, formación, velocidades, salto, tiros, reloj y controles. Gráficos, nombres y sonidos son propios (no se copió nada del original).

## Verificado

| Qué | Cómo |
|---|---|
| 65/65 pruebas automáticas | `npx vitest run` |
| Viento que empuja la pelota, charcos que la frenan y mojan, rayos que electrocutan, tornado que levanta jugadores, tiro con efecto que dobla, y partidos enteros con cada clima | `tests/engine/weather.test.ts` |
| Rayo, tornado, hojas, lluvia, niebla, polvo y pelota nueva en Chrome, sin errores | Chrome sin interfaz y capturas del lienzo |
| Las 18 canchas con dueño y terreno; la pelota rueda menos en barro y más en pasto mojado; arena en las áreas de Ferro y peladas en Banfield | `tests/engine/terrain.test.ts` |
| Las poses cargadas de Boca son poses del juego, de jugadores de la lámina y de tamaño razonable | `tests/render/poses.test.ts` |
| Cada jugada nueva (cabezazo, chilena, tornado, palomita, gambeta, patada voladora, sobre la pelota, sobre un compañero, rodar, agachado, arquero, bronca, lateral) y que la IA las use | `tests/engine/moves.test.ts` |
| 90 jugadores × 12 poses, con la cabeza entera en cada cuadro | `tests/render/poses.test.ts` |
| 18 equipos de 5 con un arquero, una estrella y un puesto de cada uno; colores válidos; perfiles con la misma suma; los 9 clásicos juegan un minuto sin trabarse | `tests/engine/planteles.test.ts` |
| Menú recorre los 18 equipos; Lepra–Arroyito en Chrome sin errores | Chrome sin interfaz y capturas |
| Especiales, barra, pared, canchas y menú de 0.3.0 | `tests/engine/parodia.test.ts` |
| Menú, partido La Ribera–Nuñez y demo sin errores de consola | Chrome sin interfaz y capturas |
| Tipos y compilación | `npx tsc --noEmit -p .` y `npx vite build` |
| Formación de saque de fútbol 5 por puesto y el saque espera al jugador | `tests/engine/match.test.ts` |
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
- Con pelota: A pasa, B tira (B con solo arriba/abajo = globo). Corriendo con pelota, A+B salta llevándola; B en el punto más alto = supertiro. Corriendo con pelota, arriba y abajo seguidos = gambeta.
- En el aire sin pelota: B = volea; cruz adelante/arriba/abajo + B = cabezazo; atrás + B = chilena; si saltaste corriendo, B = tornado; A contra el que tiene la pelota = patada voladora. Sin saltar, B a una pelota en el aire = palomita.
- Caer sobre la pelota o sobre un compañero te deja parado arriba: A+B salta más alto. Al caer golpeado, mantené la cruz para rodar.
- Sin pelota: si un rival la tiene, A = barrida y B = embestida (si está lejos, se lo ordena a un compañero). Si la tiene un compañero, A le pide el pase y B le ordena tirar.
- Especial de juego: con la barra llena (parpadea en el panel), correr con la pelota y apretar A o B según el especial.
- `?demo` en la dirección: La Ribera–Nuñez IA contra IA. `?speed=4` lo acelera; `&stadium=monumentazo` cambia la cancha.

## Implementado, no verificado

- Sensación de juego: nadie jugó todavía un partido completo.
- Teléfono real: solo se probó la emulación táctil.
- Sonido: programado, sin comprobar que suene.

## Diseño del modo parodia (18 planteles cargados; especiales completos en La Ribera y Nuñez)

- [Canchas y clásicos](CANCHAS_Y_CLASICOS.md): 18 estadios parodia aprobados; 9 clásicos con versión de local y de visitante.
- [Estrellas y especiales](ESTRELLAS_Y_ESPECIALES.md): una estrella por equipo con supertiro y especial (la pelota se transforma), movimiento de equipo y balance por puntos.
- Decisiones: 18 equipos por ahora; no hay cambio de jugador (verificado en la ROM y en la guía); el pedido de pase con A va al capitán.

## Pendiente

1. Que Lucas juegue y diga si el balance, los especiales y los personajes se ven y se sienten bien.
1b. Ya no hace falta dibujar los 17 equipos (cuerpo común, 0.7.0). Para mejorar: redibujar solo en Boca las poses que no se copian (agachado, chilena, barrida, caída, en el piso, rodando, lateral, mareado, electrocutado, sobre/bajo un compañero). Palermo corregido en 0.9.4.
2. Especiales y movimientos de equipo de los otros 16 equipos; efectos de hinchada de los clásicos (canchas, terreno y clima ya están).
3. Clásicos con presentación propia.
4. Supertiros distintos por jugador (hay cinco tipos: cañón, curva, zigzag, bomba y pique); falta medir los del original.
5. Las jugadas de Goal 3 están todas (electrocutado en 0.9.0). Falta el dibujo propio de electrocutado (ahora es el parado girado).
6. Clima hecho (0.9.0); falta el globo de Huracán y los efectos de hinchada de los clásicos.
7. Medir lo que falta en la ROM: velocidades de pase y supertiros, reanudación al salir la pelota, IA del arquero.

## Validación CI confirmada — 8 de diciembre de 2026, cierre

- GitHub Actions completó con éxito el workflow Sprite QA: **14 archivos de tests aprobados, 87 pruebas aprobadas**; `npm run build` (TypeScript `tsc -b` y Vite) terminó correctamente.
- Ejecución verificable: https://github.com/LucasWGonzalez/kung-football/actions/runs/48208955924 · commit `e3e7a053f98ed40fed65e60c851067db262aa957`.
- Las fallas previas fueron solucionadas: cadenas con apóstrofes en notas históricas y expectativa equivocada sobre detección de cabeza de Bianchi. La detección real en la patada supera 0,94 de confianza.
- **No confundir CI aprobado con validación visual de todos los movimientos en una partida real**. El PR continúa en borrador hasta revisar la estética y el humor de las poses importadas.
