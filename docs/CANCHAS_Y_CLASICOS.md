# Canchas y clásicos — modo parodia argentina

Estado: **aprobado por Lucas (canchas 30/11, tipos de terreno 7/12/2026)**. Canchas con su terreno y su dibujo implementadas en la v0.8.0; clima de cada cancha en la v0.9.0. Clásicos en propuesta.

Base de Goal 3 (guía FAQ de Dammit9x): terrenos de pasto, tierra o arena (la arena siempre es lenta); zonas mojadas que frenan y ponen la pelota "azul" y lenta; viento que empuja jugadores y pelota; rayos que derriban y electrifican la pelota; tornados que levantan jugadores y pelota.

Nombres de estadios: parodias, no los nombres reales.

## Canchas (18 equipos)

| Equipo | Estadio parodia | Terreno | Efecto especial | Dificultad visitante |
|---|---|---|---|---|
| Boca | La Bombonchera | Pasto | Cancha angosta; "late": cada tanto tiembla la pantalla y la pelota pica raro | 5 |
| River | El Monumentazo | Pasto perfecto | Cancha grande; pelota rápida; viento del río | 3 |
| Independiente | El Libertador | Pasto | Lluvia frecuente: charcos que frenan la pelota | 3 |
| Racing | El Cilindrón | Pasto | Viento en remolino que cambia de dirección; a veces un mini tornado | 4 |
| San Lorenzo | El Gasometrito | Pasto alto | Todo más lento; pases rasantes se frenan | 2 |
| Huracán | Palacio Dukó | Tierra vieja | Pozos: piques imprevisibles | 3 |
| Estudiantes | El Uno y Medio | Barro | Muy pesado: correr cuesta, la pelota se clava | 4 |
| Gimnasia | El Bosquecito | Tierra | Viento con hojas que tapan un poco la vista | 3 |
| Vélez | El Fortinazo | Pasto duro | Pique alto; ideal para cabezazos | 3 |
| Newell's | El Colosito | Pasto seco | Calor: la carrera dura menos | 3 |
| Rosario Central | El Gigantito | Pasto | Tormenta de verano: rayos que derriban | 4 |
| Argentinos | El Semillero | Tierra de potrero | Cancha chica; pelota pica más; paredes rápidas | 3 |
| Talleres | La Butiquita | Tierra seca | Viento serrano con polvo | 3 |
| Belgrano | El Gigante del Barrio | Tierra | Nubes de polvo después de cada barrida | 3 |
| Lanús | La Fortalezita | Pasto con rocío | Pelota resbaladiza: rueda más, cuesta frenarla | 3 |
| Banfield | El Sur Florido | Pasto con peladas | Zonas de tierra mezcladas: la velocidad cambia según dónde se pisa | 2 |
| Ferro | El Tablón | Pasto, arena en las áreas | Tribunas de madera que tiemblan con los goles; arena que frena en las áreas | 3 |
| Platense | La Pecera | Pasto húmedo | Niebla del río que achica la vista; charcos | 4 |

## Tipos de terreno (aprobados 7/12/2026)

Como en Goal 3, el terreno cambia cómo rueda y pica la pelota y cuánto corren los jugadores. El clima va aparte. Valores relativos a la tierra de Goal 3 (medida en la ROM); código en `src/engine/terrain.ts`.

| Tipo | Rueda | Pique | Velocidad jugadores | Rasgo | Dibujo |
|---|---|---|---|---|---|
| Tierra | 100 | 100 | 100 | (como Goal 3) | naranja con trama fina y piedritas |
| Pasto | 106 | 100 | 100 | — | verde con franjas de corte |
| Pasto alto | 82 | 90 | 95 | pases rasantes se frenan | verde oscuro con matas |
| Pasto duro | 112 | 130 | 100 | pique alto, ideal para cabezazos | verde amarillento con manchas secas |
| Pasto mojado | 124 | 85 | 100 | la pelota resbala; las barridas van más lejos | verde brillante con reflejos |
| Potrero | 95 | 110 | 100 | pozos: algunos piques salen torcidos | tierra marrón con pozos |
| Arena | 60 | 50 | 85 | todo lento | arena clara con ondas |
| Barro | 55 | 40 | 85 | la pelota se clava; las barridas resbalan | marrón oscuro con charcos |

