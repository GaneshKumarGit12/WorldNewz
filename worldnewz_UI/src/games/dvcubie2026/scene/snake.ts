import Phaser from "phaser";
import { ARENA_CONFIG, getCubeProperties } from "./config";
import { ensureCubeTexture } from "./textures";
import { spawnSingleFood } from "./spawner";
import type { SkinId, Snake } from "./types";

export function getSnakeScore(snake: Snake | undefined | null): number {
  if (!snake || !snake.head || !snake.head.active) {
    return 0;
  }
  return (snake.head.getData("value") as number) || 2;
}

export function isSnakeShielded(snake: Snake, time: number): boolean {
  return time < snake.shieldUntil;
}

export function createMergeParticles(
  scene: Phaser.Scene,
  x: number,
  y: number,
  value: number,
  skin: SkinId
): void {
  const { colors } = getCubeProperties(value, skin);
  const hexColor = Phaser.Display.Color.HexStringToColor(colors.bg).color;

  for (let i = 0; i < 8; i++) {
    const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
    const travel = Phaser.Math.FloatBetween(22, 46);
    const circle = scene.add.circle(x, y, Phaser.Math.Between(3, 6), hexColor);
    circle.setDepth(y + 4000);

    scene.tweens.add({
      targets: circle,
      x: x + Math.cos(angle) * travel,
      y: y + Math.sin(angle) * travel,
      alpha: 0,
      scale: 0.12,
      duration: 320,
      ease: "Cubic.easeOut",
      onComplete: () => circle.destroy(),
    });
  }
}

export interface SpawnSnakeCallbacks {
  foodGroup: Phaser.Physics.Arcade.Group;
  boosterGroup: Phaser.Physics.Arcade.Group;
  blockerGroup: Phaser.Physics.Arcade.StaticGroup;
  onFoodEat: (snake: Snake, food: Phaser.Physics.Arcade.Sprite) => void;
  onBoosterEat: (snake: Snake, booster: Phaser.Physics.Arcade.Sprite) => void;
}

export function spawnSnake(
  scene: Phaser.Scene,
  skin: SkinId,
  name: string,
  isAI: boolean,
  x: number,
  y: number,
  startVal: number,
  now: number,
  callbacks: SpawnSnakeCallbacks
): Snake {
  const texKey = ensureCubeTexture(scene, startVal, skin);
  const head = scene.physics.add.sprite(x, y, texKey);
  head.setData("value", startVal);
  head.setData("name", name);
  head.setDepth(y);

  const body = head.body as Phaser.Physics.Arcade.Body;
  body.setAllowGravity(false);
  body.setCollideWorldBounds(true);

  const displayName = isAI ? `[BOT] ${name}` : name;
  const textTag = scene.add
    .text(x, y - 42, displayName, {
      fontSize: "12px",
      color: isAI ? "#cbd5e1" : "#e9d5ff",
      fontStyle: "bold",
      fontFamily: '"Outfit", "Inter", sans-serif',
      stroke: "#070514",
      strokeThickness: 3,
    })
    .setOrigin(0.5)
    .setDepth(y + 5000);

  let accentRing: Phaser.GameObjects.Arc | undefined;
  if (!isAI) {
    accentRing = scene.add
      .circle(x, y + 6, 30, ARENA_CONFIG.accentColor, 0.14)
      .setStrokeStyle(2.5, ARENA_CONFIG.accentColor, 0.92)
      .setDepth(y - 1);
  }

  const shieldRing = scene.add
    .circle(x, y, 36, ARENA_CONFIG.shieldColor, 0.12)
    .setStrokeStyle(2, ARENA_CONFIG.shieldColor, 0.85)
    .setDepth(y + 3000);

  const snake: Snake = {
    id: isAI ? `ai_${Phaser.Math.RND.uuid()}` : "player",
    name,
    isAI,
    head,
    segments: [],
    speed: ARENA_CONFIG.baseSpeed,
    boostActive: false,
    boostCooldown: 100,
    shieldUntil: now + ARENA_CONFIG.spawnShieldMs,
    textTag,
    accentRing,
    shieldRing,
    colliders: [],
  };

  const foodOverlap = scene.physics.add.overlap(head, callbacks.foodGroup, (_head, food) => {
    callbacks.onFoodEat(snake, food as Phaser.Physics.Arcade.Sprite);
  });

  const boosterOverlap = scene.physics.add.overlap(head, callbacks.boosterGroup, (_head, booster) => {
    callbacks.onBoosterEat(snake, booster as Phaser.Physics.Arcade.Sprite);
  });

  const blockerCollider = scene.physics.add.collider(head, callbacks.blockerGroup);

  snake.colliders.push(foodOverlap, boosterOverlap, blockerCollider);

  return snake;
}

