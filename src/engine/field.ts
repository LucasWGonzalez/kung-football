// Dimensiones provisorias; se ajustan con la escena en Task 8.
export const FIELD = { width: 780, height: 230, goalWidth: 60 } as const;

// Altura máxima de la pelota para contar gol: por encima pasa sobre el arco.
export const GOAL_MAX_HEIGHT = 20;

export function inGoalMouth(y: number): boolean {
  const top = (FIELD.height - FIELD.goalWidth) / 2;
  return y >= top && y <= top + FIELD.goalWidth;
}
