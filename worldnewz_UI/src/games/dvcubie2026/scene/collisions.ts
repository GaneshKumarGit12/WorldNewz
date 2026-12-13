import Phaser from "phaser";
import { BOOSTER_SPECS } from "./config";
import {
  appendTailSegment,
  cascadeMerge,
  createMergeParticles,
  isSnakeShielded,
} from "./snake";
import { spawnSingleFood } from "./spawner";
import type { BoosterType, SkinId, Snake } from "./types";

export interface CollisionContext {
  scene: Phaser.Scene;
  skin: SkinId;
  time: number;
  playerSnake: Snake;
  aiSnakes: Snake[];
  foodGroup: Phaser.Physics.Arcade.Group;
  isGameOver: () => boolean;
  getNextCubeVal: () => number;
  rollNextCube: () => void;
  updateHeadValue: (snake: Snake, newVal: number) => void;
  destroySnake: (snake: Snake) => void;
  onPlayerTailGrow: (tailLength: number) => void;
}

export function checkSnakeCollisions(ctx: CollisionContext): void {
  const allSnakes = [ctx.playerSnake, ...ctx.aiSnakes].filter(
    (s) => Boolean(s && s.head && s.head.active)
  );
  const deadSnakes = new Set<Snake>();

  for (let i = 0; i < allSnakes.length; i++) {
    if (ctx.isGameOver()) return;
    const snakeA = allSnakes[i];
    if (deadSnakes.has(snakeA) || !snakeA.head.active) continue;

    for (let j = 0; j < allSnakes.length; j++) {
      if (i === j || ctx.isGameOver()) continue;
      const snakeB = allSnakes[j];
      if (deadSnakes.has(snakeB) || !snakeB.head.active) continue;

      // Spawn protection: skip PVP damage if either snake is shielded
      if (isSnakeShielded(snakeA, ctx.time) || isSnakeShielded(snakeB, ctx.time)) {
        continue;
      }

      // 1. Head-to-Head Collision
      const distHead = Phaser.Math.Distance.Between(
        snakeA.head.x,
        snakeA.head.y,
        snakeB.head.x,
        snakeB.head.y
      );

      if (distHead < 40) {
        const valA = (snakeA.head.getData("value") as number) || 4;
        const valB = (snakeB.head.getData("value") as number) || 4;

        if (valA > valB) {
          createMergeParticles(ctx.scene, snakeB.head.x, snakeB.head.y, valB, ctx.skin);
          deadSnakes.add(snakeB);
          ctx.destroySnake(snakeB);
          continue;
        } else if (valB > valA) {
          createMergeParticles(ctx.scene, snakeA.head.x, snakeA.head.y, valA, ctx.skin);
          deadSnakes.add(snakeA);
          ctx.destroySnake(snakeA);
          break;
        } else {
          ctx.updateHeadValue(snakeA, valA * 2);
          createMergeParticles(ctx.scene, snakeB.head.x, snakeB.head.y, valB, ctx.skin);
          deadSnakes.add(snakeB);
          ctx.destroySnake(snakeB);
          if (!ctx.isGameOver() && snakeA.head.active) {
            cascadeMerge(ctx.scene, snakeA, ctx.skin, ctx.updateHeadValue, ctx.isGameOver);
          }
          continue;
        }
      }

      // 2. Head of snakeA vs trailing segments of snakeB
      for (let k = 0; k < snakeB.segments.length; k++) {
        if (ctx.isGameOver() || deadSnakes.has(snakeA) || !snakeA.head.active) break;

        const seg = snakeB.segments[k];
        if (!seg.sprite || !seg.sprite.active) continue;

        const distSeg = Phaser.Math.Distance.Between(
          snakeA.head.x,
          snakeA.head.y,
          seg.sprite.x,
          seg.sprite.y
        );

        if (distSeg < 38) {
          const valA = (snakeA.head.getData("value") as number) || 4;
          const valSeg = seg.value;

          if (valA > valSeg) {
            createMergeParticles(ctx.scene, seg.sprite.x, seg.sprite.y, valSeg, ctx.skin);

            const cutSegments = snakeB.segments.splice(k);
            cutSegments.forEach((cutSeg) => {
              if (cutSeg.sprite && cutSeg.sprite.active) {
                spawnSingleFood(
                  ctx.scene,
                  ctx.foodGroup,
                  ctx.skin,
                  cutSeg.sprite.x + Phaser.Math.Between(-15, 15),
                  cutSeg.sprite.y + Phaser.Math.Between(-15, 15),
                  cutSeg.value
                );
                cutSeg.sprite.destroy();
              }
            });
            break;
          } else if (valA < valSeg) {
            createMergeParticles(ctx.scene, snakeA.head.x, snakeA.head.y, valA, ctx.skin);
            deadSnakes.add(snakeA);
            ctx.destroySnake(snakeA);
            break;
          } else {
            ctx.updateHeadValue(snakeA, valA * 2);
            createMergeParticles(ctx.scene, seg.sprite.x, seg.sprite.y, valSeg, ctx.skin);
            seg.sprite.destroy();
            snakeB.segments.splice(k, 1);
            if (!ctx.isGameOver() && snakeA.head.active) {
              cascadeMerge(ctx.scene, snakeA, ctx.skin, ctx.updateHeadValue, ctx.isGameOver);
            }
            break;
          }
        }
      }
    }
  }
}