Canchas: pasto (Boca, Independiente, Racing, Central), pasto duro (River, Vélez, Newell's), pasto alto (San Lorenzo), pasto mojado (Lanús, Platense), tierra (Gimnasia, Talleres, Belgrano y la neutral), potrero (Huracán, Argentinos), barro (Estudiantes), mixtas: Banfield (pasto con peladas de tierra) y Ferro (pasto, arena en las áreas). Argentinos y Boca son más angostas.

Dibujo (`src/render/field.ts`): como en la NES, el piso se arma con dibujos chicos que se repiten; líneas de cal de dos píxeles con sombra; tribuna con hinchas en los colores del local; carteles alternados con el nombre del estadio y "KUNG FOOTBALL". Revisión: [canchas-18.png](canchas-18.png).

## Clima (v0.9.0)

Como en Goal 3: viento, rayos, tornados y zonas mojadas. Código en `src/engine/weather.ts` (juego) y `src/render/weather.ts` (dibujo). Revisión: [clima-y-pelota.png](clima-y-pelota.png).

| Clima | Canchas | Qué hace en el juego | Cómo se ve |
|---|---|---|---|
| Viento | River | Empuja la pelota en el aire; frena al visitante que corre en contra | rayitas de aire |
| Viento con hojas | Gimnasia | Igual, con ráfagas más fuertes | hojas que vuelan dando vueltas; en la ráfaga pasan hojas grandes cerca de la cámara |
| Remolino | Racing | El viento gira todo el tiempo; cada tanto un mini tornado cruza cerca de la jugada y levanta jugadores y pelota | hojas en remolino y embudo que gira |
| Lluvia | Independiente | Los charcos crecen durante el partido; frenan la pelota (sale mojada, azul, como en Goal 3) y a los que corren | gotas, salpicaduras y cielo más oscuro |
| Tormenta | Central | Lluvia y rayos: primero la sombra de la nube, después cae; electrocuta a los que están cerca y electrifica la pelota (el que la agarra queda electrocutado, menos el arquero) | rayo en zigzag y fogonazo |
| Charcos | Estudiantes, Platense | Charcos fijos | agua con reflejos y borde de barro |
| Niebla | Platense | Tapa parte de la vista | manchones de niebla en trama, que se mueven |
| Polvo | Talleres, Belgrano | Viento con polvo; en la ráfaga una nube tapa la pantalla. Las barridas levantan más tierra | polvo que vuela |
| Calor | Newell's | El visitante que corre se cansa | luz anaranjada y ondas de calor |
| Tren | Ferro | Cada tanto pasa el tren detrás de la tribuna y todo tiembla; también tiembla con los goles | tren arriba de la tribuna |

### Implementación prevista

- Cada estadio es una ficha de datos: terreno, rozamiento de la pelota, pique, velocidad de jugadores, clima, efecto especial y dificultad. El motor la lee sin cambiar sus reglas.
- El local sufre menos su propio efecto (está acostumbrado).
- Orden: terrenos base (pasto, tierra, arena, barro) y viento; después charcos, rayos, niebla, polvo y efectos únicos.

## Clásicos (propuesta)

Los 18 equipos forman 9 clásicos. Cada clásico tiene **dos versiones**, según quién sea local: la cancha, el evento de la hinchada y la ventaja cambian. En cada versión, el local potencia el movimiento de su equipo (ver `MOVIMIENTOS_EQUIPOS.md`) y sufre menos el efecto de su cancha; el visitante lo sufre completo.

| Clásico | Local | Cancha | Evento de la hinchada | Ventaja del local |
|---|---|---|---|---|
| Superclásico | Boca | La Bombonchera | Lluvia de papelitos al salir y la cancha "late" más seguido | Pared rápida más precisa; supertiro de las estrellas se carga más rápido |
| Superclásico | River | El Monumentazo | Serpentinas y viento del río que desvía los globos | Toque de media vuelta más rápido; pases largos más precisos en cancha grande |
| Avellaneda | Independiente | El Libertador | Lluvia: charcos que aparecen durante el partido | Contragolpe con rebote: sale más rápido del área |
| Avellaneda | Racing | El Cilindrón | Remolino que cambia de dirección; mini tornado en el segundo tiempo | Carrera sostenida más larga |
| La Plata | Estudiantes | El Uno y Medio | Barro pesado en toda la cancha | Presión y quite más efectivos en el barro |
| La Plata | Gimnasia | El Bosquecito | Viento con hojas que tapan la vista | Cambio de frente con el viento a favor |
| Rosarino | Newell's | El Colosito | Calor: el visitante se cansa y corre menos | Presión alta sin perder velocidad |
| Rosarino | Central | El Gigantito | Tormenta de verano con rayos | Remate desde afuera más fuerte |
| Cordobés | Talleres | La Butiquita | Viento serrano con polvo | Contraataque en bloque más rápido |
| Cordobés | Belgrano | El Gigante del Barrio | Nubes de polvo en cada barrida | Pelota parada más peligrosa |
| Del Sur | Banfield | El Sur Florido | Zonas peladas que frenan al visitante | Centros desde las bandas más precisos |
| Del Sur | Lanús | La Fortalezita | Rocío: pelota resbaladiza | Salida rápida después de recuperar |
| De barrio | San Lorenzo | El Gasometrito | Pasto alto que frena los pases rasantes del visitante | Toque al primer contacto sin freno |
| De barrio | Huracán | Palacio Dukó | Un globo cruza el cielo y su sombra tapa parte de la cancha; pozos | Tenencia con pausa: el rival pierde la marca |
| Del Oeste | Vélez | El Fortinazo | Pique alto en toda la cancha | Triangulación de tres pases más rápida |
| Del Oeste | Ferro | El Tablón | Pasa un tren: ruido y tribunas de madera que tiemblan; arena en las áreas | Presión en bloque más fuerte |
| De los semilleros | Argentinos | El Semillero | Cancha chica de potrero | Caño y regate más efectivos |
| De los semilleros | Platense | La Pecera | Niebla del río y charcos | Bloque bajo y contragolpe más rápido |

### Reglas comunes de los clásicos

- Pantalla de presentación "CLÁSICO" con los dos escudos parodia, el estadio del local y música propia.
- La IA juega más fuerte (más barridas y embestidas).
- Festejo de gol más largo y especial.
- Empate en liga: definición por penales, como en Goal 3.
- Humor sin violencia real: solo efectos de juego.
