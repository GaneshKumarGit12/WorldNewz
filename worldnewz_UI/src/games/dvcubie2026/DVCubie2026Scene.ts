import Phaser from "phaser";
import { ARENA_CONFIG, BOOSTER_SPECS, BOT_NAMES, NEXT_CUBE_VALUES, isSkinId } from "./scene/config";
import {
  ensureCubeTexture,
  generateBoosterTextures,
  generateInitialCubeTextures,
  generateObstacleTextures,
} from "./scene/textures";
import {
  findSafeSpawnPoint,
  spawnInitialBlockers,
  spawnInitialBoosters,
  spawnInitialFood,
  spawnSingleBooster,
  spawnSingleFood,
} from "./scene/spawner";
import {
  cleanupSnakeVisualsAndPhysics,
  destroySnakeAndScatter,
  getSnakeScore,
  spawnSnake,
  updateSnakeTrail,
  updateSnakeVisuals,
} from "./scene/snake";
import { updateAIMovement } from "./scene/ai";
import {
  checkSnakeCollisions,
  handleBoosterEating,
  handleFoodEating,
  type CollisionContext,
} from "./scene/collisions";
import { ArenaMinimap } from "./scene/minimap";
import type { SkinId, Snake } from "./scene/types";

interface KeyboardControls {
  up: Phaser.Input.Keyboard.Key;
  down: Phaser.Input.Keyboard.Key;
  left: Phaser.Input.Keyboard.Key;
  right: Phaser.Input.Keyboard.Key;
  w: Phaser.Input.Keyboard.Key;
  a: Phaser.Input.Keyboard.Key;
  s: Phaser.Input.Keyboard.Key;
  d: Phaser.Input.Keyboard.Key;
  space: Phaser.Input.Keyboard.Key;
}

export default class DVCubie2026Scene extends Phaser.Scene {
  private playerSnake!: Snake;
  private aiSnakes: Snake[] = [];
  private foodGroup!: Phaser.Physics.Arcade.Group;
  private blockerGroup!: Phaser.Physics.Arcade.StaticGroup;
  private boosterGroup!: Phaser.Physics.Arcade.Group;
  private minimap?: ArenaMinimap;

  // Game state
  private isGameOver = false;
  private nextCubeVal = 2;
  private equippedSkin: SkinId = "default";
  private runStartPerfMs = 0;
  private pausedTotalMs = 0;
  private pauseStartPerfMs: number | null = null;

  // Input state
  private controlMode: "idle" | "pointer" | "keyboard" = "idle";
  private mouseBoostActive = false;
  private mobileBoostActive = false;
  private keys?: KeyboardControls;