export function handleFoodEating(
  ctx: CollisionContext,
  snake: Snake,
  food: Phaser.Physics.Arcade.Sprite
): void {
  if (ctx.isGameOver() || !food.active || !snake.head || !snake.head.active) return;

  const val = (food.getData("value") as number) || 2;
  food.destroy();

  const headVal = (snake.head.getData("value") as number) || 4;

  if (snake === ctx.playerSnake) {
    const currentNext = ctx.getNextCubeVal();
    if (currentNext === headVal) {
      ctx.updateHeadValue(snake, headVal * 2);
      if (!ctx.isGameOver() && snake.head.active) {
        cascadeMerge(ctx.scene, snake, ctx.skin, ctx.updateHeadValue, ctx.isGameOver);
      }
    } else {
      appendTailSegment(ctx.scene, snake, currentNext, ctx.skin);
      cascadeMerge(ctx.scene, snake, ctx.skin, ctx.updateHeadValue, ctx.isGameOver);
      if (!ctx.isGameOver() && snake.segments.length >= 3) {
        ctx.onPlayerTailGrow(snake.segments.length);
      }
    }
    ctx.rollNextCube();
  } else {
    if (val === headVal) {
      ctx.updateHeadValue(snake, headVal * 2);
      if (!ctx.isGameOver() && snake.head.active) {
        cascadeMerge(ctx.scene, snake, ctx.skin, ctx.updateHeadValue, ctx.isGameOver);
      }
    } else {
      appendTailSegment(ctx.scene, snake, val, ctx.skin);
      cascadeMerge(ctx.scene, snake, ctx.skin, ctx.updateHeadValue, ctx.isGameOver);
    }
  }
}

export function handleBoosterEating(
  ctx: CollisionContext,
  snake: Snake,
  booster: Phaser.Physics.Arcade.Sprite
): void {
  if (ctx.isGameOver() || !booster.active || !snake.head || !snake.head.active) return;

  const type = booster.getData("type") as BoosterType;
  booster.destroy();

  const headVal = (snake.head.getData("value") as number) || 4;
  let newVal = headVal;

  if (type === "1X") {
    newVal = headVal * 2;
  } else if (type === "2X") {
    newVal = headVal * 4;
  } else if (type === "/1") {
    newVal = Math.max(2, Math.floor(headVal / 2));
  } else if (type === "/2") {
    newVal = Math.max(2, Math.floor(headVal / 4));
  }

  ctx.updateHeadValue(snake, newVal);

  // Immediately cascade merge if new head value matches a tail cube!
  if (!ctx.isGameOver() && snake.head.active) {
    cascadeMerge(ctx.scene, snake, ctx.skin, ctx.updateHeadValue, ctx.isGameOver);
  }

  if (ctx.isGameOver() || !snake.head.active) return;

  createMergeParticles(ctx.scene, snake.head.x, snake.head.y, newVal, ctx.skin);

  const spec = BOOSTER_SPECS[type];
  snake.boosterType = type;
  snake.boosterTimer = spec.durationSec;

  if (snake === ctx.playerSnake) {
    ctx.scene.cameras.main.flash(
      150,
      spec.isHazard ? 220 : 245,
      spec.isHazard ? 38 : 158,
      spec.isHazard ? 38 : 11
    );
    ctx.scene.game.events.emit("booster-activated", {
      type,
      duration: snake.boosterTimer,
    });
  }
}
