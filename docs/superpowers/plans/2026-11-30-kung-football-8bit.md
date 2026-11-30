# Kung Football 8 bits — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Un partido de fútbol arcade jugable en navegador, con jugabilidad y esquema de Goal 3 y visual de 8 bits, en un repositorio personal.

**Architecture:** El motor de partido (posiciones, pelota, colisiones, IA, reloj, marcador) es TypeScript puro sin dependencias de dibujo ni de DOM, y se prueba con Vitest. El renderizador 8 bits lee el estado del motor y dibuja en un `<canvas>` 2D con sprites definidos como matrices de caracteres. La entrada (teclado y táctil) y el sonido (Web Audio) son módulos aparte que solo llaman al motor.

**Tech Stack:** React 18, Vite, TypeScript, Vitest, Canvas 2D, Web Audio API.

**Spec:** `docs/superpowers/specs/2026-11-30-kung-football-8bit-design.md`

## Global Constraints

- Simulación fija a 60 pasos por segundo, independiente del render.
- Cada sprite usa como máximo 4 colores de la paleta.
- Dos poses de carrera por jugador.
- Ningún archivo del juego original (ROM, sprite, música, nombre o escudo) entra al repositorio.
- Canvas 2D; sin Phaser.

## Review Focus

1. Ventana muy angosta o muy baja (por ejemplo 360 px de alto): la cancha debe seguir sin cortar la pelota ni a los jugadores. Test en Task 8.
2. Pelota que sale por un lateral o por el fondo: rebota dentro de la cancha y solo sale por el arco. Test en Task 2.
3. Dos botones de acción apretados a la vez (pase y tiro): se toma uno solo por frame, sin trabar el estado. Test en Task 4.
4. Pestaña en segundo plano: el reloj del partido no avanza de golpe al volver. Test en Task 6.
5. Sonido antes de cualquier toque del usuario: el navegador bloquea el audio; el juego no debe fallar. Test en Task 11.

---

