import Phaser from "phaser";
import { ARENA_CONFIG, BOOSTER_SPECS } from "./config";
import { isSnakeShielded } from "./snake";
import type { Snake } from "./types";

export function updateAIMovement(
  time: number,
  playerSnake: Snake | undefined,
  aiSnakes: Snake[],
  foodGroup: Phaser.Physics.Arcade.Group,
  boosterGroup: Phaser.Physics.Arcade.Group,
  blockerGroup: Phaser.Physics.Arcade.StaticGroup
): void {
  const allSnakes = [playerSnake, ...aiSnakes].filter(
    (s): s is Snake => Boolean(s && s.head && s.head.active)
  );

  const blockers = blockerGroup.getChildren() as Phaser.Physics.Arcade.Sprite[];
  const boosters = boosterGroup.getChildren() as Phaser.Physics.Arcade.Sprite[];
  const foods = foodGroup.getChildren() as Phaser.Physics.Arcade.Sprite[];

  aiSnakes.forEach((snake) => {
    const head = snake.head;
    if (!head || !head.active) return;

    if (!snake.aiActionTimer || time > snake.aiActionTimer) {
      snake.aiActionTimer = time + Phaser.Math.Between(500, 1500);

      const myVal = (head.getData("value") as number) || 4;
      let targetX = Phaser.Math.Between(100, ARENA_CONFIG.mapWidth - 100);
      let targetY = Phaser.Math.Between(100, ARENA_CONFIG.mapHeight - 100);
      let actionChosen = false;

      // 1. Scan for closest opponent within 320px to chase or flee
      let closestOther: Snake | null = null;
      let minSnakeDist = 320;

      for (let i = 0; i < allSnakes.length; i++) {
        const other = allSnakes[i];
        if (other === snake || !other.head.active) continue;
        // Skip chasing shielded targets (waste of time until shield drops)
        const dist = Phaser.Math.Distance.Between(head.x, head.y, other.head.x, other.head.y);
        if (dist < minSnakeDist) {
          minSnakeDist = dist;
          closestOther = other;
        }
      }

      if (closestOther) {
        const otherHead = closestOther.head;
        const otherVal = (otherHead.getData("value") as number) || 4;
        const otherShielded = isSnakeShielded(closestOther, time);

        if (otherVal > myVal) {
          // Flee from larger snake
          const angle = Phaser.Math.Angle.Between(otherHead.x, otherHead.y, head.x, head.y);
          targetX = head.x + Math.cos(angle) * 450;
          targetY = head.y + Math.sin(angle) * 450;
          snake.boostActive = true;
          actionChosen = true;
        } else if (!otherShielded) {
          // Chase equal or smaller unshielded prey
          targetX = otherHead.x;
          targetY = otherHead.y;
          snake.boostActive = Phaser.Math.Between(0, 10) > 4;
          actionChosen = true;
        }
      }

      // 2. Scan for nearby boosters within 250px
      if (!actionChosen) {
        let closestBooster: Phaser.Physics.Arcade.Sprite | null = null;
        let minBoosterDist = 250;

        for (let i = 0; i < boosters.length; i++) {
          const b = boosters[i];
          if (!b.active) continue;
          const dist = Phaser.Math.Distance.Between(head.x, head.y, b.x, b.y);
          if (dist < minBoosterDist) {
            minBoosterDist = dist;
            closestBooster = b;
          }
        }

        if (closestBooster) {
          targetX = closestBooster.x;
          targetY = closestBooster.y;
          snake.boostActive = false;
          actionChosen = true;
        }
      }

      // 3. Scan for closest food
      if (!actionChosen) {
        let closestFood: Phaser.Physics.Arcade.Sprite | null = null;
        let minFoodDist: number = ARENA_CONFIG.mapWidth;

        for (let i = 0; i < foods.length; i++) {
          const f = foods[i];
          if (!f.active) continue;
          const dist = Phaser.Math.Distance.Between(head.x, head.y, f.x, f.y);
          if (dist < minFoodDist) {
            minFoodDist = dist;
            closestFood = f;
          }
        }

        if (closestFood) {
          targetX = closestFood.x;
          targetY = closestFood.y;
        }
        snake.boostActive = false;
      }

      snake.aiTargetX = Phaser.Math.Clamp(targetX, 50, ARENA_CONFIG.mapWidth - 50);
      snake.aiTargetY = Phaser.Math.Clamp(targetY, 50, ARENA_CONFIG.mapHeight - 50);
    }

    if (snake.aiTargetX !== undefined && snake.aiTargetY !== undefined) {
      const dist = Phaser.Math.Distance.Between(head.x, head.y, snake.aiTargetX, snake.aiTargetY);
      if (dist > 15) {
        const angle = Phaser.Math.Angle.Between(head.x, head.y, snake.aiTargetX, snake.aiTargetY);

        let speed = snake.speed;
        if (snake.boostActive) {
          speed *= ARENA_CONFIG.sprintMultiplier;
        }

        if (snake.boosterType) {
          speed *= BOOSTER_SPECS[snake.boosterType].speedMultiplier;
        }

        let vx = Math.cos(angle) * speed;
        let vy = Math.sin(angle) * speed;

        // Obstacle repulsion within 120px
        for (let i = 0; i < blockers.length; i++) {
          const blocker = blockers[i];
          if (!blocker.active) continue;
          const d = Phaser.Math.Distance.Between(head.x, head.y, blocker.x, blocker.y);
          if (d < 120) {
            const repelAngle = Phaser.Math.Angle.Between(blocker.x, blocker.y, head.x, head.y);
            const force = (120 - d) * 3.5;
            vx += Math.cos(repelAngle) * force;
            vy += Math.sin(repelAngle) * force;
          }
        }

        const finalAngle = Phaser.Math.Angle.Between(0, 0, vx, vy);
        head.setRotation(0);
        head.setVelocity(Math.cos(finalAngle) * speed, Math.sin(finalAngle) * speed);
      } else {
        head.setVelocity(0, 0);
        snake.aiActionTimer = 0;
      }
    }
  });
}
