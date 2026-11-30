export interface Ball {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
}

export type PlayerState = 'idle' | 'run' | 'kick' | 'slide' | 'fall' | 'jump' | 'header';

export interface Player {
  id: string;
  team: 0 | 1;
  role: 'GK' | 'DEF' | 'MID' | 'FWD';
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 'L' | 'R';
  state: PlayerState;
  z: number;
  busy: number;
}

export interface Match {
  teams: [Player[], Player[]];
  ball: Ball;
  score: [number, number];
  clockTicks: number;
  half: 1 | 2 | 'end';
  paused: boolean;
  controlled: [number, number];
}

export interface InputFrame {
  dx: -1 | 0 | 1;
  dy: -1 | 0 | 1;
  pass: boolean;
  shoot: boolean;
  slide: boolean;
  jump: boolean;
  switchPlayer: boolean;
}