### Task 1: Scaffold del proyecto

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/main.tsx`, `src/App.tsx`, `vitest.config.ts`, `.gitignore`
- Test: `tests/smoke.test.ts`

**Interfaces:**
- Consumes: nada.
- Produces: `npm test` y `npm run build` funcionan.

- [ ] **Step 1: Crear el proyecto con Vite (React + TypeScript) y agregar Vitest**

Run: `npm create vite@latest . -- --template react-ts` y después `npm i -D vitest`
Expected: `package.json` con scripts `dev`, `build`; `vitest` en devDependencies.

- [ ] **Step 2: Escribir el test de humo**

```ts
// tests/smoke.test.ts
import { expect, test } from 'vitest';
test('el entorno de pruebas corre', () => {
  expect(1 + 1).toBe(2);
});
```

- [ ] **Step 3: Verificar**

Run: `npx vitest run && npm run build`
Expected: PASS y build sin errores.

- [ ] **Step 4: Commit**

```bash
git add -A && git commit -m "chore: scaffold Vite React TS con Vitest"
```

---

### Task 2: Cancha y pelota

**Files:**
- Create: `src/engine/field.ts`, `src/engine/ball.ts`
- Test: `tests/engine/ball.test.ts`

**Interfaces:**
- Consumes: nada.
- Produces: `FIELD = { width: 780, height: 230, goalWidth: 60 }` (las dimensiones de cancha son provisorias y se ajustan en Task 8); `interface Ball { x: number; y: number; z: number; vx: number; vy: number; vz: number }`; `stepBall(b: Ball): Ball` que aplica fricción y rebote; `Ball` nunca sale de la cancha salvo por la boca del arco.

- [ ] **Step 1: Test de rebote en el lateral**

```ts
test('la pelota rebota en el lateral y no sale', () => {
  const b = stepBall({ x: 2, y: 100, z: 0, vx: -5, vy: 0, vz: 0 });
  expect(b.x).toBeGreaterThanOrEqual(0);
  expect(b.vx).toBeGreaterThan(0);
});
```

- [ ] **Step 2: Correr y ver que falla**

Run: `npx vitest run tests/engine/ball.test.ts`
Expected: FAIL, `stepBall` no existe.

- [ ] **Step 3: Implementar `stepBall` con fricción y rebote en los cuatro bordes**

Fricción por paso y pérdida de energía en rebote: valores a elegir, documentados como constantes en el archivo. Gravedad sobre `z`; al tocar el piso `z = 0` y `vz` se invierte y se multiplica por 0.5.

- [ ] **Step 4: Correr y ver que pasa**

Run: `npx vitest run tests/engine/ball.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat(engine): cancha y física de pelota"
```

---

### Task 3: Equipos, formación y movimiento

**Files:**
- Create: `src/engine/player.ts`, `src/engine/team.ts`
- Test: `tests/engine/team.test.ts`

**Interfaces:**
- Consumes: `FIELD` (Task 2).
- Produces: `interface Player { id: string; team: 0 | 1; role: 'GK' | 'DEF' | 'MID' | 'FWD'; x: number; y: number; vx: number; vy: number; facing: 'L' | 'R'; state: PlayerState }`; `type PlayerState = 'idle' | 'run' | 'kick' | 'slide' | 'fall' | 'jump' | 'header'`; `createTeam(team: 0 | 1, formation: '2-2-1'): Player[]` devuelve 6 jugadores (1 arquero, 2 defensores, 2 mediocampistas, 1 delantero); `movePlayer(p: Player, dx: number, dy: number): Player` acelera y tope de velocidad.

- [ ] **Step 1: Test de formación**

```ts
test('cada equipo tiene 6 jugadores con 1 arquero', () => {
  const t = createTeam(0, '2-2-1');
  expect(t).toHaveLength(6);
  expect(t.filter(p => p.role === 'GK')).toHaveLength(1);
});
```

- [ ] **Step 2: Correr y ver que falla** (`npx vitest run tests/engine/team.test.ts`)
- [ ] **Step 3: Implementar `createTeam` y `movePlayer`**
- [ ] **Step 4: Correr y ver que pasa**
- [ ] **Step 5: Commit** — `git commit -m "feat(engine): equipos y movimiento"`

---

### Task 4: Acciones (pase, tiro, barrida, salto, cabezazo, cambio)

**Files:**
- Create: `src/engine/actions.ts`
- Test: `tests/engine/actions.test.ts`

**Interfaces:**
- Consumes: `Player`, `Ball` (Tasks 2 y 3).
- Produces: `pass(match: Match, from: Player): void`, `shoot(match: Match, from: Player, power: number): void`, `slide(match: Match, from: Player): void`, `jump(match: Match, p: Player): void`, `header(match: Match, p: Player): void`, `switchPlayer(match: Match, team: 0 | 1): void`. Cada acción cambia la pelota o el estado del jugador. Dos acciones apretadas en el mismo frame: se aplica la primera y se descarta la segunda.

- [ ] **Step 1: Test de pase**

```ts
test('un pase le da velocidad a la pelota en la dirección del jugador', () => {
  const m = newMatch();
  pass(m, m.teams[0][3]);
  expect(m.ball.vx).not.toBe(0);
});
```

- [ ] **Step 2: Correr y ver que falla**
- [ ] **Step 3: Implementar las seis acciones** (`pass` y `shoot` comparten el cálculo de dirección; la potencia de `shoot` va de 0 a 1)
- [ ] **Step 4: Test de conflicto de acciones** (pase y tiro en el mismo frame aplican solo el primero)
- [ ] **Step 5: Correr y ver que pasa**
- [ ] **Step 6: Commit** — `git commit -m "feat(engine): acciones de jugador"`

---

### Task 5: Arquero

**Files:**
- Create: `src/engine/goalkeeper.ts`
- Test: `tests/engine/goalkeeper.test.ts`

**Interfaces:**
- Consumes: `Ball`, `Player` (Tasks 2 y 3).
- Produces: `updateGoalkeeper(gk: Player, ball: Ball, goalX: number): Player` que se mueve sobre la línea de su arco siguiendo la pelota, y `catchOrDeflect(gk: Player, ball: Ball): 'catch' | 'deflect' | 'none'`.

- [ ] **Step 1: Test: el arquero se queda sobre la línea**
- [ ] **Step 2: Correr y ver que falla**
- [ ] **Step 3: Implementar `updateGoalkeeper` y `catchOrDeflect`**
- [ ] **Step 4: Correr y ver que pasa**
- [ ] **Step 5: Commit** — `git commit -m "feat(engine): arquero"`

---

### Task 6: Partido (marcador, reloj, entretiempo, final)

**Files:**
- Create: `src/engine/match.ts`
- Test: `tests/engine/match.test.ts`

**Interfaces:**
- Consumes: todo lo anterior.
- Produces: `interface Match { teams: [Player[], Player[]]; ball: Ball; score: [number, number]; clockTicks: number; half: 1 | 2 | 'end'; paused: boolean }`; `newMatch(): Match`; `tick(m: Match, input: InputFrame): Match` (una simulación de 1/60 s); `const HALF_TICKS = 2 * 60 * 60` (2 minutos a 60 Hz, configurable). Si `paused` o si el paso excede 100 ms (pestaña en segundo plano), `tick` no avanza el reloj más de 1 tick.

- [ ] **Step 1: Test de gol**: pelota entra por la boca y `score` suma 1.
- [ ] **Step 2: Test de entretiempo**: al pasar `HALF_TICKS`, `half` pasa a 2.
- [ ] **Step 3: Test de pestaña en segundo plano** (Review Focus 4)
- [ ] **Step 4: Correr y ver que fallan**
- [ ] **Step 5: Implementar `newMatch` y `tick`**
- [ ] **Step 6: Correr y ver que pasan**
- [ ] **Step 7: Commit** — `git commit -m "feat(engine): partido, marcador y reloj"`

---

### Task 7: IA de compañeros y rivales

**Files:**
- Create: `src/engine/ai.ts`
- Test: `tests/engine/ai.test.ts`

**Interfaces:**
- Consumes: `Match` (Task 6).
- Produces: `decide(match: Match, p: Player): InputFrame` que devuelve la intención del jugador (dirección, pase, tiro). Sin estados complejos: buscar la pelota si está cerca, pasar si hay compañero libre, tirar si está cerca del arco.

- [ ] **Step 1: Test: un jugador sin pelota corre hacia la pelota**
- [ ] **Step 2: Correr y ver que falla**
- [ ] **Step 3: Implementar `decide`**
- [ ] **Step 4: Test de simulación IA contra IA**: 2 minutos de partido completo sin errores ni NaN en las posiciones.
- [ ] **Step 5: Correr y ver que pasa**
- [ ] **Step 6: Commit** — `git commit -m "feat(engine): IA básica"`

---

### Task 8: Sistema de sprites 8 bits

**Files:**
- Create: `src/render/palette.ts`, `src/render/sprites.ts`, `src/render/drawSprite.ts`
- Test: `tests/render/sprites.test.ts`

**Interfaces:**
- Consumes: nada del motor.
- Produces: `PALETTE` (16 colores de 8 bits, inspirados en la paleta de la época pero definidos como valores propios); `type SpriteFrame = string[]` (matriz de caracteres, cada carácter es un índice de paleta de 0 a 3, `.` es transparente); `SPRITES: Record<'runA' | 'runB' | 'idle' | 'kick' | 'fall', SpriteFrame>`; `drawSprite(ctx: CanvasRenderingContext2D, frame: SpriteFrame, x: number, y: number, flip: boolean, palette: string[]): void`.

- [ ] **Step 1: Test: cada sprite es rectangular y solo usa 4 colores**

```ts
test('todos los sprites son rectangulares y usan como máximo 4 colores', () => {
  for (const frame of Object.values(SPRITES)) {
    const w = frame[0].length;
    expect(frame.every(row => row.length === w)).toBe(true);
    const colors = new Set(frame.join('').replace(/\./g, ''));
    expect(colors.size).toBeLessThanOrEqual(4);
  }
});
```

- [ ] **Step 2: Correr y ver que falla**
- [ ] **Step 3: Escribir los cinco sprites como matrices** (poses `runA` y `runB` de 8×12 píxeles como mínimo; el resto puede reutilizar la pose de carrera con espejo). Las formas son originales.
- [ ] **Step 4: Correr y ver que pasa**
- [ ] **Step 5: Commit** — `git commit -m "feat(render): sprites 8 bits"`

---

### Task 9: Cancha con cámara que sigue la pelota

**Files:**
- Create: `src/render/camera.ts`, `src/render/drawField.ts`
- Test: `tests/render/camera.test.ts`

**Interfaces:**
- Consumes: `FIELD`, `Ball`, `Match` (Tasks 2 y 6).
- Produces: `interface Camera { x: number; y: number }`; `followBall(cam: Camera, ball: Ball, viewW: number, viewH: number): Camera` que nunca deja ver el borde de la cancha (la cancha nunca se ve completa); `drawField(ctx, cam, viewW, viewH)` dibuja el pasto en perspectiva oblicua con los arcos en los extremos.

- [ ] **Step 1: Test: la cámara nunca sale de la cancha**
- [ ] **Step 2: Correr y ver que falla**
- [ ] **Step 3: Implementar `followBall` con límites y `drawField`**
- [ ] **Step 4: Correr y ver que pasa**
- [ ] **Step 5: Commit** — `git commit -m "feat(render): cancha y cámara"`

---

### Task 10: Escena completa, marcador y ventana angosta

**Files:**
- Create: `src/render/scene.ts`, `src/render/hud.ts`, `src/App.tsx` (modificar)
- Test: `tests/render/layout.test.ts`

**Interfaces:**
- Consumes: Tasks 6, 8 y 9.
- Produces: `renderFrame(ctx, match, cam, viewW, viewH): void` dibuja cancha, jugadores (con el sprite de la pose actual), pelota y HUD; `drawHud(ctx, match, viewW)` dibuja marcador y reloj con una fuente de píxeles propia. `App.tsx` crea el canvas, corre `tick` a 60 Hz con `requestAnimationFrame` y llama a `renderFrame`.

- [ ] **Step 1: Test de diseño**: con viewport 360 px de alto, la pelota en el centro sigue dentro de la vista (Review Focus 1).
- [ ] **Step 2: Correr y ver que falla**
- [ ] **Step 3: Implementar `renderFrame`, `drawHud` y el bucle en `App.tsx`**
- [ ] **Step 4: Correr y ver que pasa; abrir `npm run dev` y revisar en el navegador**
- [ ] **Step 5: Commit** — `git commit -m "feat: escena completa con marcador"`

---

### Task 11: Sonido de 8 bits

**Files:**
- Create: `src/audio/sfx.ts`
- Test: `tests/audio/sfx.test.ts`

**Interfaces:**
- Consumes: eventos del motor (`'pass' | 'shoot' | 'goal' | 'whistle'`).
- Produces: `playSfx(name: SfxName): void`, que es un no-op si el contexto de audio no está activado todavía (Review Focus 5). Usa onda cuadrada con la Web Audio API; los tonos de cada efecto son constantes en el archivo.

- [ ] **Step 1: Test: `playSfx` no falla sin contexto de audio**
- [ ] **Step 2: Correr y ver que falla**
- [ ] **Step 3: Implementar `playSfx` con creación diferida del `AudioContext`**
- [ ] **Step 4: Correr y ver que pasa**
- [ ] **Step 5: Commit** — `git commit -m "feat(audio): efectos de 8 bits"`

---

### Task 12: Controles de teclado y táctiles

**Files:**
- Create: `src/input/keyboard.ts`, `src/input/touch.ts`, `src/input/index.ts`
- Test: `tests/input/keyboard.test.ts`

**Interfaces:**
- Consumes: nada del motor.
- Produces: `interface InputFrame { dx: -1 | 0 | 1; dy: -1 | 0 | 1; pass: boolean; shoot: boolean; slide: boolean; jump: boolean; switchPlayer: boolean }`; `readInput(): InputFrame`. Teclado: flechas, `A` (pase), `B` (tiro), `L` (cambio), `Espacio` (salto). Táctil: cruceta deslizable y botones A, B, CAMBIO, SALTO.

- [ ] **Step 1: Test: teclas combinadas devuelven el InputFrame esperado**
- [ ] **Step 2: Correr y ver que falla**
- [ ] **Step 3: Implementar el mapeo de teclado y de toques**
- [ ] **Step 4: Correr y ver que pasa**
- [ ] **Step 5: Commit** — `git commit -m "feat(input): teclado y táctil"`

---

### Task 13: Verificación de extremo a extremo

**Files:**
- Create: `tests/e2e/match.test.ts`

**Interfaces:**
- Consumes: todo.
- Produces: una prueba de simulación completa de dos partidos IA contra IA sin renderizado.

- [ ] **Step 1: Escribir el test**: dos partidos IA contra IA de un tiempo corto, sin excepciones, sin NaN, con al menos un gol en el conjunto.
- [ ] **Step 2: Correr y ver que pasa**: `npx vitest run`
- [ ] **Step 3: Revisión manual en navegador**: `npm run dev`, jugar un partido completo con teclado y revisar la respuesta de los controles.
- [ ] **Step 4: Commit** — `git commit -m "test: verificación de partido completo"`

---

## Self-Review

- **Cobertura del spec:** cancha y pelota (Task 2), jugadores y formación (3), acciones (4), arquero (5), marcador y reloj (6), IA (7), visual 8 bits (8, 9, 10), sonido (11), controles (12), criterios de aceptación (13).
- **Consistencia de tipos:** `Ball`, `Player`, `Match`, `InputFrame` y `SpriteFrame` se definen una sola vez en su tarea y se usan con el mismo nombre después.
- **Review Focus:** cada una de las cinco entradas tiene un test asignado a su tarea.
- **Pendiente deliberado:** las dimensiones de la cancha, los tonos de sonido, la forma de los sprites y las constantes de física se resuelven durante la implementación, con los valores documentados en cada archivo.

---

**Plan complete and saved to `docs/superpowers/plans/2026-11-30-kung-football-8bit.md`. Please review the plan. Which execution approach would you prefer?**

- **Subagent-driven**: un subagente nuevo implementa cada tarea y un revisor la verifica antes de seguir. Es lo más riguroso, pero cuesta más contexto por tarea.
- **Native**: implemento todas las tareas yo en esta sesión, y al final un revisor revisa el conjunto. Es más barato y rápido, pero sin revisión independiente hasta el final.

**Para este plan recomiendo Native**, porque son 13 tareas con interfaces encadenadas y un error de motor se corrige rápido con las pruebas que ya están escritas. ¿El plan captura lo que querés y qué enfoque usamos?