  // Throttling / change-gating caches (avoids 60-120 React re-renders/sec)
  private lastEmittedCooldown = 100;
  private lastEmittedBoosterDeciSec = -1;
  private lastEmittedElapsedDeciSec = -1;
  private scoreTimer?: Phaser.Time.TimerEvent;
  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super("DVCubie2026Scene");
  }

  create(): void {
    this.isGameOver = false;
    this.aiSnakes = [];
    this.controlMode = "idle";
    this.mouseBoostActive = false;
    this.mobileBoostActive = false;
    this.runStartPerfMs = performance.now();
    this.pausedTotalMs = 0;
    this.pauseStartPerfMs = null;
    this.lastEmittedCooldown = 100;
    this.lastEmittedBoosterDeciSec = -1;
    this.lastEmittedElapsedDeciSec = -1;

    // Cache equipped skin once per round (never read localStorage inside update loop!)
    const storedSkin = localStorage.getItem("dvcubie_equipped_skin");
    this.equippedSkin = isSkinId(storedSkin) ? storedSkin : "default";

    this.cameras.main.setBackgroundColor(ARENA_CONFIG.arenaBgHex);
    this.physics.world.setBounds(0, 0, ARENA_CONFIG.mapWidth, ARENA_CONFIG.mapHeight);
    this.cameras.main.setBounds(0, 0, ARENA_CONFIG.mapWidth, ARENA_CONFIG.mapHeight);

    // Draw V2 arena floor grid with major-intersection depth dots
    const gridGfx = this.add.graphics();
    gridGfx.setDepth(-1000);
    gridGfx.lineStyle(1, ARENA_CONFIG.gridLineColor, ARENA_CONFIG.gridLineAlpha);
    for (let x = 0; x <= ARENA_CONFIG.mapWidth; x += ARENA_CONFIG.gridStep) {
      gridGfx.lineBetween(x, 0, x, ARENA_CONFIG.mapHeight);
    }
    for (let y = 0; y <= ARENA_CONFIG.mapHeight; y += ARENA_CONFIG.gridStep) {
      gridGfx.lineBetween(0, y, ARENA_CONFIG.mapWidth, y);
    }

    // Major-grid node markers every 320px for spatial speed feedback
    const majorStep = ARENA_CONFIG.gridStep * 4;
    gridGfx.fillStyle(ARENA_CONFIG.accentColor, 0.22);
    for (let x = majorStep; x < ARENA_CONFIG.mapWidth; x += majorStep) {
      for (let y = majorStep; y < ARENA_CONFIG.mapHeight; y += majorStep) {
        gridGfx.fillCircle(x, y, 3);
      }
    }

    // Crisp glowing arena outer boundary
    gridGfx.lineStyle(8, ARENA_CONFIG.accentColor, 0.14);
    gridGfx.strokeRect(4, 4, ARENA_CONFIG.mapWidth - 8, ARENA_CONFIG.mapHeight - 8);
    gridGfx.lineStyle(2.5, ARENA_CONFIG.accentColor, 0.6);
    gridGfx.strokeRect(2, 2, ARENA_CONFIG.mapWidth - 4, ARENA_CONFIG.mapHeight - 4);

    // Dynamic textures
    generateInitialCubeTextures(this, this.equippedSkin);
    generateObstacleTextures(this);
    generateBoosterTextures(this);

    // Physics groups
    this.foodGroup = this.physics.add.group();
    this.blockerGroup = this.physics.add.staticGroup();
    this.boosterGroup = this.physics.add.group();

    spawnInitialFood(this, this.foodGroup, this.equippedSkin);
    spawnInitialBlockers(this.blockerGroup);
    spawnInitialBoosters(this.boosterGroup);

    const spawnCallbacks = this.createSpawnCallbacks();
    const now = this.time.now;

    // Spawn player at center with 2.5s spawn shield
    this.playerSnake = spawnSnake(
      this,
      this.equippedSkin,
      "Player (You)",
      false,
      ARENA_CONFIG.playerStartX,
      ARENA_CONFIG.playerStartY,
      ARENA_CONFIG.playerStartValue,
      now,
      spawnCallbacks
    );

    this.cameras.main.startFollow(this.playerSnake.head, true, 0.12, 0.12);
    this.cameras.main.setZoom(1.0);

    // Spawn AI bots safely outside player's initial radius
    for (let i = 0; i < BOT_NAMES.length; i++) {
      const { x, y } = findSafeSpawnPoint(
        ARENA_CONFIG.playerStartX,
        ARENA_CONFIG.playerStartY,
        ARENA_CONFIG.initialSpawnAvoidDist,
        100
      );
      const startVal = Phaser.Math.RND.pick([2, 4, 8, 16]);
      this.aiSnakes.push(
        spawnSnake(this, this.equippedSkin, BOT_NAMES[i], true, x, y, startVal, now, spawnCallbacks)
      );
    }

    // Roll initial next cube & emit initial HUD values
    this.rollNextCube();
    this.game.events.emit("score-changed", ARENA_CONFIG.playerStartValue);
    this.game.events.emit("boost-cooldown-changed", 100);
    this.game.events.emit("elapsed-time-changed", 0);
    this.updateArenaRankings();

    // Pointer listeners (prevents initial top-left drift before user input)
    this.input.on("pointermove", () => {
      this.controlMode = "pointer";
    });

    this.input.on("pointerdown", (pointer: Phaser.Input.Pointer) => {
      this.controlMode = "pointer";
      if (!pointer.wasTouch) {
        this.mouseBoostActive = true;
      }
    });

    this.input.on("pointerup", () => {
      this.mouseBoostActive = false;
    });

    this.input.on("gameout", () => {
      this.mouseBoostActive = false;
    });

    // Keyboard controls (WASD / Arrow keys + Spacebar sprint)
    if (this.input.keyboard) {
      this.keys = {
        up: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.UP),
        down: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN),
        left: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT),
        right: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT),
        w: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        a: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        s: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
        d: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
        space: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
      };
    }

    // Live camera-fixed minimap
    this.minimap = new ArenaMinimap(this);
    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.minimap?.updateLayout(gameSize.width, gameSize.height);
    };
    this.scale.on("resize", this.resizeHandler);

    // Periodic score & rankings sync
    this.scoreTimer = this.time.addEvent({
      delay: 500,
      callback: () => {
        if (!this.isGameOver && this.playerSnake?.head?.active) {
          const score = getSnakeScore(this.playerSnake);
          this.game.events.emit("score-changed", score);
          this.updateArenaRankings();
        }
      },
      loop: true,
    });

    // Track exact pause/resume wall-clock intervals so Completed Time (CT) is millisecond-accurate
    this.events.on(Phaser.Scenes.Events.PAUSE, this.handleScenePause, this);
    this.events.on(Phaser.Scenes.Events.RESUME, this.handleSceneResume, this);

    // Clean up timers & custom objects on shutdown/destroy
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.handleSceneShutdown, this);
    this.events.once(Phaser.Scenes.Events.DESTROY, this.handleSceneShutdown, this);
  }

  private handleScenePause(): void {
    if (this.pauseStartPerfMs === null) {
      this.pauseStartPerfMs = performance.now();
    }
  }

  private handleSceneResume(): void {
    if (this.pauseStartPerfMs !== null) {
      this.pausedTotalMs += performance.now() - this.pauseStartPerfMs;
      this.pauseStartPerfMs = null;
    }
  }

  private getElapsedMs(): number {
    if (this.runStartPerfMs <= 0) return 0;
    const now = this.pauseStartPerfMs ?? performance.now();
    return Math.max(0, Math.round(now - this.runStartPerfMs - this.pausedTotalMs));
  }

  private handleSceneShutdown(): void {
    this.events.off(Phaser.Scenes.Events.PAUSE, this.handleScenePause, this);
    this.events.off(Phaser.Scenes.Events.RESUME, this.handleSceneResume, this);
    if (this.scoreTimer) {
      this.scoreTimer.remove(false);
      this.scoreTimer = undefined;
    }
    if (this.resizeHandler) {
      this.scale.off("resize", this.resizeHandler);
      this.resizeHandler = undefined;
    }
    if (this.minimap) {
      this.minimap.destroy();
      this.minimap = undefined;
    }
    if (this.playerSnake) {
      cleanupSnakeVisualsAndPhysics(this, this.playerSnake);
    }
    this.aiSnakes.forEach((ai) => cleanupSnakeVisualsAndPhysics(this, ai));
  }

  update(time: number, delta: number): void {
    if (this.isGameOver) return;

    // Clamp dt to protect against tab-switch spikes (consistent 60Hz / 120Hz / 144Hz physics)
    const dt = Math.min(delta / 1000, 0.05);

    // Emit true wall-clock active gameplay elapsed time (independent of frame rate & excluding pause)
    const currentElapsedMs = this.getElapsedMs();
    const elapsedDeciSec = Math.floor(currentElapsedMs / 100);
    if (elapsedDeciSec !== this.lastEmittedElapsedDeciSec) {
      this.lastEmittedElapsedDeciSec = elapsedDeciSec;
      this.game.events.emit("elapsed-time-changed", currentElapsedMs);
    }

    // 1. Move Player
    this.updatePlayerMovement(dt);

    // 2. Move AI Bots
    updateAIMovement(
      time,
      this.playerSnake,
      this.aiSnakes,
      this.foodGroup,
      this.boosterGroup,
      this.blockerGroup
    );

    // 3. Update kinematic trails & Y-depth visuals
    updateSnakeTrail(this.playerSnake, this.equippedSkin);
    updateSnakeVisuals(this.playerSnake, time, this.equippedSkin);
    this.aiSnakes.forEach((ai) => {
      updateSnakeTrail(ai, this.equippedSkin);
      updateSnakeVisuals(ai, time, this.equippedSkin);
    });

    // 4. PVP collisions
    checkSnakeCollisions(this.createCollisionContext(time));
    if (this.isGameOver) return;

    // 5. Update booster timers for player (throttled to 0.1s increments)
    if (this.playerSnake && this.playerSnake.boosterTimer && this.playerSnake.boosterTimer > 0) {
      this.playerSnake.boosterTimer -= dt;
      const clampedTime = Math.max(0, this.playerSnake.boosterTimer);
      const deciSec = Math.round(clampedTime * 10);

      if (this.playerSnake.boosterTimer <= 0) {
        this.playerSnake.boosterTimer = 0;
        this.playerSnake.boosterType = null;
        this.lastEmittedBoosterDeciSec = -1;
        this.game.events.emit("booster-deactivated");
      } else if (deciSec !== this.lastEmittedBoosterDeciSec && this.playerSnake.boosterType) {
        this.lastEmittedBoosterDeciSec = deciSec;
        this.game.events.emit("booster-tick", {
          type: this.playerSnake.boosterType,
          time: clampedTime,
        });
      }
    }

    // 6. Update booster timers for AI
    this.aiSnakes.forEach((ai) => {
      if (ai.boosterTimer && ai.boosterTimer > 0) {
        ai.boosterTimer -= dt;
        if (ai.boosterTimer <= 0) {
          ai.boosterTimer = 0;
          ai.boosterType = null;
        }
      }
    });

    // 7. Refill food & boosters
    if (this.foodGroup.countActive() < ARENA_CONFIG.foodRefillThreshold) {
      spawnSingleFood(this, this.foodGroup, this.equippedSkin);
    }
    if (this.boosterGroup.countActive() < ARENA_CONFIG.maxBoosters) {
      spawnSingleBooster(this.boosterGroup);
    }

    // 8. Render camera-fixed radar minimap
    this.minimap?.render(
      time,
      this.playerSnake,
      this.aiSnakes,
      this.boosterGroup,
      this.blockerGroup
    );
  }

  public setMobileBoost(active: boolean): void {
    this.mobileBoostActive = active;
  }

  private updatePlayerMovement(dt: number): void {
    const head = this.playerSnake?.head;
    if (!head || !head.active) return;

    // Check keyboard directional input
    let kx = 0;
    let ky = 0;
    if (this.keys) {
      if (this.keys.left.isDown || this.keys.a.isDown) kx -= 1;
      if (this.keys.right.isDown || this.keys.d.isDown) kx += 1;
      if (this.keys.up.isDown || this.keys.w.isDown) ky -= 1;
      if (this.keys.down.isDown || this.keys.s.isDown) ky += 1;
    }

    if (kx !== 0 || ky !== 0) {
      this.controlMode = "keyboard";
    }

    const spaceHeld = Boolean(this.keys?.space.isDown);
    const wantsBoost = this.mouseBoostActive || this.mobileBoostActive || spaceHeld;
    this.playerSnake.boostActive = wantsBoost;

    let moveAngle: number | null = null;

    if (this.controlMode === "keyboard" && (kx !== 0 || ky !== 0)) {
      moveAngle = Math.atan2(ky, kx);
    } else if (this.controlMode === "pointer") {
      // Keep pointer world coordinates fresh even while cursor stays stationary and camera moves
      const pointer = this.input.activePointer;
      pointer.updateWorldPoint(this.cameras.main);
      const dist = Phaser.Math.Distance.Between(head.x, head.y, pointer.worldX, pointer.worldY);
      if (dist > 15) {
        moveAngle = Phaser.Math.Angle.Between(head.x, head.y, pointer.worldX, pointer.worldY);
      }
    }

    const isMoving = moveAngle !== null;
    const isSprinting = isMoving && wantsBoost && this.playerSnake.boostCooldown > 0;

    // Frame-rate independent sprint cooldown update
    if (isSprinting) {
      this.playerSnake.boostCooldown = Math.max(
        0,
        this.playerSnake.boostCooldown - ARENA_CONFIG.sprintDrainPerSec * dt
      );
    } else {
      this.playerSnake.boostCooldown = Math.min(
        100,
        this.playerSnake.boostCooldown + ARENA_CONFIG.sprintRefillPerSec * dt
      );
    }

    const roundedCooldown = Math.floor(this.playerSnake.boostCooldown);
    if (roundedCooldown !== this.lastEmittedCooldown) {
      this.lastEmittedCooldown = roundedCooldown;
      this.game.events.emit("boost-cooldown-changed", this.playerSnake.boostCooldown);
    }

    if (moveAngle !== null) {
      head.setRotation(0);

      let speed = this.playerSnake.speed;
      if (isSprinting) {
        speed *= ARENA_CONFIG.sprintMultiplier;
      }
      if (this.playerSnake.boosterType) {
        speed *= BOOSTER_SPECS[this.playerSnake.boosterType].speedMultiplier;
      }

      head.setVelocity(Math.cos(moveAngle) * speed, Math.sin(moveAngle) * speed);
    } else {
      head.setVelocity(0, 0);
    }
  }

  private createSpawnCallbacks() {
    return {
      foodGroup: this.foodGroup,
      boosterGroup: this.boosterGroup,
      blockerGroup: this.blockerGroup,
      onFoodEat: (snake: Snake, food: Phaser.Physics.Arcade.Sprite) => {
        handleFoodEating(this.createCollisionContext(this.time.now), snake, food);
      },
      onBoosterEat: (snake: Snake, booster: Phaser.Physics.Arcade.Sprite) => {
        handleBoosterEating(this.createCollisionContext(this.time.now), snake, booster);
      },
    };
  }

  private createCollisionContext(time: number): CollisionContext {
    return {
      scene: this,
      skin: this.equippedSkin,
      time,
      playerSnake: this.playerSnake,
      aiSnakes: this.aiSnakes,
      foodGroup: this.foodGroup,
      isGameOver: () => this.isGameOver,
      getNextCubeVal: () => this.nextCubeVal,
      rollNextCube: () => this.rollNextCube(),
      updateHeadValue: (snake: Snake, newVal: number) => this.updateHeadValue(snake, newVal),
      destroySnake: (snake: Snake) => this.handleDestroySnake(snake),
      onPlayerTailGrow: (tailLength: number) => {
        this.game.events.emit("snake-grown", { tailLength });
      },
    };
  }

  private updateHeadValue(snake: Snake, newVal: number): void {
    if (this.isGameOver) return;

    const isPlayer = snake === this.playerSnake;

    if (newVal >= ARENA_CONFIG.victoryThreshold) {
      this.isGameOver = true;
      const finalScore = ARENA_CONFIG.victoryScore;
      const playerCurrentScore = isPlayer ? finalScore : getSnakeScore(this.playerSnake);

      // Emit cube-merged before game-completed so gold_medal_merge achievement unlocks for player!
      if (isPlayer) {
        this.game.events.emit("cube-merged", { scoreAwarded: finalScore, mergedValue: finalScore });
      }

      this.game.events.emit("game-completed", {
        winnerName: snake.name,
        finalScore,
        isPlayer,
        playerScore: playerCurrentScore,
        completionTimeMs: this.getElapsedMs(),
      });
      return;
    }

    const texKey = ensureCubeTexture(this, newVal, this.equippedSkin);
    snake.head.setData("value", newVal);
    snake.head.setTexture(texKey);

    if (isPlayer) {
      this.cameras.main.shake(60, 0.003);
      this.game.events.emit("score-changed", newVal);
      this.game.events.emit("cube-merged", { scoreAwarded: newVal, mergedValue: newVal });
      this.game.events.emit("coin-earned", 1);
    }

    this.updateArenaRankings();
  }

  private handleDestroySnake(snake: Snake): void {
    const finalScore = destroySnakeAndScatter(this, snake, this.foodGroup, this.equippedSkin);

    if (snake === this.playerSnake) {
      this.triggerGameOver(finalScore);
    } else {
      const idx = this.aiSnakes.indexOf(snake);
      if (idx !== -1) {
        this.aiSnakes.splice(idx, 1);
      }

      const botName = snake.name;
      this.time.delayedCall(ARENA_CONFIG.aiRespawnDelayMs, () => {
        if (this.isGameOver || !this.scene.isActive()) return;
        const avoidX = this.playerSnake?.head?.active
          ? this.playerSnake.head.x
          : ARENA_CONFIG.playerStartX;
        const avoidY = this.playerSnake?.head?.active
          ? this.playerSnake.head.y
          : ARENA_CONFIG.playerStartY;
        const { x, y } = findSafeSpawnPoint(avoidX, avoidY, ARENA_CONFIG.safeRespawnDist, 100);
        const ai = spawnSnake(
          this,
          this.equippedSkin,
          botName,
          true,
          x,
          y,
          4,
          this.time.now,
          this.createSpawnCallbacks()
        );
        this.aiSnakes.push(ai);
      });
    }
  }

  private triggerGameOver(finalScore: number): void {
    if (this.isGameOver) return;
    this.isGameOver = true;

    const validScore = Math.max(2, finalScore);
    this.game.events.emit("game-over", validScore, this.getElapsedMs());
  }

  private rollNextCube(): void {
    this.nextCubeVal = Phaser.Math.RND.pick([...NEXT_CUBE_VALUES]);
    this.game.events.emit("next-cube-changed", this.nextCubeVal);
  }

  private updateArenaRankings(): void {
    if (this.isGameOver || !this.playerSnake || !this.playerSnake.head?.active) return;

    const rankings = [
      {
        name: this.playerSnake.name,
        score: getSnakeScore(this.playerSnake),
        isPlayer: true,
      },
      ...this.aiSnakes
        .filter((ai) => ai.head && ai.head.active)
        .map((ai) => ({
          name: ai.name,
          score: getSnakeScore(ai),
          isPlayer: false,
        })),
    ].sort((a, b) => b.score - a.score);

    this.game.events.emit("arena-rankings-updated", rankings);
  }
}
