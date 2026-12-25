import type Phaser from "phaser";

export type BoosterType = "1X" | "2X" | "/1" | "/2";

export type SkinId =
  | "default"
  | "neon"
  | "gold"
  | "magma"
  | "matrix"
  | "santa"
  | "ny2027"
  | "frost"
  | "aurora";

export interface CubeColorPair {
  bg: string;
  text: string;
}

export interface CubeVisualProps {
  size: number;
  colors: CubeColorPair;
}

export interface SnakeSegment {
  sprite: Phaser.Physics.Arcade.Sprite;
  value: number;
}

export interface Snake {
  id: string;
  name: string;
  isAI: boolean;
  head: Phaser.Physics.Arcade.Sprite;
  segments: SnakeSegment[];
  speed: number;
  boostActive: boolean;
  boostCooldown: number; // 0 to 100
  aiTargetX?: number;
  aiTargetY?: number;
  aiActionTimer?: number;
  boosterType?: BoosterType | null;
  boosterTimer?: number;
  shieldUntil: number;
  textTag: Phaser.GameObjects.Text;
  accentRing?: Phaser.GameObjects.Arc;
  shieldRing?: Phaser.GameObjects.Arc;
  colliders: Phaser.Physics.Arcade.Collider[];
}

export interface ArenaRanking {
  name: string;
  score: number;
  isPlayer: boolean;
}

export interface CubeMergedPayload {
  scoreAwarded: number;
  mergedValue: number;
}

export interface BoosterActivatedPayload {
  type: BoosterType;
  duration: number;
}

export interface BoosterTickPayload {
  type: BoosterType;
  time: number;
}

export interface GameCompletedPayload {
  winnerName: string;
  finalScore: number;
  isPlayer: boolean;
  playerScore: number;
  completionTimeMs: number;
}

export interface SnakeGrownPayload {
  tailLength: number;
}

export interface MilestonePayload {
  value: number;
  title: string;
  subtitle: string;
}