export function updateSnakeTrail(snake: Snake, skin: SkinId): void {
  if (!snake.head || !snake.head.active) return;

  snake.head.setDepth(snake.head.y);

  const sprites = [snake.head, ...snake.segments.map((s) => s.sprite)];
  for (let i = 1; i < sprites.length; i++) {
    const seg = sprites[i];
    const target = sprites[i - 1];
    if (!seg.active || !target.active) continue;

    const val = (seg.getData("value") as number) || 2;
    const { size } = getCubeProperties(val, skin);
    const followDist = size * 0.7;

    const dist = Phaser.Math.Distance.Between(seg.x, seg.y, target.x, target.y);
    if (dist > followDist) {
      const angle = Phaser.Math.Angle.Between(seg.x, seg.y, target.x, target.y);
      seg.x = target.x - Math.cos(angle) * followDist;
      seg.y = target.y - Math.sin(angle) * followDist;
      seg.setRotation(0);
    }

    seg.setDepth(seg.y);
  }
}

export function updateSnakeVisuals(snake: Snake, time: number, skin: SkinId): void {
  if (!snake.head || !snake.head.active) return;

  const headVal = (snake.head.getData("value") as number) || 4;
  const { size } = getCubeProperties(headVal, skin);

  if (snake.textTag && snake.textTag.active) {
    snake.textTag.setPosition(snake.head.x, snake.head.y - size * 0.62 - 12);
    snake.textTag.setDepth(snake.head.y + 5000);
  }

  if (snake.accentRing && snake.accentRing.active) {
    const ringRadius = Math.max(26, size * 0.56);
    snake.accentRing.setPosition(snake.head.x, snake.head.y + size * 0.12);
    snake.accentRing.setRadius(ringRadius);
    snake.accentRing.setDepth(snake.head.y - 1);
  }

  if (snake.shieldRing && snake.shieldRing.active) {
    if (time < snake.shieldUntil) {
      const remainingRatio = (snake.shieldUntil - time) / ARENA_CONFIG.spawnShieldMs;
      const pulse = 0.55 + 0.35 * Math.sin(time * 0.015);
      snake.shieldRing.setPosition(snake.head.x, snake.head.y);
      snake.shieldRing.setRadius(Math.max(32, size * 0.68));
      snake.shieldRing.setAlpha(Math.min(1, remainingRatio * 1.4) * pulse);
      snake.shieldRing.setDepth(snake.head.y + 3000);
    } else {
      snake.shieldRing.destroy();
      snake.shieldRing = undefined;
    }
  }
}

export function appendTailSegment(
  scene: Phaser.Scene,
  snake: Snake,
  val: number,
  skin: SkinId
): void {
  if (!snake.head || !snake.head.active) return;

  let lastX = snake.head.x;
  let lastY = snake.head.y;
  let lastRotation = snake.head.rotation;

  if (snake.segments.length > 0) {
    const lastSeg = snake.segments[snake.segments.length - 1].sprite;
    lastX = lastSeg.x;
    lastY = lastSeg.y;
    lastRotation = lastSeg.rotation;
  }

  const { size } = getCubeProperties(val, skin);
  const spawnX = Phaser.Math.Clamp(lastX - Math.cos(lastRotation) * size, 30, ARENA_CONFIG.mapWidth - 30);
  const spawnY = Phaser.Math.Clamp(lastY - Math.sin(lastRotation) * size, 30, ARENA_CONFIG.mapHeight - 30);

  const texKey = ensureCubeTexture(scene, val, skin);
  const sprite = scene.physics.add.sprite(spawnX, spawnY, texKey);
  sprite.setData("value", val);
  sprite.setDepth(spawnY);

  const body = sprite.body as Phaser.Physics.Arcade.Body;
  body.setAllowGravity(false);
  body.setCollideWorldBounds(true);

  snake.segments.push({ sprite, value: val });
}

