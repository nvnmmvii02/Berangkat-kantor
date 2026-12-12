export type GamePhase = 'menu' | 'playing' | 'paused' | 'qte_tap' | 'gameover';

export type ObstacleKind =
  | 'bakso'
  | 'ojol'
  | 'koran'
  | 'ormas'
  | 'demo'
  | 'galian'
  | 'angkot'
  | 'spanduk';

export type CollectibleKind = 'coin' | 'coffee' | 'briefcase_doc';

export type JumpMode = 'none' | 'low' | 'high';

export interface HudSnapshot {
  phase: GamePhase;
  score: number;
  highScore: number;
  distanceMeters: number;
  coins: number;
  coffeeEnergy: number; // 0 to 100
  isFever: boolean;
  feverRemaining: number; // 0 to 1
  speedKmh: number;
  checkpointName: string;
  nextCheckpointMeters: number;
  crashReason: string;
  crashTitle: string;
  qteLabel: string;
  qteProgress: number; // 0 to 100
  qteTimeLeft: number; // 0 to 1
  tapCombo: number;
  activeJump: JumpMode;
  isDucking: boolean;
  forwardSurge: number; // -1 (back/brake) to +1 (front/sprint)
  lane: number; // -1, 0, 1
  shieldActive: boolean;
}

export interface ControlCommand {
  type:
    | 'left'
    | 'right'
    | 'forward_start'
    | 'forward_end'
    | 'back_start'
    | 'back_end'
    | 'jump_low'
    | 'jump_high'
    | 'tap_screen';
}

export const USER_FACE_PHOTO_PATH = '/assets/aistudio/IMG-20261109-WA0017_732b2dc6.jpg';

export const CHECKPOINTS = [
  { meters: 0, name: 'Halte Awal Komplek' },
  { meters: 250, name: 'Pasar Pagi & Bakso' },
  { meters: 550, name: 'Simpang Ojol Padat' },
  { meters: 900, name: 'Bundaran Demo & Ormas' },
  { meters: 1300, name: 'Koridor Sudirman' },
  { meters: 1800, name: 'Gerbang Kantor Pusat' },
  { meters: 2500, name: 'Lembur Tanpa Batas' },
];
