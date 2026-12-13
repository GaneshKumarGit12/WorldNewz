import Phaser from "phaser";
import { ARENA_CONFIG, BOOSTER_SPECS, BOOSTER_TYPES, FOOD_WEIGHTED_VALUES } from "./config";
import { ensureCubeTexture } from "./textures";
import type { BoosterType, SkinId } from "./types";

export function findSafeSpawnPoint(
  avoidX: number,
  avoidY: number,
  minDist: number,
  margin = 100
): { x: number; y: number } {
  let bestX = Phaser.Math.Between(margin, ARENA_CONFIG.mapWidth - margin);
  let bestY = Phaser.Math.Between(margin, ARENA_CONFIG.mapHeight - margin);
  let bestDist = Phaser.Math.Distance.Between(bestX, bestY, avoidX, avoidY);

  for (let attempt = 0; attempt < 25; attempt++) {
    const rx = Phaser.Math.Between(margin, ARENA_CONFIG.mapWidth - margin);
    const ry = Phaser.Math.Between(margin, ARENA_CONFIG.mapHeight - margin);
    const dist = Phaser.Math.Distance.Between(rx, ry, avoidX, avoidY);
    if (dist >= minDist) {
      return { x: rx, y: ry };
    }
    if (dist > bestDist) {
      bestDist = dist;
      bestX = rx;
      bestY = ry;
    }
  }

  return { x: bestX, y: bestY };
}

export function spawnSingleFood(
  scene: Phaser.Scene,
  foodGroup: Phaser.Physics.Arcade.Group,
  skin: SkinId,
  x?: number,
  y?: number,
  value?: number
): void {
  const rx = x !== undefined ? Phaser.Math.Clamp(x, 40, ARENA_CONFIG.mapWidth - 40) : Phaser.Math.Between(50, ARENA_CONFIG.mapWidth - 50);
  const ry = y !== undefined ? Phaser.Math.Clamp(y, 40, ARENA_CONFIG.mapHeight - 40) : Phaser.Math.Between(50, ARENA_CONFIG.mapHeight - 50);
  const val = value !== undefined ? value : Phaser.Math.RND.pick([...FOOD_WEIGHTED_VALUES]);

  const texKey = ensureCubeTexture(scene, val, skin);
  const food = foodGroup.create(rx, ry, texKey) as Phaser.Physics.Arcade.Sprite;
  food.setData("value", val);
  food.setDepth(ry);

  const body = food.body as Phaser.Physics.Arcade.Body;
  body.setAllowGravity(false);
}

export function spawnInitialFood(
  scene: Phaser.Scene,
  foodGroup: Phaser.Physics.Arcade.Group,
  skin: SkinId
): void {
  for (let i = 0; i < ARENA_CONFIG.maxFood; i++) {
    spawnSingleFood(scene, foodGroup, skin);
  }
}

export function spawnSingleBlocker(
  blockerGroup: Phaser.Physics.Arcade.StaticGroup
): void {
  const { x, y } = findSafeSpawnPoint(
    ARENA_CONFIG.playerStartX,
    ARENA_CONFIG.playerStartY,
    260,
    110
  );
  const blocker = blockerGroup.create(x, y, "blocker") as Phaser.Physics.Arcade.Sprite;
  blocker.setDepth(y);
  blocker.refreshBody();
}

export function spawnInitialBlockers(
  blockerGroup: Phaser.Physics.Arcade.StaticGroup
): void {
  for (let i = 0; i < ARENA_CONFIG.maxBlockers; i++) {
    spawnSingleBlocker(blockerGroup);
  }
}

export function spawnSingleBooster(
  boosterGroup: Phaser.Physics.Arcade.Group
): void {
  const { x, y } = findSafeSpawnPoint(
    ARENA_CONFIG.playerStartX,
    ARENA_CONFIG.playerStartY,
    250,
    100
  );
  const type: BoosterType = Phaser.Math.RND.pick(BOOSTER_TYPES);
  const spec = BOOSTER_SPECS[type];

  const booster = boosterGroup.create(x, y, spec.key) as Phaser.Physics.Arcade.Sprite;
  booster.setData("type", type);
  booster.setDepth(y);

  const body = booster.body as Phaser.Physics.Arcade.Body;
  body.setAllowGravity(false);
}

export function spawnInitialBoosters(
  boosterGroup: Phaser.Physics.Arcade.Group
): void {
  for (let i = 0; i < ARENA_CONFIG.maxBoosters; i++) {
    spawnSingleBooster(boosterGroup);
  }
}
