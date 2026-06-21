import Phaser from 'phaser';
import { SCENE_KEYS, GAME_WIDTH, GAME_HEIGHT, COLORS, FONT_CN, FONT_UI } from '../config/GameConfig';

export class PreloadScene extends Phaser.Scene {
  constructor(key: string) {
    super({ key });
  }

  preload(): void {
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;

    this.drawInkBackground();
    this.drawMountainSilhouettes();
    this.createSpiritOrbs();

    // Bagua spinning - outer ring
    const outerRing = this.add.graphics();
    outerRing.lineStyle(1, COLORS.goldDark, 0.25);
    outerRing.strokeCircle(0, 0, 70);
    outerRing.lineStyle(0.5, COLORS.goldBright, 0.15);
    outerRing.strokeCircle(0, 0, 80);
    // Draw trigram dots around ring
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const rx = Math.cos(angle) * 70;
      const ry = Math.sin(angle) * 70;
      outerRing.fillStyle(COLORS.goldBright, 0.3);
      outerRing.fillCircle(rx, ry, 3);
    }
    outerRing.setPosition(cx, cy - 30);
    this.tweens.add({ targets: outerRing, angle: 360, duration: 12000, repeat: -1, ease: 'Linear' });

    // Inner bagua counter-rotate
    const innerRing = this.add.graphics();
    innerRing.lineStyle(0.8, COLORS.goldBright, 0.2);
    innerRing.strokeCircle(0, 0, 45);
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2;
      const rx = Math.cos(angle) * 45;
      const ry = Math.sin(angle) * 45;
      innerRing.fillStyle(COLORS.gold, 0.25);
      innerRing.fillCircle(rx, ry, 2.5);
    }
    innerRing.setPosition(cx, cy - 30);
    this.tweens.add({ targets: innerRing, angle: -360, duration: 8000, repeat: -1, ease: 'Linear' });

    // Bagua symbol
    const bagua = this.add.text(cx, cy - 30, '\u262F', {
      fontSize: '64px', color: '#3a3428', fontFamily: FONT_CN,
    }).setOrigin(0.5).setAlpha(0.5);
    this.tweens.add({ targets: bagua, angle: 360, duration: 8000, repeat: -1, ease: 'Linear' });

    // Title
    const titleShadow = this.add.text(cx + 2, cy + 42, '\u4ED9\u9014 \u00B7 \u722C\u884C\u8005', {
      fontSize: '28px', color: '#0a0c12', fontFamily: FONT_CN, fontStyle: 'bold',
    }).setOrigin(0.5);
    const titleMain = this.add.text(cx, cy + 40, '\u4ED9\u9014 \u00B7 \u722C\u884C\u8005', {
      fontSize: '28px', color: '#c9a84c', fontFamily: FONT_CN, fontStyle: 'bold',
    }).setOrigin(0.5);
    this.tweens.add({ targets: titleMain, alpha: { from: 0.6, to: 1 }, duration: 2000, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    titleShadow.setAlpha(0.5);

    // Loading text
    const loadText = this.add.text(cx, cy + 75, '\u51DD \u805A \u7075 \u529B', {
      fontSize: '16px', color: '#8899aa', fontFamily: FONT_CN,
    }).setOrigin(0.5);

    // Progress bar - ornate frame
    const barW = 380;
    const barH = 14;
    const barY = cy + 105;

    // Outer ornate frame
    const frameG = this.add.graphics();
    frameG.lineStyle(1.5, COLORS.panelBorder, 0.7);
    frameG.strokeRoundedRect(cx - barW / 2 - 2, barY - barH / 2 - 2, barW + 4, barH + 4, 8);
    frameG.lineStyle(0.5, COLORS.goldBright, 0.2);
    frameG.strokeRoundedRect(cx - barW / 2 + 1, barY - barH / 2 + 1, barW - 2, barH - 2, 6);
    // End caps - diamond decorations
    for (const side of [-1, 1]) {
      const dx = side * (barW / 2 + 10);
      frameG.fillStyle(COLORS.goldDark, 0.4);
      frameG.fillTriangle(cx + dx, barY - 5, cx + dx + side * 5, barY, cx + dx, barY + 5);
    }

    const barBg = this.add.graphics();
    barBg.fillStyle(COLORS.deepInk, 0.9);
    barBg.fillRoundedRect(cx - barW / 2, barY - barH / 2, barW, barH, 7);

    const fillBar = this.add.graphics();
    const pctText = this.add.text(cx, barY + 20, '0%', {
      fontSize: '12px', color: '#7a8090', fontFamily: FONT_UI,
    }).setOrigin(0.5);

    // Five element labels under bar
    const elemLabels = ['\u91D1', '\u6728', '\u6C34', '\u706B', '\u571F'];
    const elemColors = [COLORS.gold, COLORS.wood, COLORS.water, COLORS.fire, COLORS.earth];
    const labelY = barY + 38;
    elemLabels.forEach((label, i) => {
      const lx = cx - 80 + i * 40;
      this.add.text(lx, labelY, label, {
        fontSize: '13px', color: `#${elemColors[i]!.toString(16).padStart(6, '0')}`,
        fontFamily: FONT_CN, fontStyle: 'bold',
      }).setOrigin(0.5).setAlpha(0.5);
    });

    this.load.on('progress', (value: number) => {
      loadText.setText(`\u51DD \u805A \u7075 \u529B  ${Math.floor(value * 100)}%`);
      fillBar.clear();
      const segW = (barW - 4) * value;
      const segCount = Math.max(1, Math.floor(segW / 6));
      for (let i = 0; i < segCount; i++) {
        const t = i / Math.max(1, segCount - 1);
        const ci = Math.floor(t * (elemColors.length - 1));
        fillBar.fillStyle(elemColors[ci] ?? elemColors[elemColors.length - 1], 0.85);
        fillBar.fillRoundedRect(
          cx - barW / 2 + 2 + i * 6, barY - barH / 2 + 2, 7, barH - 4,
          i === 0 ? { tl: 5, bl: 5 } : i === segCount - 1 ? { tr: 5, br: 5 } : 0,
        );
      }
      pctText.setText(`${Math.floor(value * 100)}%`);
    });

    // Generate textures
    this.generateTexture('player', 32, 32, COLORS.gold);
    this.generateTexture('enemy', 40, 40, COLORS.fire);
    this.generateCardTextures();
    this.generateBattleBackground();
    this.generateMenuBackground();
    this.generateDungeonTextures();
  }

  create(): void {
    this.cameras.main.fadeOut(500, 10, 12, 18);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start(SCENE_KEYS.MAIN_MENU);
    });
  }

  private drawInkBackground(): void {
    const g = this.add.graphics();
    const steps = 50;
    const stepH = GAME_HEIGHT / steps;
    for (let i = 0; i < steps; i++) {
      const t = i / steps;
      const brightness = Math.floor(8 + 12 * Math.sin(t * Math.PI));
      const color = Phaser.Display.Color.GetColor(brightness, brightness + 2, brightness + 8);
      g.fillStyle(color, 1);
      g.fillRect(0, i * stepH, GAME_WIDTH, stepH + 1);
    }
    // Subtle vertical ink streaks
    for (let i = 0; i < 8; i++) {
      const sx = Phaser.Math.Between(100, GAME_WIDTH - 100);
      g.fillStyle(0x0a0c14, 0.15);
      g.fillRect(sx, 0, Phaser.Math.Between(1, 3), GAME_HEIGHT);
    }
  }

  private drawMountainSilhouettes(): void {
    const g = this.add.graphics();
    const W = GAME_WIDTH;
    const H = GAME_HEIGHT;
    // Far mountains
    g.fillStyle(0x0d0f18, 0.6);
    g.beginPath();
    g.moveTo(0, H);
    let x = 0;
    while (x < W) {
      const peakH = Phaser.Math.Between(60, 140);
      const peakW = Phaser.Math.Between(100, 250);
      g.lineTo(x + peakW * 0.5, H * 0.7 - peakH);
      g.lineTo(x + peakW, H * 0.7);
      x += peakW;
    }
    g.lineTo(W, H);
    g.closePath();
    g.fillPath();
    // Near mountains
    g.fillStyle(0x0a0c14, 0.8);
    g.beginPath();
    g.moveTo(0, H);
    x = 0;
    while (x < W) {
      const peakH = Phaser.Math.Between(40, 100);
      const peakW = Phaser.Math.Between(80, 180);
      g.lineTo(x + peakW * 0.5, H * 0.8 - peakH);
      g.lineTo(x + peakW, H * 0.8);
      x += peakW;
    }
    g.lineTo(W, H);
    g.closePath();
    g.fillPath();
    // Moon glow
    g.fillStyle(0xf0e6d0, 0.04);
    g.fillCircle(W * 0.2, H * 0.18, 80);
    g.fillStyle(0xf0e6d0, 0.08);
    g.fillCircle(W * 0.2, H * 0.18, 35);
  }

  private createSpiritOrbs(): void {
    for (let i = 0; i < 20; i++) this.spawnOrb();
  }

  private spawnOrb(): void {
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;
    const angle = Math.random() * Math.PI * 2;
    const dist = Phaser.Math.Between(80, 300);
    const sx = cx + Math.cos(angle) * dist;
    const sy = cy + Math.sin(angle) * dist;
    const orb = this.add.graphics();
    const color = [COLORS.goldBright, COLORS.spiritBlue, COLORS.jade][Phaser.Math.Between(0, 2)]!;
    orb.fillStyle(color, Phaser.Math.FloatBetween(0.15, 0.4));
    orb.fillCircle(0, 0, Phaser.Math.Between(1.5, 4));
    orb.fillStyle(color, 0.05);
    orb.fillCircle(0, 0, Phaser.Math.Between(6, 12));
    orb.setPosition(sx, sy);
    this.tweens.add({
      targets: orb,
      x: cx + (Math.random() - 0.5) * 100,
      y: cy - 30 + (Math.random() - 0.5) * 60,
      alpha: 0,
      scaleX: 0.3,
      scaleY: 0.3,
      duration: Phaser.Math.Between(3000, 7000),
      ease: 'Power2',
      onComplete: () => { orb.destroy(); this.spawnOrb(); },
    });
  }

  private generateTexture(key: string, w: number, h: number, color: number): void {
    const g = this.add.graphics();
    g.fillStyle(color, 1);
    g.fillRoundedRect(0, 0, w, h, 4);
    g.generateTexture(key, w, h);
    g.destroy();
  }

  private generateCardTextures(): void {
    const cardW = 96;
    const cardH = 140;
    const elements: Array<{ key: string; color: number; symbol: string }> = [
      { key: 'card_gold', color: COLORS.gold, symbol: '\u91D1' },
      { key: 'card_wood', color: COLORS.wood, symbol: '\u6728' },
      { key: 'card_water', color: COLORS.water, symbol: '\u6C34' },
      { key: 'card_fire', color: COLORS.fire, symbol: '\u706B' },
      { key: 'card_earth', color: COLORS.earth, symbol: '\u571F' },
    ];

    for (const { key, color, symbol } of elements) {
      const g = this.add.graphics();
      // Base - aged parchment
      g.fillStyle(COLORS.parchment, 1);
      g.fillRoundedRect(0, 0, cardW, cardH, 6);

      // Top gradient wash - element color
      g.fillStyle(color, 0.12);
      g.fillRoundedRect(3, 3, cardW - 6, cardH * 0.5, { tl: 5, tr: 5, bl: 0, br: 0 });

      // Subtle inner glow at center
      g.fillStyle(color, 0.06);
      g.fillCircle(cardW / 2, cardH * 0.3, 30);

      // Ornate border layers
      g.lineStyle(2, color, 0.6);
      g.strokeRoundedRect(1, 1, cardW - 2, cardH - 2, 6);
      g.lineStyle(0.5, COLORS.goldBright, 0.3);
      g.strokeRoundedRect(4, 4, cardW - 8, cardH - 8, 4);
      g.lineStyle(0.3, color, 0.2);
      g.strokeRoundedRect(7, 7, cardW - 14, cardH - 14, 3);

      // Corner ornaments - L brackets
      const cs = 10;
      g.lineStyle(1.5, COLORS.goldBright, 0.5);
      // Top-left
      g.lineBetween(4, 4 + cs, 4, 4); g.lineBetween(4, 4, 4 + cs, 4);
      // Top-right
      g.lineBetween(cardW - 4 - cs, 4, cardW - 4, 4); g.lineBetween(cardW - 4, 4, cardW - 4, 4 + cs);
      // Bottom-left
      g.lineBetween(4, cardH - 4 - cs, 4, cardH - 4); g.lineBetween(4, cardH - 4, 4 + cs, cardH - 4);
      // Bottom-right
      g.lineBetween(cardW - 4 - cs, cardH - 4, cardW - 4, cardH - 4); g.lineBetween(cardW - 4, cardH - 4 - cs, cardW - 4, cardH - 4);

      // Divider line
      g.lineStyle(1, color, 0.3);
      g.lineBetween(12, cardH * 0.54, cardW - 12, cardH * 0.54);
      // Small diamond at center of divider
      g.fillStyle(COLORS.goldBright, 0.4);
      const dcy = cardH * 0.54;
      g.fillTriangle(cardW / 2, dcy - 3, cardW / 2 - 3, dcy, cardW / 2, dcy + 3);
      g.fillTriangle(cardW / 2, dcy - 3, cardW / 2 + 3, dcy, cardW / 2, dcy + 3);

      // Element symbol (drawn as graphics arcs behind text area)
      g.fillStyle(color, 0.08);
      g.fillCircle(cardW / 2, cardH * 0.28, 22);
      g.lineStyle(0.8, color, 0.15);
      g.strokeCircle(cardW / 2, cardH * 0.28, 22);

      // We'll use text for the symbol
      const symText = this.add.text(cardW / 2, cardH * 0.28, symbol, {
        fontSize: '30px',
        color: `#${color.toString(16).padStart(6, '0')}`,
        fontFamily: FONT_CN,
        fontStyle: 'bold',
      }).setOrigin(0.5).setAlpha(0.65);
      const rt = this.add.renderTexture(cardW / 2, cardH * 0.28, cardW, cardH).setOrigin(0.5);
      rt.draw(symText, cardW / 2, cardH * 0.28);
      rt.saveTexture(`${key}_symbol`);
      rt.destroy();
      symText.destroy();

      g.generateTexture(key, cardW, cardH);
      g.destroy();
    }
  }

  private generateBattleBackground(): void {
    const g = this.add.graphics();
    const W = GAME_WIDTH;
    const H = GAME_HEIGHT;

    // Gradient sky
    const steps = 40;
    for (let i = 0; i < steps; i++) {
      const t = i / steps;
      const r = Math.floor(6 + t * 12);
      const gc = Math.floor(8 + t * 16);
      const b = Math.floor(16 + t * 20);
      g.fillStyle(Phaser.Display.Color.GetColor(r, gc, b), 1);
      g.fillRect(0, i * (H / steps), W, H / steps + 1);
    }

    // Stars
    for (let i = 0; i < 30; i++) {
      g.fillStyle(0xf0e6d0, Phaser.Math.FloatBetween(0.02, 0.08));
      g.fillCircle(Phaser.Math.Between(0, W), Phaser.Math.Between(0, H * 0.4), Phaser.Math.Between(1, 2));
    }

    const drawMountainRange = (baseY: number, maxH: number, color: number, alpha: number): void => {
      g.fillStyle(color, alpha);
      g.beginPath();
      g.moveTo(0, H);
      let mx = 0;
      while (mx < W) {
        const peakH = Phaser.Math.Between(maxH * 0.4, maxH);
        const peakW = Phaser.Math.Between(80, 200);
        g.lineTo(mx + peakW * 0.5, baseY - peakH);
        g.lineTo(mx + peakW, baseY);
        mx += peakW;
      }
      g.lineTo(W, H);
      g.closePath();
      g.fillPath();
    };

    drawMountainRange(H * 0.5, 180, 0x080a12, 0.95);
    drawMountainRange(H * 0.6, 140, 0x0d1018, 0.9);
    drawMountainRange(H * 0.7, 100, 0x12161f, 0.8);
    drawMountainRange(H * 0.8, 60, 0x161a24, 0.6);

    // Moon
    g.fillStyle(0xf0e6d0, 0.03);
    g.fillCircle(W * 0.82, H * 0.13, 100);
    g.fillStyle(0xf0e6d0, 0.06);
    g.fillCircle(W * 0.82, H * 0.13, 55);
    g.fillStyle(0xf0e6d0, 0.1);
    g.fillCircle(W * 0.82, H * 0.13, 30);

    // Mist layers
    for (let i = 0; i < 4; i++) {
      g.fillStyle(0x1a2030, 0.08 + i * 0.02);
      g.fillEllipse(W * Phaser.Math.FloatBetween(0.2, 0.8), H * (0.5 + i * 0.08), Phaser.Math.Between(300, 500), Phaser.Math.Between(20, 40));
    }

    g.generateTexture('battle_bg', W, H);
    g.destroy();
  }

  private generateMenuBackground(): void {
    const g = this.add.graphics();
    const W = GAME_WIDTH;
    const H = GAME_HEIGHT;

    // Rich gradient
    const steps = 48;
    for (let i = 0; i < steps; i++) {
      const t = i / steps;
      const v = Math.floor(6 + 14 * Math.sin(t * Math.PI));
      g.fillStyle(Phaser.Display.Color.GetColor(v, v + 2, v + 6), 1);
      g.fillRect(0, i * (H / steps), W, H / steps + 1);
    }

    // Distant mountains - 3 layers
    g.fillStyle(0x0c0e16, 0.5);
    g.beginPath();
    g.moveTo(0, H);
    g.lineTo(0, H * 0.65);
    g.lineTo(W * 0.1, H * 0.48);
    g.lineTo(W * 0.2, H * 0.58);
    g.lineTo(W * 0.35, H * 0.38);
    g.lineTo(W * 0.45, H * 0.52);
    g.lineTo(W * 0.55, H * 0.35);
    g.lineTo(W * 0.65, H * 0.48);
    g.lineTo(W * 0.75, H * 0.32);
    g.lineTo(W * 0.85, H * 0.45);
    g.lineTo(W * 0.95, H * 0.55);
    g.lineTo(W, H * 0.5);
    g.lineTo(W, H);
    g.closePath();
    g.fillPath();

    g.fillStyle(0x0a0c14, 0.7);
    g.beginPath();
    g.moveTo(0, H);
    g.lineTo(0, H * 0.72);
    g.lineTo(W * 0.15, H * 0.58);
    g.lineTo(W * 0.3, H * 0.68);
    g.lineTo(W * 0.5, H * 0.52);
    g.lineTo(W * 0.7, H * 0.62);
    g.lineTo(W * 0.85, H * 0.56);
    g.lineTo(W, H * 0.65);
    g.lineTo(W, H);
    g.closePath();
    g.fillPath();

    // Moon
    g.fillStyle(0xf0e6d0, 0.03);
    g.fillCircle(W * 0.78, H * 0.18, 100);
    g.fillStyle(0xf0e6d0, 0.06);
    g.fillCircle(W * 0.78, H * 0.18, 50);
    g.fillStyle(0xf0e6d0, 0.1);
    g.fillCircle(W * 0.78, H * 0.18, 25);

    // Cloud wisps
    for (let i = 0; i < 6; i++) {
      g.fillStyle(0x1a1d28, 0.12 + i * 0.02);
      g.fillEllipse(
        Phaser.Math.Between(100, W - 100), H * (0.6 + i * 0.06),
        Phaser.Math.Between(200, 450), Phaser.Math.Between(20, 40),
      );
    }

    // Stars
    for (let i = 0; i < 20; i++) {
      g.fillStyle(0xf0e6d0, Phaser.Math.FloatBetween(0.02, 0.06));
      g.fillCircle(Phaser.Math.Between(50, W - 50), Phaser.Math.Between(20, H * 0.35), Phaser.Math.Between(1, 2));
    }

    g.generateTexture('menu_bg', W, H);
    g.destroy();
  }

  private generateDungeonTextures(): void {
    // Generate wall texture pattern
    const wallG = this.add.graphics();
    wallG.fillStyle(COLORS.tileDark, 1);
    wallG.fillRect(0, 0, 48, 48);
    // Brick pattern
    wallG.lineStyle(0.5, 0x060810, 0.6);
    wallG.strokeRect(1, 1, 46, 46);
    wallG.lineBetween(24, 1, 24, 24);
    wallG.lineBetween(1, 24, 47, 24);
    wallG.lineBetween(12, 24, 12, 47);
    wallG.lineBetween(36, 24, 36, 47);
    // Subtle highlight
    wallG.fillStyle(0x1a1e2a, 0.15);
    wallG.fillRect(2, 2, 21, 21);
    wallG.fillRect(25, 25, 21, 21);
    wallG.generateTexture('wall_tile', 48, 48);
    wallG.destroy();

    // Floor texture
    const floorG = this.add.graphics();
    floorG.fillStyle(COLORS.tileLight, 1);
    floorG.fillRect(0, 0, 48, 48);
    floorG.lineStyle(0.5, 0x0e1018, 0.5);
    floorG.strokeRect(0, 0, 48, 48);
    floorG.lineStyle(0.3, 0x0e1018, 0.25);
    floorG.lineBetween(24, 0, 24, 48);
    floorG.lineBetween(0, 24, 48, 24);
    // Subtle cross decoration
    floorG.fillStyle(0x1c2030, 0.2);
    floorG.fillCircle(24, 24, 3);
    floorG.generateTexture('floor_tile', 48, 48);
    floorG.destroy();
  }
}
