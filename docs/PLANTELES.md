# Planteles de los 18 equipos — diseño de personajes

Fuente vigente: lámina de Lucas **"Kung Football / Planteles v0.9"** (6/12/2026): pixel art de 24×32 por jugador, ampliado 4× sin suavizar. Está guardada en Drive (carpeta "Kung Football — seguimiento y backups").

En el juego: `tools/lamina_v09.py` toma cada píxel de la lámina y lo guarda en `src/render/lamina-data.ts`. Los jugadores se ven exactamente como en la lámina (dados vuelta para mirar hacia donde corren). Nombres, puestos y estrellas son los de la lámina. ★ = estrella del equipo (supertiro y especial). Los arqueros van de naranja.

| Equipo | ARQ | DEF | VOL | ENG | DEL |
|---|---|---|---|---|---|
| Boca | Gatti | Bermúdez | Battaglia | Riquelme ★ | Palermo |
| River Plate | Carrizo | Passarella | Alonso | Ortega | Labruna ★ |
| Independiente | Santoro | Pavoni | Bertoni | Bochini ★ | Erico |
| Racing | Cejas | Perfumo | Paz | Milito ★ | López |
| San Lorenzo | Torrico | Coloccini | Ortigoza | Romagnoli | Sanfilippo ★ |
| Huracán | Díaz | Carrascosa | Ardiles | Brindisi | Houseman ★ |
| Estudiantes | Andújar | Aguirre Suárez | Juan R. Verón ★ | Juan S. Verón | Calderón |
| Gimnasia | Sessa | San Esteban | Troglio | Schelotto ★ | Sosa |
| Vélez | Chilavert | Trotta | Bassedas | Bianchi ★ | Asad |
| Newell's | Scoponi | Heinze | Martino | Maxi Rodríguez ★ | Scocco |
| Rosario Central | Broun | Bauza | Palma | Kempes ★ | Ruben |
| Argentinos | Vidallé | Sorín | Batista | Maradona ★ | Borghi |
| Talleres | Herrera | Gandolfi | Valencia | Willington ★ | Bravo |
| Belgrano | Olave | Aveldaño | Farré | Artime ★ | Suárez |
| Lanús | Marchesín | Goltz | Valeri | Acosta | Sand ★ |
| Banfield | Lucchetti | Sanguinetti | Erviti | Garrafa ★ | Cvitanich |
| Ferro | Barisio | Cúper | Saccardi | Márcico ★ | Juárez |
| Platense | Cozzi | Wergifker | Espina | Mainero ★ | Spontón |

Notas para el juego:
- La letra del juego no tiene tildes ni apóstrofo: se muestran sin tilde, "NEWELLS", "R. CENTRAL", "MAXI R.", "J.R. VERON" y "J.S. VERON".
- La lámina trae una sola pose (guardia). Correr, patear, saltar y caer se arman moviendo piernas y cuerpo del mismo dibujo. Si Lucas dibuja otras poses, se cargan igual.

Historial: la primera lámina ("Planteles históricos – 18 equipos", con apodos como Riquelmo o Labrona) se reemplazó por esta v0.9.
