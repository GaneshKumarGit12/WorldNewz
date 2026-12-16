import type Phaser from "phaser";
import { ARENA_CONFIG, BOOSTER_SPECS } from "./config";
import type { BoosterType, Snake } from "./types";

export class ArenaMinimap {
  private scene: Phaser.Scene;
  private graphics: Phaser.GameObjects.Graphics;
  private label: Phaser.GameObjects.Text;
  private size = 112;
  private margin = 12;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.graphics = scene.add.graphics();
    this.graphics.setScrollFactor(0);
    this.graphics.setDepth(100000);

    this.label = scene.add
      .text(0, 0, "RADAR", {
        fontSize: "9px",
        color: "#94a3b8",
        fontStyle: "bold",
        fontFamily: '"Outfit", "Inter", sans-serif',
      })
      .setScrollFactor(0)
      .setDepth(100001);

    this.updateLayout(scene.scale.width, scene.scale.height);
  }

  public updateLayout(viewWidth: number, viewHeight: number): void {
    this.size = viewWidth < 520 ? 86 : 112;
    this.margin = viewWidth < 520 ? 10 : 14;
    const x = this.margin;
    const y = Math.max(8, viewHeight - this.size - this.margin);
    this.label.setPosition(x + 7, y + 4);
  }

  public render(
    time: number,
    playerSnake: Snake | undefined,
    aiSnakes: Snake[],
    boosterGroup: Phaser.Physics.Arcade.Group,
    blockerGroup: Phaser.Physics.Arcade.StaticGroup
  ): void {
    const viewW = this.scene.scale.width;
    const viewH = this.scene.scale.height;
    const size = this.size;
    const x0 = this.margin;
    const y0 = Math.max(8, viewH - size - this.margin);
    const scaleX = size / ARENA_CONFIG.mapWidth;
    const scaleY = size / ARENA_CONFIG.mapHeight;

    this.label.setPosition(x0 + 7, y0 + 4);

    const g = this.graphics;
    g.clear();

    // Rounded radar backdrop (opaque enough to block arena cubes underneath)
    g.fillStyle(0x0b0d1c, 0.92);
    g.fillRoundedRect(x0, y0, size, size, 10);
    g.lineStyle(1.5, 0xa855f7, 0.45);
    g.strokeRoundedRect(x0, y0, size, size, 10);

    // Subtle crosshair lines
    g.lineStyle(1, 0x1e2240, 0.7);
    g.lineBetween(x0 + size / 2, y0 + 2, x0 + size / 2, y0 + size - 2);
    g.lineBetween(x0 + 2, y0 + size / 2, x0 + size - 2, y0 + size / 2);

    // Blockers
    g.fillStyle(0x475569, 0.6);
    const blockers = blockerGroup.getChildren() as Phaser.Physics.Arcade.Sprite[];
    for (let i = 0; i < blockers.length; i++) {
      const b = blockers[i];
      if (!b.active) continue;
      g.fillRect(x0 + b.x * scaleX - 1, y0 + b.y * scaleY - 1, 2.2, 2.2);
    }

    // Boosters
    const boosters = boosterGroup.getChildren() as Phaser.Physics.Arcade.Sprite[];
    for (let i = 0; i < boosters.length; i++) {
      const b = boosters[i];
      if (!b.active) continue;
      const type = b.getData("type") as BoosterType | undefined;
      const isHazard = type ? BOOSTER_SPECS[type]?.isHazard : false;
      g.fillStyle(isHazard ? 0xef4444 : 0xfbbf24, 0.9);
      g.fillCircle(x0 + b.x * scaleX, y0 + b.y * scaleY, 2);
    }

    // AI Bots
    g.fillStyle(0xec4899, 0.92);
    for (let i = 0; i < aiSnakes.length; i++) {
      const ai = aiSnakes[i];
      if (!ai.head || !ai.head.active) continue;
      g.fillCircle(x0 + ai.head.x * scaleX, y0 + ai.head.y * scaleY, 2.8);
    }

    // Player (pulsing accent + white core)
    if (playerSnake && playerSnake.head && playerSnake.head.active) {
      const px = x0 + playerSnake.head.x * scaleX;
      const py = y0 + playerSnake.head.y * scaleY;
      const pulseR = 4.6 + Math.sin(time * 0.008) * 1.1;
      g.fillStyle(0xa855f7, 0.45);
      g.fillCircle(px, py, pulseR);
      g.fillStyle(0xffffff, 1);
      g.fillCircle(px, py, 2.6);
    }

    // Keep within bounds on ultra-small viewports
    if (viewW < 200 || viewH < 200) {
      g.setVisible(false);
      this.label.setVisible(false);
    } else {
      g.setVisible(true);
      this.label.setVisible(true);
    }
  }

  public destroy(): void {
    this.graphics.destroy();
    this.label.destroy();
  }
}
