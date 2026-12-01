// Valores de juego. Los marcados "medido" salen de docs/ANALISIS_ROM.md (emulador);
// los marcados "ajuste" son decisiones de diseño para que el juego responda bien.
// Unidades: píxeles de mundo y cuadros de 1/60 s.

export const FPS = 60;

// Cancha (medido: centro, arcos y lateral inferior; el lateral superior es simétrico).
export const FIELD = {
  width: 1024,
  height: 384,
  cx: 512,
  cy: 192,
  goalL: 144,
  goalR: 880,
  top: 48,
  bottom: 336,
  goalTop: 160, // boca del arco: 64 px de ancho (ajuste a partir de las capturas)
  goalBottom: 224,
  crossbar: 48, // un tiro a 46 px de altura fue gol (medido)
  netDepth: 32, // medido: fondo de la red a ~32 px de la línea
  boxDepth: 96,
  boxTop: 112,
  boxBottom: 272,
};

// Jugadores
export const WALK_SPEED = 0.62; // medido
export const RUN_SPEED = 0.76; // medido (doble toque)
export const DIAG = Math.SQRT1_2;
export const PLAYER_GRAVITY = 0.14; // medido: salto de 18 px en 32 cuadros
export const JUMP_VZ = 2.25;
export const DOUBLE_TAP_FRAMES = 12; // ajuste
export const KICK_FRAMES = 14; // ajuste: pose de patada
export const FALL_FRAMES = 28; // ajuste: cayendo
export const DOWN_FRAMES = 40; // ajuste: en el piso
export const SLIDE_FRAMES = 26;
export const SLIDE_SPEED = 1.5;
export const TACKLE_FRAMES = 18;
export const TACKLE_SPEED = 1.4;

// Pelota
export const BALL_GRAVITY = 0.32; // medido: 0,5 px/paso² con ~0,8 pasos por cuadro
export const BALL_BOUNCE = 0.3; // medido: conserva ~¼ de la velocidad vertical
export const ROLL_FRICTION = 0.982; // ajuste
export const AIR_FRICTION = 0.997; // ajuste
export const PASS_SPEED = 2.1; // ajuste dentro de lo medido (1,5–2 px/cuadro)
export const SHOT_SPEED = 2.6; // medido: 2,4–2,7 px/cuadro
export const SHOT_HEIGHT = 10; // medido: tiros planos entre 8 y 46 px
export const SHOT_FLAT_FRAMES = 150; // el tiro va recto hasta chocar (medido)
export const SPECIAL_SPEED = 3.7; // ajuste
export const LIFT_VZ = 6.5; // medido: A+B con pelota la sube a ~68 px
export const LOB_VZ = 5.2;
export const DRIBBLE_OFFSET = 7;
export const PICKUP_RANGE = 9;
export const HEAD_REACH = 12;

// Partido
export const HALF_SECONDS = 120; // medido
export const FRAMES_PER_CLOCK_SECOND = 69; // medido
export const GOAL_PAUSE = 300; // medido: ~6 s entre gol y saque (sin pantalla de marcador)
export const HALFTIME_PAUSE = 180;
export const RESTART_PAUSE = 50;
export const AI_KICKOFF_DELAY = 60;