export function cascadeMerge(
  scene: Phaser.Scene,
  snake: Snake,
  skin: SkinId,
  onUpdateHeadValue: (snake: Snake, newVal: number) => void,
  isGameOver: () => boolean
): void {
  let hasDuplicates = true;
  let safetyCounter = 0;

  while (hasDuplicates && safetyCounter < 100 && !isGameOver() && snake.head?.active) {
    safetyCounter++;
    hasDuplicates = false;

    const values: number[] = [snake.head.getData("value") as number];
    snake.segments.forEach((seg) => values.push(seg.value));

    let dupVal = -1;
    let firstIdx = -1;
    let secondIdx = -1;

    for (let i = 0; i < values.length; i++) {
      for (let j = i + 1; j < values.length; j++) {
        if (values[i] === values[j]) {
          dupVal = values[i];
          firstIdx = i;
          secondIdx = j;
          break;
        }
      }
      if (dupVal !== -1) break;
    }

    if (dupVal !== -1) {
      hasDuplicates = true;

      const segToRemoveIdx = secondIdx - 1;
      const segToRemove = snake.segments[segToRemoveIdx];
      if (segToRemove && segToRemove.sprite) {
        if (segToRemove.sprite.active) {
          createMergeParticles(scene, segToRemove.sprite.x, segToRemove.sprite.y, dupVal, skin);
        }
        segToRemove.sprite.destroy();
      }
      snake.segments.splice(segToRemoveIdx, 1);

      const newVal = dupVal * 2;
      if (firstIdx === 0) {
        onUpdateHeadValue(snake, newVal);
      } else {
        const segToDoubleIdx = firstIdx - 1;
        const segToDouble = snake.segments[segToDoubleIdx];
        if (segToDouble && segToDouble.sprite?.active) {
          segToDouble.value = newVal;
          segToDouble.sprite.setData("value", newVal);
          const texKey = ensureCubeTexture(scene, newVal, skin);
          segToDouble.sprite.setTexture(texKey);
          createMergeParticles(scene, segToDouble.sprite.x, segToDouble.sprite.y, newVal, skin);
        }
      }
    }
  }
}

export function cleanupSnakeVisualsAndPhysics(scene: Phaser.Scene, snake: Snake): void {
  snake.colliders.forEach((collider) => {
    try {
      scene.physics.world.removeCollider(collider);
    } catch {
      // Ignore if world is shutting down
    }
  });
  snake.colliders = [];

  if (snake.textTag && snake.textTag.active) {
    snake.textTag.destroy();
  }
  if (snake.accentRing && snake.accentRing.active) {
    snake.accentRing.destroy();
    snake.accentRing = undefined;
  }
  if (snake.shieldRing && snake.shieldRing.active) {
    snake.shieldRing.destroy();
    snake.shieldRing = undefined;
  }
}

export function destroySnakeAndScatter(
  scene: Phaser.Scene,
  snake: Snake,
  foodGroup: Phaser.Physics.Arcade.Group,
  skin: SkinId
): number {
  // Capture final score BEFORE destroying the head sprite!
  const finalScore = getSnakeScore(snake);

  if (snake.head && snake.head.active && finalScore > 0) {
    spawnSingleFood(
      scene,
      foodGroup,
      skin,
      snake.head.x + Phaser.Math.Between(-30, 30),
      snake.head.y + Phaser.Math.Between(-30, 30),
      finalScore
    );
  }

  snake.segments.forEach((seg) => {
    if (seg.sprite && seg.sprite.active) {
      spawnSingleFood(
        scene,
        foodGroup,
        skin,
        seg.sprite.x + Phaser.Math.Between(-20, 20),
        seg.sprite.y + Phaser.Math.Between(-20, 20),
        seg.value
      );
      seg.sprite.destroy();
    }
  });
  snake.segments = [];

  cleanupSnakeVisualsAndPhysics(scene, snake);

  if (snake.head && snake.head.active) {
    snake.head.destroy();
  }

  return finalScore;
}
