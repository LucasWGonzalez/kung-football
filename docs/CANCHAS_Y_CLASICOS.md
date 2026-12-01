# Canchas y clásicos — modo parodia argentina

Estado: **aprobado por Lucas (canchas, 30/11/2026)**; clásicos en propuesta. No implementado.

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

### Implementación prevista

- Cada estadio es una ficha de datos: terreno, rozamiento de la pelota, pique, velocidad de jugadores, clima, efecto especial y dificultad. El motor la lee sin cambiar sus reglas.
- El local sufre menos su propio efecto (está acostumbrado).
- Orden: terrenos base (pasto, tierra, arena, barro) y viento; después charcos, rayos, niebla, polvo y efectos únicos.

## Clásicos (propuesta)

Los 18 equipos forman 9 clásicos.

| Clásico | Equipos | Dónde se juega | Condimento único |
|---|---|---|---|
| Superclásico | Boca – River | Cancha del local (alterna) | Lluvia de papelitos al salir que tapa la vista los primeros segundos; la hinchada local carga más rápido el supertiro |
| Clásico de Avellaneda | Independiente – Racing | 1.er tiempo en El Libertador, 2.º en El Cilindrón (las canchas son vecinas) | Cambia el clima en el entretiempo: de lluvia a remolino |
| Clásico platense | Estudiantes – Gimnasia | El Uno y Medio o El Bosquecito | Barro y hojas a la vez; pelota pesada |
| Clásico rosarino | Newell's – Central | El Colosito o El Gigantito | Calor el primer tiempo y tormenta con rayos el segundo |
| Clásico cordobés | Talleres – Belgrano | La Butiquita o El Gigante del Barrio | Viento serrano fuerte y polvo en cada barrida |
| Clásico del Sur | Banfield – Lanús | El Sur Florido o La Fortalezita | Mitad de cancha con rocío y mitad con peladas |
| Clásico de barrio | San Lorenzo – Huracán | El Gasometrito o Palacio Dukó | Un globo cruza el cielo y su sombra tapa parte de la cancha |
| Clásico del Oeste | Vélez – Ferro | El Fortinazo o El Tablón | Pasa un tren detrás de la tribuna: ruido y temblor |
| Clásico de los semilleros | Argentinos – Platense | El Semillero o La Pecera | Cancha chica con niebla: juego corto y de sorpresa |

### Reglas comunes de los clásicos

- Pantalla de presentación "CLÁSICO" con los dos escudos parodia y música propia.
- La IA juega más fuerte (más barridas y embestidas) y las estrellas cargan el supertiro más rápido.
- Festejo de gol más largo y especial.
- Empate en liga: definición por penales, como en Goal 3.
- Humor sin violencia real: solo efectos de juego.
