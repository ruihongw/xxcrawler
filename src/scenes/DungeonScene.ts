import Phaser from 'phaser';
import type { DungeonMap, DungeonPlayerState, Tile } from '../types/Dungeon';
import type { CardData } from '../types/Card';
import { SCENE_KEYS, GAME_WIDTH, GAME_HEIGHT, COLORS, FONT_CN, FONT_UI } from '../config/GameConfig';
import { DUNGEON_LEVELS, TILE_DISPLAY, TILE_SIZE, FOG_RADIUS, WALL_COLORS, FLOOR_COLORS, SHOP_PRICES, XP_FORMULA, EVENT_DISPLAY } from '../data/DungeonData';
import { CARDS } from '../data/Cards';
import { DungeonGenerator } from '../systems/DungeonGenerator';
import { Logger } from '../utils/Logger';
import { loadMetaSave, saveMetaSave } from '../systems/MetaProgression';
import { AudioManager } from '../systems/AudioManager';

/** 模块级持久化: 战斗场景切换时保存地牢状态 */
interface SavedDungeonState {
  dungeon: DungeonMap;
  playerX: number;
  playerY: number;
  dungeonFloor: number;
}
let savedState: SavedDungeonState | null = null;

export class DungeonScene extends Phaser.Scene {
  private dungeon!: DungeonMap;
  private player!: DungeonPlayerState;
  private playerSprite!: Phaser.GameObjects.Container;
  private tileGraphics!: Phaser.GameObjects.Graphics;
  private fogGraphics!: Phaser.GameObjects.Graphics;
  private glowGraphics!: Phaser.GameObjects.Graphics;
  private entityGroup!: Phaser.GameObjects.Container;
  private envParticles!: Phaser.GameObjects.Container;
  private miniMapGraphics!: Phaser.GameObjects.Graphics;
  private infoText!: Phaser.GameObjects.Text;
  private hpBarGraphics!: Phaser.GameObjects.Graphics;
  private playerGlow!: Phaser.GameObjects.Graphics;
  private touchStartX = 0;
  private touchStartY = 0;
  private isSwiping = false;
  private isMoving = false;
  private isBossBattle = false;
  private dungeonFloor = 0;
  private hudContainer!: Phaser.GameObjects.Container;

  constructor(key: string) { super({ key }); }

  init(data?: { returnFromBattle?: boolean; playerHp?: number; playerMaxHp?: number; gold?: number; xp?: number; xpToNext?: number; playerLevel?: number; playerDeck?: CardData[]; isBossBattle?: boolean; nextFloor?: boolean }): void {
    this.isBossBattle = data?.isBossBattle ?? false;

    // Advance to next floor if requested
    if (data?.nextFloor) {
      this.dungeonFloor = Math.min(this.dungeonFloor + 1, DUNGEON_LEVELS.length - 1);
    }

    const config = DUNGEON_LEVELS[Math.min(this.dungeonFloor, DUNGEON_LEVELS.length - 1)]!;

    // Boss cleared: return to main menu
    if (data?.returnFromBattle && this.isBossBattle) {
      this.isBossBattle = false;
      // Restore dungeon state so victory screen doesn't corrupt state
      if (savedState) {
        this.dungeon = savedState.dungeon;
        this.dungeonFloor = savedState.dungeonFloor;
        this.player = {
          x: savedState.playerX, y: savedState.playerY,
          hp: data?.playerHp ?? 80, maxHp: data?.playerMaxHp ?? 80,
          deck: data?.playerDeck ?? [],
          level: config.level,
          gold: data?.gold ?? 0, xp: data?.xp ?? 0,
          xpToNext: data?.xpToNext ?? (XP_FORMULA.base + XP_FORMULA.scaling),
          playerLevel: data?.playerLevel ?? 1,
        };
        savedState = null;
      } else {
        this.dungeon = DungeonGenerator.generate(config);
        this.player = {
          x: this.dungeon.playerStart.x, y: this.dungeon.playerStart.y,
          hp: data?.playerHp ?? 80, maxHp: data?.playerMaxHp ?? 80,
          deck: data?.playerDeck ?? [],
          level: config.level,
          gold: data?.gold ?? 0, xp: data?.xp ?? 0,
          xpToNext: data?.xpToNext ?? (XP_FORMULA.base + XP_FORMULA.scaling),
          playerLevel: data?.playerLevel ?? 1,
        };
      }
      return; // Will handle in create()
    }

    // Returning from battle: restore saved dungeon state
    if (data?.returnFromBattle && savedState) {
      this.dungeon = savedState.dungeon;
      this.dungeonFloor = savedState.dungeonFloor;
      this.player = {
        x: savedState.playerX, y: savedState.playerY,
        hp: data?.playerHp ?? 80, maxHp: data?.playerMaxHp ?? 80,
        deck: data?.playerDeck ?? [],
        level: config.level,
        gold: data?.gold ?? 0, xp: data?.xp ?? 0,
        xpToNext: data?.xpToNext ?? (XP_FORMULA.base + XP_FORMULA.scaling),
        playerLevel: data?.playerLevel ?? 1,
      };
      savedState = null;
    } else {
      // Fresh dungeon generation
      this.dungeon = DungeonGenerator.generate(config);
      this.player = {
        x: this.dungeon.playerStart.x, y: this.dungeon.playerStart.y,
        hp: data?.playerHp ?? 80, maxHp: data?.playerMaxHp ?? 80,
        deck: data?.playerDeck ?? [],
        level: config.level,
        gold: data?.gold ?? 0, xp: data?.xp ?? 0,
        xpToNext: data?.xpToNext ?? (XP_FORMULA.base + XP_FORMULA.scaling),
        playerLevel: data?.playerLevel ?? 1,
      };
    }
    this.revealFog();
  }

  create(): void {
    // Boss cleared: show victory screen and return to main menu
    if (this.isBossBattle) {
      this.isBossBattle = false;
      const bonusDaoYun = 30;
      const metaSave = loadMetaSave();
      metaSave.daoYun += bonusDaoYun;
      saveMetaSave(metaSave);

      const overlay = this.add.graphics();
      overlay.fillStyle(0x000000, 0.95);
      overlay.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

      this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 60, '\u5883\u754C\u901A\u5173!', {
        fontSize: '48px', color: '#c9a84c', fontFamily: FONT_CN, fontStyle: '900',
      }).setOrigin(0.5);
      this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2, '\u9B54\u5C0A\u5DF2\u8D25\uFF0C\u4ED9\u9014\u66F4\u8FDB\u4E00\u6B65', {
        fontSize: '16px', color: '#8899aa', fontFamily: FONT_CN,
      }).setOrigin(0.5);
      this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 35, `\u2606 \u9053\u97F5 +${bonusDaoYun}`, {
        fontSize: '18px', color: '#a8b8d0', fontFamily: FONT_UI, fontStyle: 'bold',
      }).setOrigin(0.5);

      this.time.delayedCall(2500, () => {
        this.scene.start(SCENE_KEYS.MAIN_MENU);
      });
      this.cameras.main.fadeIn(600, 10, 12, 18);
      return;
    }

    this.tileGraphics = this.add.graphics();
    this.glowGraphics = this.add.graphics();
    this.fogGraphics = this.add.graphics();
    this.entityGroup = this.add.container(0, 0);
    this.envParticles = this.add.container(0, 0);
    this.add.container(0, 0, [this.tileGraphics, this.glowGraphics, this.fogGraphics, this.entityGroup, this.envParticles]);

    this.renderMap();
    this.renderGlows();
    this.renderFog();
    this.renderEntities();
    this.createPlayerSprite();
    this.spawnEnvironmentParticles();

    this.cameras.main.startFollow(this.playerSprite, true, 0.1, 0.1);
    this.cameras.main.setBounds(-TILE_SIZE * 2, -TILE_SIZE * 2, this.dungeon.width * TILE_SIZE + TILE_SIZE * 4, this.dungeon.height * TILE_SIZE + TILE_SIZE * 4);

    this.createHUD();
    this.createMiniMap();
    this.setupKeyboardInput();
    this.setupPointerInput();
    this.tweens.add({
      targets: this.playerGlow, scaleX: 1.4, scaleY: 1.4, alpha: 0.4,
      duration: 1800, yoyo: true, repeat: -1, ease: 'Sine.inOut',
    });

    Logger.info('Dungeon generated', `Rooms:${this.dungeon.rooms.length}`, `Start:${this.player.x},${this.player.y}`);
    AudioManager.playBGM('dungeon');
  }

  update(_time: number, _delta: number): void {
    // Update minimap on each frame (cheap, it's small)
    if (this.miniMapGraphics) this.updateMiniMap();
  }

  private renderMap(): void {
    this.tileGraphics.clear();
    for (let y = 0; y < this.dungeon.height; y++) {
      for (let x = 0; x < this.dungeon.width; x++) {
        const tile = this.dungeon.tiles[y][x];
        if (!tile.explored) continue;
        const px = x * TILE_SIZE, py = y * TILE_SIZE;
        if (tile.type === 'wall') {
          const ci = (x + y) % WALL_COLORS.length;
          this.tileGraphics.fillStyle(WALL_COLORS[ci]!, 1);
          this.tileGraphics.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          // Brick pattern
          this.tileGraphics.lineStyle(0.5, 0x060810, 0.5);
          this.tileGraphics.strokeRect(px + 1, py + 1, TILE_SIZE - 2, TILE_SIZE - 2);
          this.tileGraphics.lineStyle(0.3, 0x060810, 0.35);
          this.tileGraphics.lineBetween(px + TILE_SIZE / 2, py + 2, px + TILE_SIZE / 2, py + TILE_SIZE - 2);
          this.tileGraphics.lineBetween(px + 2, py + TILE_SIZE / 2, px + TILE_SIZE - 2, py + TILE_SIZE / 2);
          // Subtle highlight on alternating bricks
          if ((x + y) % 2 === 0) {
            this.tileGraphics.fillStyle(0x1c2030, 0.08);
            this.tileGraphics.fillRect(px + 2, py + 2, TILE_SIZE / 2 - 3, TILE_SIZE / 2 - 3);
          }
        } else {
          const fi = (x * 3 + y * 7) % FLOOR_COLORS.length;
          this.tileGraphics.fillStyle(FLOOR_COLORS[fi]!, 1);
          this.tileGraphics.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          // Tile grid
          this.tileGraphics.lineStyle(0.8, 0x0e1018, 0.5);
          this.tileGraphics.strokeRect(px, py, TILE_SIZE, TILE_SIZE);
          // Cross pattern
          this.tileGraphics.lineStyle(0.3, 0x0e1018, 0.2);
          this.tileGraphics.lineBetween(px + TILE_SIZE / 2, py, px + TILE_SIZE / 2, py + TILE_SIZE);
          this.tileGraphics.lineBetween(px, py + TILE_SIZE / 2, px + TILE_SIZE, py + TILE_SIZE / 2);
          // Subtle center dot
          this.tileGraphics.fillStyle(0x1c2030, 0.12);
          this.tileGraphics.fillCircle(px + TILE_SIZE / 2, py + TILE_SIZE / 2, 2);

          // Special tiles
          if (tile.type === 'event' && tile.eventId) {
            const evDisplay = EVENT_DISPLAY[tile.eventId];
            if (evDisplay) {
              this.tileGraphics.fillStyle(evDisplay.color, 0.6);
              this.tileGraphics.fillRoundedRect(px + 3, py + 3, TILE_SIZE - 6, TILE_SIZE - 6, 4);
              this.tileGraphics.lineStyle(0.5, evDisplay.color, 0.3);
              this.tileGraphics.strokeRoundedRect(px + 3, py + 3, TILE_SIZE - 6, TILE_SIZE - 6, 4);
            }
          } else if (tile.type !== 'floor' && tile.type !== 'start') {
            const display = TILE_DISPLAY[tile.type];
            if (display) {
              this.tileGraphics.fillStyle(display.color, 0.6);
              this.tileGraphics.fillRoundedRect(px + 3, py + 3, TILE_SIZE - 6, TILE_SIZE - 6, 4);
              this.tileGraphics.lineStyle(0.5, display.color, 0.3);
              this.tileGraphics.strokeRoundedRect(px + 3, py + 3, TILE_SIZE - 6, TILE_SIZE - 6, 4);
            }
          }
        }
      }
    }
  }

  private renderGlows(): void {
    this.glowGraphics.clear();
    for (let y = 0; y < this.dungeon.height; y++) {
      for (let x = 0; x < this.dungeon.width; x++) {
        const tile = this.dungeon.tiles[y][x];
        if (!tile.explored) continue;
        const display = tile.type === 'event' && tile.eventId
          ? EVENT_DISPLAY[tile.eventId]
          : TILE_DISPLAY[tile.type];
        if (display?.glowColor) {
          const px = x * TILE_SIZE + TILE_SIZE / 2, py = y * TILE_SIZE + TILE_SIZE / 2;
          // Three-layer glow
          this.glowGraphics.fillStyle(display.glowColor, 0.04);
          this.glowGraphics.fillCircle(px, py, TILE_SIZE * 1.2);
          this.glowGraphics.fillStyle(display.glowColor, 0.1);
          this.glowGraphics.fillCircle(px, py, TILE_SIZE * 0.6);
          this.glowGraphics.fillStyle(display.glowColor, 0.18);
          this.glowGraphics.fillCircle(px, py, TILE_SIZE * 0.25);
        }
      }
    }
  }

  private renderEntities(): void {
    this.entityGroup.removeAll(true);
    for (let y = 0; y < this.dungeon.height; y++) {
      for (let x = 0; x < this.dungeon.width; x++) {
        const tile = this.dungeon.tiles[y][x];
        if (!tile.explored || tile.type === 'wall' || tile.type === 'floor' || tile.type === 'start') continue;
        const display = tile.type === 'event' && tile.eventId
          ? EVENT_DISPLAY[tile.eventId]
          : TILE_DISPLAY[tile.type];
        if (display?.emoji) {
          const emojiText = this.add.text(
            x * TILE_SIZE + TILE_SIZE / 2,
            y * TILE_SIZE + TILE_SIZE / 2,
            display.emoji, { fontSize: '22px' },
          ).setOrigin(0.5);
          this.entityGroup.add(emojiText);
        }
      }
    }
  }

  private renderFog(): void {
    this.fogGraphics.clear();
    for (let y = 0; y < this.dungeon.height; y++) {
      for (let x = 0; x < this.dungeon.width; x++) {
        if (this.dungeon.tiles[y][x].explored) continue;
        const px = x * TILE_SIZE, py = y * TILE_SIZE;
        const nearExplored = this.isNearExplored(x, y);
        const dist = this.distToNearestExplored(x, y);

        if (nearExplored && dist <= 2) {
          // Gradient fog near explored areas
          const alpha = 0.5 + dist * 0.12;
          this.fogGraphics.fillStyle(COLORS.fogEdge, alpha);
          this.fogGraphics.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          // Subtle edge glow
          this.fogGraphics.fillStyle(COLORS.shadowBlue, 0.05);
          this.fogGraphics.fillRect(px, py, TILE_SIZE, 2);
        } else {
          this.fogGraphics.fillStyle(COLORS.deepInk, 0.97);
          this.fogGraphics.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        }
      }
    }
  }

  private isNearExplored(x: number, y: number): boolean {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && nx < this.dungeon.width && ny >= 0 && ny < this.dungeon.height && this.dungeon.tiles[ny][nx].explored) return true;
      }
    }
    return false;
  }

  private distToNearestExplored(x: number, y: number): number {
    let minDist = 999;
    for (let dy = -3; dy <= 3; dy++) {
      for (let dx = -3; dx <= 3; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && nx < this.dungeon.width && ny >= 0 && ny < this.dungeon.height && this.dungeon.tiles[ny][nx].explored) {
          minDist = Math.min(minDist, Math.abs(dx) + Math.abs(dy));
        }
      }
    }
    return minDist;
  }

  private createPlayerSprite(): void {
    const px = this.player.x * TILE_SIZE + TILE_SIZE / 2;
    const py = this.player.y * TILE_SIZE + TILE_SIZE / 2;
    this.playerSprite = this.add.container(px, py);

    // Outer glow ring
    this.playerGlow = this.add.graphics();
    this.playerGlow.fillStyle(COLORS.goldBright, 0.06);
    this.playerGlow.fillCircle(0, 4, 28);
    this.playerGlow.fillStyle(COLORS.goldBright, 0.1);
    this.playerGlow.fillCircle(0, 4, 18);
    this.playerGlow.lineStyle(1, COLORS.goldBright, 0.15);
    this.playerGlow.strokeCircle(0, 4, 24);
    this.playerSprite.add(this.playerGlow);

    // Player character
    this.playerSprite.add(this.add.text(0, -2, '\uD83E\uDDD9', { fontSize: '28px' }).setOrigin(0.5));

    // Spirit dot above head
    const topDot = this.add.graphics();
    topDot.fillStyle(COLORS.goldBright, 0.7);
    topDot.fillCircle(0, -20, 3);
    topDot.fillStyle(COLORS.goldBright, 0.15);
    topDot.fillCircle(0, -20, 7);
    this.playerSprite.add(topDot);
    this.tweens.add({
      targets: topDot, y: -24, alpha: 0.5,
      duration: 1200, yoyo: true, repeat: -1, ease: 'Sine.inOut',
    });
  }

  private spawnEnvironmentParticles(): void {
    // Spawn ambient floating particles in explored areas
    for (let i = 0; i < 15; i++) this.spawnEnvParticle();
  }

  private spawnEnvParticle(): void {
    // Find a random explored floor tile
    const exploredFloors: Array<{ x: number; y: number }> = [];
    for (let y = 0; y < this.dungeon.height; y++) {
      for (let x = 0; x < this.dungeon.width; x++) {
        if (this.dungeon.tiles[y][x].explored && this.dungeon.tiles[y][x].type !== 'wall') {
          exploredFloors.push({ x, y });
        }
      }
    }
    if (exploredFloors.length === 0) return;
    const spot = exploredFloors[Math.floor(Math.random() * exploredFloors.length)]!;
    const p = this.add.graphics();
    const color = [COLORS.goldBright, COLORS.spiritBlue, COLORS.jade][Phaser.Math.Between(0, 2)]!;
    p.fillStyle(color, Phaser.Math.FloatBetween(0.08, 0.2));
    p.fillCircle(0, 0, Phaser.Math.Between(1, 3));
    p.setPosition(spot.x * TILE_SIZE + TILE_SIZE / 2, spot.y * TILE_SIZE + TILE_SIZE / 2);
    this.envParticles.add(p);
    this.tweens.add({
      targets: p, y: p.y - Phaser.Math.Between(20, 50), alpha: 0,
      duration: Phaser.Math.Between(3000, 6000), ease: 'Power1',
      onComplete: () => { p.destroy(); this.spawnEnvParticle(); },
    });
  }

  private createMiniMap(): void {
    this.miniMapGraphics = this.add.graphics().setScrollFactor(0);
    this.updateMiniMap();
  }

  private updateMiniMap(): void {
    this.miniMapGraphics.clear();
    const mmX = GAME_WIDTH - 145;
    const mmY = 14;
    const mmW = 130;
    const mmH = 95;

    // Background
    this.miniMapGraphics.fillStyle(COLORS.panelBg, 0.92);
    this.miniMapGraphics.fillRoundedRect(mmX - 4, mmY - 4, mmW + 8, mmH + 8, 6);
    this.miniMapGraphics.lineStyle(1, COLORS.panelBorder, 0.5);
    this.miniMapGraphics.strokeRoundedRect(mmX - 4, mmY - 4, mmW + 8, mmH + 8, 6);
    this.miniMapGraphics.lineStyle(0.4, COLORS.goldDark, 0.2);
    this.miniMapGraphics.strokeRoundedRect(mmX - 1, mmY - 1, mmW + 2, mmH + 2, 4);

    // Title
    // (drawn as part of HUD text, minimap is just the map portion)
    const cellW = mmW / this.dungeon.width;
    const cellH = mmH / this.dungeon.height;

    for (let y = 0; y < this.dungeon.height; y++) {
      for (let x = 0; x < this.dungeon.width; x++) {
        const tile = this.dungeon.tiles[y][x];
        if (!tile.explored) continue;
        const tx = mmX + x * cellW;
        const ty = mmY + y * cellH;
        if (tile.type === 'wall') {
          this.miniMapGraphics.fillStyle(0x1a1e2a, 0.8);
        } else if (tile.type === 'enemy' || tile.type === 'boss') {
          this.miniMapGraphics.fillStyle(COLORS.cinnabar, 0.6);
        } else if (tile.type === 'treasure') {
          this.miniMapGraphics.fillStyle(COLORS.gold, 0.6);
        } else if (tile.type === 'rest') {
          this.miniMapGraphics.fillStyle(COLORS.jade, 0.5);
        } else if (tile.type === 'shop') {
          this.miniMapGraphics.fillStyle(COLORS.goldBright, 0.5);
        } else if (tile.type === 'exit') {
          this.miniMapGraphics.fillStyle(COLORS.spiritBlue, 0.5);
        } else if (tile.type === 'event') {
          const evColors: Record<string, number> = { trap: 0xd04040, shrine: 0x60c880, gamble: 0xd0a040, mystery: 0x9070c0 };
          this.miniMapGraphics.fillStyle(evColors[tile.eventId ?? ''] ?? 0x9070c0, 0.5);
        } else {
          this.miniMapGraphics.fillStyle(0x2a2e3a, 0.5);
        }
        this.miniMapGraphics.fillRect(tx, ty, cellW + 0.5, cellH + 0.5);
      }
    }

    // Player dot
    const ppx = mmX + this.player.x * cellW + cellW / 2;
    const ppy = mmY + this.player.y * cellH + cellH / 2;
    this.miniMapGraphics.fillStyle(COLORS.goldBright, 0.9);
    this.miniMapGraphics.fillCircle(ppx, ppy, 3);
    this.miniMapGraphics.fillStyle(COLORS.goldBright, 0.2);
    this.miniMapGraphics.fillCircle(ppx, ppy, 5);
  }

  private createHUD(): void {
    this.hudContainer = this.add.container(0, 0).setScrollFactor(0);
    const bg = this.add.graphics();
    // Panel background
    bg.fillStyle(COLORS.panelBg, 0.92);
    bg.fillRoundedRect(12, 12, 280, 120, 8);
    bg.lineStyle(1.2, COLORS.panelBorder, 0.5);
    bg.strokeRoundedRect(12, 12, 280, 120, 8);
    bg.lineStyle(0.4, COLORS.goldDark, 0.2);
    bg.strokeRoundedRect(15, 15, 274, 114, 6);
    // Title bar
    bg.fillStyle(COLORS.panelBorder, 0.3);
    bg.fillRoundedRect(12, 12, 280, 24, { tl: 8, tr: 8, bl: 0, br: 0 });
    this.hudContainer.add(bg);

    this.hudContainer.add(this.add.text(22, 16, '\u79D8\u5883\u63A2\u7D22', {
      fontSize: '13px', color: '#c9a84c', fontFamily: FONT_CN, fontStyle: 'bold',
    }));

    // HP text
    this.infoText = this.add.text(22, 42, '', {
      fontSize: '11px', color: '#f0e6d0', fontFamily: FONT_UI, lineSpacing: 3,
    });
    this.hudContainer.add(this.infoText);

    // HP bar
    this.hpBarGraphics = this.add.graphics().setScrollFactor(0);
    this.hudContainer.add(this.hpBarGraphics);

    this.updateHUD();

    // Quit run button
    const quitBtn = this.add.text(280, 16, '\u79BB\u5F00', {
      fontSize: '11px', color: '#7a8090', fontFamily: FONT_CN,
    }).setOrigin(1, 0).setInteractive({ useHandCursor: true }).setScrollFactor(0);
    quitBtn.on('pointerover', () => quitBtn.setColor('#c4463a'));
    quitBtn.on('pointerout', () => quitBtn.setColor('#7a8090'));
    quitBtn.on('pointerdown', () => this.confirmQuitRun());
    this.hudContainer.add(quitBtn);
  }

  private updateHUD(): void {
    this.infoText.setText([
      `♥ \u6C14\u8840  ${this.player.hp} / ${this.player.maxHp}`,
      `◇ \u79D8\u5883\u7B2C ${this.player.level} \u5C42  |  Lv.${this.player.playerLevel}`,
      `\uD83D\uDCB0 ${this.player.gold} \u7075\u77F3  |  \u2728 ${this.player.xp}/${this.player.xpToNext} \u7ECF\u9A8C`,
      `WASD / \u65B9\u5411\u952E / \u6ED1\u52A8 \u79FB\u52A8`,
    ]);

    // HP bar
    this.hpBarGraphics.clear();
    const barX = 22, barY = 115, barW = 250, barH = 8;
    this.hpBarGraphics.lineStyle(0.5, COLORS.panelBorder, 0.5);
    this.hpBarGraphics.strokeRoundedRect(barX - 1, barY - 1, barW + 2, barH + 2, 3);
    this.hpBarGraphics.fillStyle(COLORS.deepInk, 0.8);
    this.hpBarGraphics.fillRoundedRect(barX, barY, barW, barH, 2);
    const ratio = Math.max(0, this.player.hp / this.player.maxHp);
    const color = ratio > 0.5 ? COLORS.hpGreen : ratio > 0.25 ? COLORS.hpYellow : COLORS.hpRed;
    if (ratio > 0) {
      this.hpBarGraphics.fillStyle(color, 0.75);
      this.hpBarGraphics.fillRoundedRect(barX + 1, barY + 1, (barW - 2) * ratio, barH - 2, 2);
      this.hpBarGraphics.fillStyle(0xffffff, 0.08);
      this.hpBarGraphics.fillRect(barX + 1, barY + 1, (barW - 2) * ratio, (barH - 2) * 0.4);
    }
  }

  private setupKeyboardInput(): void {
    this.input.keyboard!.on('keydown', (event: KeyboardEvent) => {
      if (this.isMoving) return;
      let dx = 0, dy = 0;
      switch (event.code) {
        case 'ArrowUp': case 'KeyW': dy = -1; break;
        case 'ArrowDown': case 'KeyS': dy = 1; break;
        case 'ArrowLeft': case 'KeyA': dx = -1; break;
        case 'ArrowRight': case 'KeyD': dx = 1; break;
        default: return;
      }
      this.tryMove(dx, dy);
    });
  }

  private setupPointerInput(): void {
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (this.isMoving) return;
      this.touchStartX = p.worldX; this.touchStartY = p.worldY; this.isSwiping = true;
    });
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (!this.isSwiping || this.isMoving) return;
      this.isSwiping = false;
      const dx = p.worldX - this.touchStartX, dy = p.worldY - this.touchStartY;
      if (Math.abs(dx) > 30 || Math.abs(dy) > 30) {
        this.tryMove(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : -1) : 0, Math.abs(dy) >= Math.abs(dx) ? (dy > 0 ? 1 : -1) : 0);
        return;
      }
      const tx = Math.floor(p.worldX / TILE_SIZE), ty = Math.floor(p.worldY / TILE_SIZE);
      if (Math.abs(tx - this.player.x) + Math.abs(ty - this.player.y) === 1) this.tryMove(tx - this.player.x, ty - this.player.y);
    });
  }

  private tryMove(dx: number, dy: number): void {
    const nx = this.player.x + dx, ny = this.player.y + dy;
    if (nx < 0 || nx >= this.dungeon.width || ny < 0 || ny >= this.dungeon.height) return;
    const tile = this.dungeon.tiles[ny][nx];
    if (tile.type === 'wall') return;

    this.isMoving = true;
    this.player.x = nx; this.player.y = ny;

    this.tweens.add({
      targets: this.playerSprite, x: nx * TILE_SIZE + TILE_SIZE / 2, y: ny * TILE_SIZE + TILE_SIZE / 2,
      duration: 100, ease: 'Linear',
      onComplete: () => {
        this.isMoving = false;
        this.revealFog(); this.renderMap(); this.renderGlows(); this.renderFog(); this.renderEntities();
        this.handleTileEvent(tile); this.updateHUD();
      },
    });
  }

  private revealFog(): void {
    for (let dy = -FOG_RADIUS; dy <= FOG_RADIUS; dy++) {
      for (let dx = -FOG_RADIUS; dx <= FOG_RADIUS; dx++) {
        if (Math.abs(dx) + Math.abs(dy) > FOG_RADIUS) continue;
        const x = this.player.x + dx, y = this.player.y + dy;
        if (x >= 0 && x < this.dungeon.width && y >= 0 && y < this.dungeon.height) this.dungeon.tiles[y][x].explored = true;
      }
    }
  }

  private handleTileEvent(tile: Tile): void {
    switch (tile.type) {
      case 'enemy':
        tile.type = 'floor';
        this.time.delayedCall(300, () => {
          // Save dungeon state before battle
          savedState = { dungeon: this.dungeon, playerX: this.player.x, playerY: this.player.y, dungeonFloor: this.dungeonFloor };
          this.cameras.main.fadeOut(300, 10, 12, 18);
          this.cameras.main.once('camerafadeoutcomplete', () => {
            this.scene.start(SCENE_KEYS.BATTLE, { playerHp: this.player.hp, playerMaxHp: this.player.maxHp, enemyLevel: this.player.level, gold: this.player.gold, xp: this.player.xp, xpToNext: this.player.xpToNext, playerLevel: this.player.playerLevel, playerDeck: this.player.deck });
          });
        });
        break;
      case 'treasure':
        tile.type = 'floor';
        const treasureCard = CARDS[Math.floor(Math.random() * CARDS.length)]!;
        this.player.deck.push({ ...treasureCard });
        AudioManager.playPurchase();
        this.showEventPopup('\uD83D\uDCE6 \u4ED9\u5E9C\u9057\u5B9D', `\u83B7\u5F97 ${treasureCard.name}!`);
        break;
      case 'rest':
        tile.type = 'floor';
        const heal = Math.floor(this.player.maxHp * 0.3);
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + heal);
        AudioManager.playHeal();
        this.showEventPopup('\uD83C\uDFD5\uFE0F \u7075\u6CC9\u6062\u590D', `\u56DE\u590D\u4E86 ${heal} \u70B9\u6C14\u8840`);
        this.updateHUD();
        break;
      case 'boss':
        tile.type = 'floor';
        this.showEventPopup('\uD83D\uDC79 \u9B54\u5C0A\u964D\u4E16', '\u5996\u6C14\u51B2\u5929\uFF0C\u51B3\u4E00\u6B7B\u6218!');
        this.time.delayedCall(1200, () => {
          // Save dungeon state before boss battle
          savedState = { dungeon: this.dungeon, playerX: this.player.x, playerY: this.player.y, dungeonFloor: this.dungeonFloor };
          this.cameras.main.fadeOut(300, 10, 12, 18);
          this.cameras.main.once('camerafadeoutcomplete', () => {
            this.scene.start(SCENE_KEYS.BATTLE, { playerHp: this.player.hp, playerMaxHp: this.player.maxHp, enemyLevel: 5, gold: this.player.gold, xp: this.player.xp, xpToNext: this.player.xpToNext, playerLevel: this.player.playerLevel, isBoss: true, playerDeck: this.player.deck });
          });
        });
        break;
      case 'exit':
        if (this.dungeonFloor < DUNGEON_LEVELS.length - 1) {
          this.showEventPopup('\uD83D\uDEAA \u79D8\u5883\u6DF1\u5904', '\u524D\u5F80\u66F4\u6DF1\u7684\u4FEE\u884C\u4E4B\u8DEF...');
          this.time.delayedCall(1200, () => {
            this.cameras.main.fadeOut(400, 10, 12, 18);
            this.cameras.main.once('camerafadeoutcomplete', () => {
              this.scene.restart({ nextFloor: true, playerHp: this.player.hp, playerMaxHp: this.player.maxHp, gold: this.player.gold, xp: this.player.xp, xpToNext: this.player.xpToNext, playerLevel: this.player.playerLevel, playerDeck: this.player.deck });
            });
          });
        } else {
          this.showEventPopup('\uD83D\uDEAA \u79D8\u5883\u5C3D\u5934', '\u5DF2\u62B5\u8FBE\u79D8\u5883\u6700\u6DF1\u5904\uFF0C\u65E0\u8DEF\u53EF\u8D70\u3002');
        }
        break;
      case 'shop':
        tile.type = 'floor';
        this.showShop();
        break;
      case 'event': {
        const eventId = tile.eventId;
        tile.type = 'floor';
        tile.eventId = undefined;
        switch (eventId) {
          case 'trap': this.handleTrapEvent(); break;
          case 'shrine': this.handleShrineEvent(); break;
          case 'gamble': this.handleGambleEvent(); break;
          case 'mystery': this.handleMysteryEvent(); break;
        }
        break;
      }
    }
  }

  private showShop(): void {
    const overlay = this.add.graphics().setScrollFactor(0);
    overlay.fillStyle(0x000000, 0.75);
    overlay.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;

    // Main panel
    const panel = this.add.graphics().setScrollFactor(0);
    panel.fillStyle(COLORS.panelBg, 0.97);
    panel.fillRoundedRect(cx - 380, cy - 250, 760, 500, 12);
    panel.lineStyle(2, COLORS.panelBorder, 0.7);
    panel.strokeRoundedRect(cx - 380, cy - 250, 760, 500, 12);
    panel.lineStyle(0.5, COLORS.goldDark, 0.25);
    panel.strokeRoundedRect(cx - 376, cy - 246, 752, 492, 10);
    // Title bar
    panel.fillStyle(COLORS.panelBorder, 0.35);
    panel.fillRoundedRect(cx - 380, cy - 250, 760, 40, { tl: 12, tr: 12, bl: 0, br: 0 });

    // Corner ornaments
    const cs = 10;
    panel.lineStyle(1.5, COLORS.goldBright, 0.4);
    for (const [ox, oy, dx, dy] of [
      [-380, -250, 1, 1], [380, -250, -1, 1],
      [-380, 250, 1, -1], [380, 250, -1, -1],
    ] as [number, number, number, number][]) {
      panel.lineBetween(cx + ox, cy + oy + dy * cs, cx + ox, cy + oy);
      panel.lineBetween(cx + ox, cy + oy, cx + ox + dx * cs, cy + oy);
    }

    const shopTitle = this.add.text(cx, cy - 228, '\uD83C\uDFEA \u4ED9\u5546\u9601', {
      fontSize: '22px', color: '#e8c36a', fontFamily: FONT_CN, fontStyle: 'bold',
    }).setOrigin(0.5).setScrollFactor(0);

    const goldDisplay = this.add.text(cx + 250, cy - 228, `\uD83D\uDCB0 ${this.player.gold} \u7075\u77F3`, {
      fontSize: '14px', color: '#c9a84c', fontFamily: FONT_UI, fontStyle: 'bold',
    }).setOrigin(1, 0.5).setScrollFactor(0);

    // Shop items: 3 random cards for sale + upgrade option
    const elemSym: Record<string, string> = { gold: '\u91D1', wood: '\u6728', water: '\u6C34', fire: '\u706B', earth: '\u571F' };
    const elemColor: Record<string, number> = { gold: COLORS.gold, wood: COLORS.wood, water: COLORS.water, fire: COLORS.fire, earth: COLORS.earth };

    // Pick 3 random cards to sell
    const availableCards = [...CARDS].sort(() => Math.random() - 0.5).slice(0, 3);

    const itemY = cy - 130;
    const cardW = 180;
    const cardH = 220;
    const gap = 30;

    // Section label
    this.add.text(cx - 340, cy - 195, '\u2014 \u8D2D\u4E70\u5361\u724C \u2014', {
      fontSize: '13px', color: '#8899aa', fontFamily: FONT_CN,
    }).setScrollFactor(0);

    const closeShop = (): void => {
      this.tweens.add({ targets: [panel, shopTitle, goldDisplay], alpha: 0, duration: 200 });
      this.children.list.filter((c) => c.getData('shopItem')).forEach((c) => {
        this.tweens.add({ targets: c, alpha: 0, duration: 200, onComplete: () => c.destroy() });
      });
      this.time.delayedCall(220, () => { panel.destroy(); shopTitle.destroy(); goldDisplay.destroy(); overlay.destroy(); });
    };

    availableCards.forEach((card, i) => {
      const ix = cx - (availableCards.length - 1) * (cardW + gap) / 2 + i * (cardW + gap);
      const price = card.rarity === 'rare' ? SHOP_PRICES.rareCard : SHOP_PRICES.commonCard;
      const canAfford = this.player.gold >= price;

      const itemContainer = this.add.container(ix, itemY).setScrollFactor(0);
      itemContainer.setData('shopItem', true);

      // Card bg
      const cbg = this.add.graphics();
      cbg.fillStyle(COLORS.panelBg, 0.95);
      cbg.fillRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 8);
      cbg.lineStyle(1.5, elemColor[card.element] ?? COLORS.gold, canAfford ? 0.6 : 0.2);
      cbg.strokeRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 8);
      itemContainer.add(cbg);

      // Element symbol
      itemContainer.add(this.add.text(0, -cardH / 2 + 45, elemSym[card.element] ?? '?', {
        fontSize: '36px', color: `#${(elemColor[card.element] ?? 0xffffff).toString(16).padStart(6, '0')}`,
        fontFamily: FONT_CN, fontStyle: 'bold',
      }).setOrigin(0.5).setAlpha(canAfford ? 0.6 : 0.25));

      // Card name
      itemContainer.add(this.add.text(0, -cardH / 2 + 85, card.name, {
        fontSize: '14px', color: canAfford ? '#f0e6d0' : '#5a6070', fontFamily: FONT_CN, fontStyle: 'bold',
      }).setOrigin(0.5));

      // Description
      itemContainer.add(this.add.text(0, -cardH / 2 + 115, card.description, {
        fontSize: '10px', color: '#a0a8b8', fontFamily: FONT_CN, align: 'center',
        wordWrap: { width: cardW - 20 },
      }).setOrigin(0.5));

      // Stats
      let stats = '';
      if (card.damage > 0) stats += `\u65A9${card.damage} `;
      if (card.defense) stats += `\u76FE${card.defense} `;
      if (card.heal) stats += `\u6108${card.heal} `;
      stats += `\u8D39${card.cost}\u7075`;
      itemContainer.add(this.add.text(0, -cardH / 2 + 155, stats, {
        fontSize: '11px', color: '#c9a84c', fontFamily: FONT_UI,
      }).setOrigin(0.5));

      // Price button
      const btnColor = canAfford ? COLORS.jade : 0x3a3a3a;
      const btnBg = this.add.graphics();
      btnBg.fillStyle(btnColor, 0.7);
      btnBg.fillRoundedRect(-55, cardH / 2 - 42, 110, 30, 5);
      btnBg.lineStyle(0.5, COLORS.goldBright, canAfford ? 0.3 : 0.1);
      btnBg.strokeRoundedRect(-55, cardH / 2 - 42, 110, 30, 5);
      itemContainer.add(btnBg);
      itemContainer.add(this.add.text(0, cardH / 2 - 27, `\uD83D\uDCB0 ${price} \u7075\u77F3`, {
        fontSize: '12px', color: canAfford ? '#f0e6d0' : '#5a6070', fontFamily: FONT_UI, fontStyle: 'bold',
      }).setOrigin(0.5));

      if (canAfford) {
        const zone = this.add.zone(0, 0, cardW, cardH).setInteractive({ useHandCursor: true });
        itemContainer.add(zone);
        zone.on('pointerover', () => { itemContainer.setScale(1.05); });
        zone.on('pointerout', () => { itemContainer.setScale(1.0); });
        zone.on('pointerdown', () => {
          this.player.gold -= price;
          this.player.deck.push({ ...card });
          AudioManager.playPurchase();
          goldDisplay.setText(`\uD83D\uDCB0 ${this.player.gold} \u7075\u77F3`);
          this.showFloatingText(ix, itemY - 120, `\u83B7\u5F97 ${card.name}!`, COLORS.jade);
          itemContainer.setAlpha(0.3);
          zone.destroy();
          this.updateHUD();
        });
      }
    });

    // Upgrade section
    const upgradeY = cy + 130;
    this.add.text(cx - 340, cy + 40, '\u2014 \u5F3A\u5316\u5361\u724C \u2014', {
      fontSize: '13px', color: '#8899aa', fontFamily: FONT_CN,
    }).setScrollFactor(0);

    // Show up to 3 upgradeable cards from player's deck
    const upgradePrice = SHOP_PRICES.upgradeCard;
    const deckCardIds = [...new Set(this.player.deck.map((c) => c.id))];
    const upgradeable = deckCardIds.slice(0, 3);

    upgradeable.forEach((cardId, i) => {
      const card = CARDS.find((c) => c.id === cardId);
      if (!card) return;
      const ix = cx - (upgradeable.length - 1) * (cardW + gap) / 2 + i * (cardW + gap);
      const canAfford = this.player.gold >= upgradePrice;

      const itemContainer = this.add.container(ix, upgradeY).setScrollFactor(0);
      itemContainer.setData('shopItem', true);

      const cbg = this.add.graphics();
      cbg.fillStyle(COLORS.panelBg, 0.95);
      cbg.fillRoundedRect(-cardW / 2, -50, cardW, 100, 8);
      cbg.lineStyle(1.5, elemColor[card.element] ?? COLORS.gold, canAfford ? 0.5 : 0.2);
      cbg.strokeRoundedRect(-cardW / 2, -50, cardW, 100, 8);
      itemContainer.add(cbg);

      itemContainer.add(this.add.text(-cardW / 2 + 15, -30, `${elemSym[card.element] ?? '?'} ${card.name}`, {
        fontSize: '13px', color: canAfford ? '#f0e6d0' : '#5a6070', fontFamily: FONT_CN, fontStyle: 'bold',
      }));

      const boost = card.damage > 0 ? '\u65A9+5' : card.defense ? '\u76FE+4' : '\u6108+4';
      itemContainer.add(this.add.text(-cardW / 2 + 15, -5, boost, {
        fontSize: '12px', color: '#e8c36a', fontFamily: FONT_UI,
      }));

      const btnBg = this.add.graphics();
      btnBg.fillStyle(canAfford ? COLORS.jade : 0x3a3a3a, 0.7);
      btnBg.fillRoundedRect(cardW / 2 - 70, -15, 60, 28, 4);
      itemContainer.add(btnBg);
      itemContainer.add(this.add.text(cardW / 2 - 40, -1, `\uD83D\uDCB0${upgradePrice}`, {
        fontSize: '11px', color: canAfford ? '#f0e6d0' : '#5a6070', fontFamily: FONT_UI,
      }).setOrigin(0.5));

      if (canAfford) {
        const zone = this.add.zone(0, 0, cardW, 100).setInteractive({ useHandCursor: true });
        itemContainer.add(zone);
        zone.on('pointerover', () => { itemContainer.setScale(1.03); });
        zone.on('pointerout', () => { itemContainer.setScale(1.0); });
        zone.on('pointerdown', () => {
          this.player.gold -= upgradePrice;
          // Find and upgrade the card in deck
          const deckCard = this.player.deck.find((c) => c.id === cardId);
          if (deckCard) {
            deckCard.tier = (deckCard.tier ?? 1) + 1;
            if (deckCard.damage > 0) deckCard.damage += 5;
            if (deckCard.defense) deckCard.defense += 4;
            if (deckCard.heal) deckCard.heal += 4;
          }
          goldDisplay.setText(`\uD83D\uDCB0 ${this.player.gold} \u7075\u77F3`);
          this.showFloatingText(ix, upgradeY - 60, `${card.name} \u5F3A\u5316!`, COLORS.goldBright);
          itemContainer.setAlpha(0.3);
          zone.destroy();
          this.updateHUD();
        });
      }
    });

    // Close button
    const closeBg = this.add.graphics().setScrollFactor(0);
    closeBg.fillStyle(COLORS.panelBg, 0.9);
    closeBg.fillRoundedRect(cx - 60, cy + 220, 120, 36, 6);
    closeBg.lineStyle(1, COLORS.panelBorder, 0.5);
    closeBg.strokeRoundedRect(cx - 60, cy + 220, 120, 36, 6);
    const closeText = this.add.text(cx, cy + 238, '\u79BB\u5F00\u5546\u5E97', {
      fontSize: '14px', color: '#f0e6d0', fontFamily: FONT_CN,
    }).setOrigin(0.5).setScrollFactor(0);
    const closeZone = this.add.zone(cx, cy + 238, 120, 36).setInteractive({ useHandCursor: true }).setScrollFactor(0);
    closeZone.on('pointerover', () => { closeText.setColor('#c9a84c'); });
    closeZone.on('pointerout', () => { closeText.setColor('#f0e6d0'); });
    closeZone.on('pointerdown', () => {
      closeBg.destroy(); closeText.destroy(); closeZone.destroy();
      closeShop();
    });
  }

  private confirmQuitRun(): void {
    const overlay = this.add.graphics().setScrollFactor(0).setDepth(100);
    overlay.fillStyle(0x000000, 0.6);
    overlay.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    overlay.setInteractive();

    const panel = this.add.graphics().setScrollFactor(0).setDepth(101);
    panel.fillStyle(COLORS.panelBg, 0.96);
    panel.fillRoundedRect(GAME_WIDTH / 2 - 160, GAME_HEIGHT / 2 - 60, 320, 120, 8);
    panel.lineStyle(1.5, COLORS.panelBorder, 0.7);
    panel.strokeRoundedRect(GAME_WIDTH / 2 - 160, GAME_HEIGHT / 2 - 60, 320, 120, 8);

    const cx = GAME_WIDTH / 2, cy = GAME_HEIGHT / 2;
    const popupItems: Phaser.GameObjects.GameObject[] = [overlay, panel];

    const qTxt = this.add.text(cx, cy - 30, '\u786E\u8BA4\u79BB\u5F00\u79D8\u5883\uFF1F', {
      fontSize: '18px', color: '#f0e6d0', fontFamily: FONT_CN, fontStyle: 'bold',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(102);
    popupItems.push(qTxt);
    const sTxt = this.add.text(cx, cy - 5, '\u672C\u6B21\u63A2\u7D22\u8FDB\u5EA6\u5C06\u4E22\u5931', {
      fontSize: '12px', color: '#8899aa', fontFamily: FONT_CN,
    }).setOrigin(0.5).setScrollFactor(0).setDepth(102);
    popupItems.push(sTxt);

    const destroyPopup = (): void => { for (const item of popupItems) item.destroy(); };

    const confirmBtn = this.add.text(cx - 60, cy + 30, '\u786E\u8BA4\u79BB\u5F00', {
      fontSize: '14px', color: '#c4463a', fontFamily: FONT_CN, fontStyle: 'bold',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(102).setInteractive({ useHandCursor: true });
    popupItems.push(confirmBtn);
    confirmBtn.on('pointerover', () => confirmBtn.setColor('#ff6666'));
    confirmBtn.on('pointerout', () => confirmBtn.setColor('#c4463a'));
    confirmBtn.on('pointerdown', () => {
      savedState = null;
      const metaSave = loadMetaSave();
      metaSave.totalRuns++;
      saveMetaSave(metaSave);
      this.scene.start(SCENE_KEYS.MAIN_MENU);
    });

    const cancelBtn = this.add.text(cx + 60, cy + 30, '\u7EE7\u7EED\u63A2\u7D22', {
      fontSize: '14px', color: '#f0e6d0', fontFamily: FONT_CN, fontStyle: 'bold',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(102).setInteractive({ useHandCursor: true });
    popupItems.push(cancelBtn);
    cancelBtn.on('pointerover', () => cancelBtn.setColor('#c9a84c'));
    cancelBtn.on('pointerout', () => cancelBtn.setColor('#f0e6d0'));
    cancelBtn.on('pointerdown', destroyPopup);
  }

  // ========== Random Event Handlers ==========

  private handleTrapEvent(): void {
    const dmg = Math.floor(this.player.maxHp * (0.08 + Math.random() * 0.07));
    this.player.hp = Math.max(1, this.player.hp - dmg);
    AudioManager.playHit();
    this.showEventPopup('\u26A0\uFE0F \u7981\u5236\u9677\u9631', `\u89E6\u53D1\u4E86\u6697\u85CF\u7684\u7981\u5236\uFF0C\u53D7\u5230 ${dmg} \u70B9\u4F24\u5BB3!`);
    this.showFloatingText(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 100, `-${dmg} HP`, COLORS.cinnabar);
    this.updateHUD();
  }

  private handleShrineEvent(): void {
    const cx = GAME_WIDTH / 2, cy = GAME_HEIGHT / 2;
    const overlay = this.add.graphics().setScrollFactor(0).setDepth(50);
    overlay.fillStyle(0x000000, 0.7);
    overlay.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    const panel = this.add.graphics().setScrollFactor(0).setDepth(51);
    panel.fillStyle(COLORS.panelBg, 0.97);
    panel.fillRoundedRect(cx - 200, cy - 120, 400, 240, 10);
    panel.lineStyle(1.5, 0x60c880, 0.6);
    panel.strokeRoundedRect(cx - 200, cy - 120, 400, 240, 10);

    const items: Phaser.GameObjects.GameObject[] = [overlay, panel];
    items.push(this.add.text(cx, cy - 85, '\u26E9\uFE0F \u4ED9\u7075\u795E\u9F9B', {
      fontSize: '20px', color: '#60c880', fontFamily: FONT_CN, fontStyle: 'bold',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(52));
    items.push(this.add.text(cx, cy - 50, '\u795E\u9F9B\u6563\u53D1\u7740\u6E29\u548C\u7684\u7075\u5149...', {
      fontSize: '13px', color: '#b0d0c0', fontFamily: FONT_CN,
    }).setOrigin(0.5).setScrollFactor(0).setDepth(52));

    const destroyAll = (): void => { for (const item of items) item.destroy(); };

    // Option A: Heal 30% maxHP
    const healAmt = Math.floor(this.player.maxHp * 0.3);
    const healBg = this.add.graphics().setScrollFactor(0).setDepth(52);
    healBg.fillStyle(COLORS.panelBg, 0.9);
    healBg.fillRoundedRect(cx - 170, cy - 10, 155, 55, 6);
    healBg.lineStyle(1, 0x58b070, 0.5);
    healBg.strokeRoundedRect(cx - 170, cy - 10, 155, 55, 6);
    items.push(healBg);
    const healLabel = this.add.text(cx - 92, cy + 3, `\u2764 \u6C14\u8840\u6062\u590D ${healAmt}`, {
      fontSize: '13px', color: '#58b070', fontFamily: FONT_CN, fontStyle: 'bold',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(53);
    items.push(healLabel);
    const healDesc = this.add.text(cx - 92, cy + 28, '\u6062\u590D\u6C14\u8840', {
      fontSize: '10px', color: '#80a890', fontFamily: FONT_CN,
    }).setOrigin(0.5).setScrollFactor(0).setDepth(53);
    items.push(healDesc);
    const healZone = this.add.zone(cx - 92, cy + 17, 155, 55).setInteractive({ useHandCursor: true }).setScrollFactor(0).setDepth(54);
    items.push(healZone);
    healZone.on('pointerdown', () => {
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + healAmt);
      AudioManager.playHeal();
      this.showFloatingText(cx, cy - 120, `+${healAmt} HP`, COLORS.hpGreen);
      this.updateHUD();
      destroyAll();
    });

    // Option B: +20 Gold
    const goldAmt = 20;
    const goldBg = this.add.graphics().setScrollFactor(0).setDepth(52);
    goldBg.fillStyle(COLORS.panelBg, 0.9);
    goldBg.fillRoundedRect(cx + 15, cy - 10, 155, 55, 6);
    goldBg.lineStyle(1, COLORS.goldBright, 0.5);
    goldBg.strokeRoundedRect(cx + 15, cy - 10, 155, 55, 6);
    items.push(goldBg);
    const goldLabel = this.add.text(cx + 92, cy + 3, `\uD83D\uDCB0 \u7075\u77F3 +${goldAmt}`, {
      fontSize: '13px', color: '#e8c36a', fontFamily: FONT_CN, fontStyle: 'bold',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(53);
    items.push(goldLabel);
    const goldDesc = this.add.text(cx + 92, cy + 28, '\u83B7\u5F97\u7075\u77F3', {
      fontSize: '10px', color: '#a8a070', fontFamily: FONT_CN,
    }).setOrigin(0.5).setScrollFactor(0).setDepth(53);
    items.push(goldDesc);
    const goldZone = this.add.zone(cx + 92, cy + 17, 155, 55).setInteractive({ useHandCursor: true }).setScrollFactor(0).setDepth(54);
    items.push(goldZone);
    goldZone.on('pointerdown', () => {
      this.player.gold += goldAmt;
      AudioManager.playPurchase();
      this.showFloatingText(cx, cy - 120, `+${goldAmt} \u7075\u77F3`, COLORS.goldBright);
      this.updateHUD();
      destroyAll();
    });

    // Skip button
    const skipText = this.add.text(cx, cy + 90, '\u2014 \u79BB\u5F00 \u2014', {
      fontSize: '11px', color: '#8899aa', fontFamily: FONT_CN,
    }).setOrigin(0.5).setScrollFactor(0).setDepth(52).setInteractive({ useHandCursor: true });
    items.push(skipText);
    skipText.on('pointerover', () => skipText.setColor('#c9a84c'));
    skipText.on('pointerout', () => skipText.setColor('#8899aa'));
    skipText.on('pointerdown', destroyAll);
  }

  private handleGambleEvent(): void {
    const cx = GAME_WIDTH / 2, cy = GAME_HEIGHT / 2;
    const overlay = this.add.graphics().setScrollFactor(0).setDepth(50);
    overlay.fillStyle(0x000000, 0.7);
    overlay.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    const panel = this.add.graphics().setScrollFactor(0).setDepth(51);
    panel.fillStyle(COLORS.panelBg, 0.97);
    panel.fillRoundedRect(cx - 200, cy - 120, 400, 240, 10);
    panel.lineStyle(1.5, 0xd0a040, 0.6);
    panel.strokeRoundedRect(cx - 200, cy - 120, 400, 240, 10);

    const items: Phaser.GameObjects.GameObject[] = [overlay, panel];
    items.push(this.add.text(cx, cy - 85, '\uD83C\uDFB2 \u8D4C\u574A', {
      fontSize: '20px', color: '#d0a040', fontFamily: FONT_CN, fontStyle: 'bold',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(52));
    items.push(this.add.text(cx, cy - 50, `\u60A8\u6709 ${this.player.gold} \u7075\u77F3\uFF0C\u8D4C\u4E00\u628A\uFF1F`, {
      fontSize: '13px', color: '#c0b090', fontFamily: FONT_CN,
    }).setOrigin(0.5).setScrollFactor(0).setDepth(52));

    const destroyAll = (): void => { for (const item of items) item.destroy(); };

    const betAmt = Math.min(15, this.player.gold);
    const canBet = betAmt > 0;

    // Bet button
    const betBg = this.add.graphics().setScrollFactor(0).setDepth(52);
    betBg.fillStyle(canBet ? COLORS.panelBg : 0x1a1a1a, 0.9);
    betBg.fillRoundedRect(cx - 170, cy - 10, 155, 55, 6);
    betBg.lineStyle(1, canBet ? 0xd0a040 : 0x3a3a3a, 0.5);
    betBg.strokeRoundedRect(cx - 170, cy - 10, 155, 55, 6);
    items.push(betBg);
    items.push(this.add.text(cx - 92, cy + 3, `\u4E0B\u6CE8 ${betAmt} \u7075\u77F3`, {
      fontSize: '13px', color: canBet ? '#e8c36a' : '#5a5a5a', fontFamily: FONT_CN, fontStyle: 'bold',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(53));
    items.push(this.add.text(cx - 92, cy + 28, '\u8D62\u5F97\u53CC\u500D / \u8F93\u5149\u5149', {
      fontSize: '10px', color: '#a09070', fontFamily: FONT_CN,
    }).setOrigin(0.5).setScrollFactor(0).setDepth(53));

    if (canBet) {
      const betZone = this.add.zone(cx - 92, cy + 17, 155, 55).setInteractive({ useHandCursor: true }).setScrollFactor(0).setDepth(54);
      items.push(betZone);
      betZone.on('pointerdown', () => {
        const win = Math.random() < 0.45;
        if (win) {
          this.player.gold += betAmt;
          AudioManager.playPurchase();
          this.showEventPopup('\uD83C\uDFB2 \u8D4C\u574A', `\u624B\u6C14\u7206\u68DA\uFF01\u8D62\u5F97 ${betAmt} \u7075\u77F3!`);
        } else {
          this.player.gold -= betAmt;
          AudioManager.playHit();
          this.showEventPopup('\uD83C\uDFB2 \u8D4C\u574A', '\u624B\u6C14\u4E0D\u4F73\uFF0C\u7075\u77F3\u6CA1\u4E86...');
        }
        this.updateHUD();
        destroyAll();
      });
    }

    // Leave button
    const leaveBg = this.add.graphics().setScrollFactor(0).setDepth(52);
    leaveBg.fillStyle(COLORS.panelBg, 0.9);
    leaveBg.fillRoundedRect(cx + 15, cy - 10, 155, 55, 6);
    leaveBg.lineStyle(1, COLORS.panelBorder, 0.4);
    leaveBg.strokeRoundedRect(cx + 15, cy - 10, 155, 55, 6);
    items.push(leaveBg);
    items.push(this.add.text(cx + 92, cy + 17, '\u8EAB\u4E0D\u7531\u5DF1', {
      fontSize: '13px', color: '#b0b8c0', fontFamily: FONT_CN, fontStyle: 'bold',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(53));
    const leaveZone = this.add.zone(cx + 92, cy + 17, 155, 55).setInteractive({ useHandCursor: true }).setScrollFactor(0).setDepth(54);
    items.push(leaveZone);
    leaveZone.on('pointerdown', destroyAll);
  }

  private handleMysteryEvent(): void {
    const outcomes = [
      { weight: 3, action: (): void => {
        const gold = 10 + Math.floor(Math.random() * 20);
        this.player.gold += gold;
        AudioManager.playPurchase();
        this.showEventPopup('\u2753 \u795E\u79D8\u4E8B\u4EF6', `\u6361\u5230\u4E86\u6563\u843D\u7684 ${gold} \u7075\u77F3!`);
      }},
      { weight: 2, action: (): void => {
        const card = CARDS[Math.floor(Math.random() * CARDS.length)]!;
        this.player.deck.push({ ...card });
        AudioManager.playPurchase();
        this.showEventPopup('\u2753 \u795E\u79D8\u4E8B\u4EF6', `\u53D1\u73B0\u9057\u843D\u7684\u4ED9\u7B80\uFF0C\u83B7\u5F97 ${card.name}!`);
      }},
      { weight: 2, action: (): void => {
        const gold = Math.min(8 + Math.floor(Math.random() * 12), this.player.gold);
        if (gold > 0) {
          this.player.gold -= gold;
          this.showEventPopup('\u2753 \u795E\u79D8\u4E8B\u4EF6', `\u9047\u5230\u5996\u7CBE\uFF0C\u5931\u53BB ${gold} \u7075\u77F3\u4F5C\u4E70\u8DEF\u8D39\u3002`);
        } else {
          this.showEventPopup('\u2753 \u795E\u79D8\u4E8B\u4EF6', '\u9047\u5230\u5996\u7CBE\uFF0C\u4F46\u8EAB\u65E0\u5206\u6587\u3002');
        }
      }},
      { weight: 2, action: (): void => {
        const heal = Math.floor(this.player.maxHp * 0.25);
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + heal);
        AudioManager.playHeal();
        this.showEventPopup('\u2753 \u795E\u79D8\u4E8B\u4EF6', `\u53D1\u73B0\u7075\u836F\u7530\uFF0C\u6062\u590D ${heal} \u6C14\u8840!`);
      }},
      { weight: 1, action: (): void => {
        const dmg = Math.floor(this.player.maxHp * 0.12);
        this.player.hp = Math.max(1, this.player.hp - dmg);
        AudioManager.playHit();
        this.showEventPopup('\u2753 \u795E\u79D8\u4E8B\u4EF6', `\u89E6\u53D1\u4E86\u53E4\u8001\u7684\u8BC5\u5492\uFF0C\u53D7\u5230 ${dmg} \u4F24\u5BB3!`);
      }},
    ];

    // Weighted random selection
    const totalWeight = outcomes.reduce((s, o) => s + o.weight, 0);
    let roll = Math.random() * totalWeight;
    for (const outcome of outcomes) {
      roll -= outcome.weight;
      if (roll <= 0) { outcome.action(); break; }
    }
    this.updateHUD();
  }

  private showFloatingText(x: number, y: number, text: string, color: number): void {
    const hex = `#${color.toString(16).padStart(6, '0')}`;
    const t = this.add.text(x, y, text, {
      fontSize: '18px', color: hex, fontFamily: FONT_CN, fontStyle: 'bold',
      stroke: '#060810', strokeThickness: 3,
    }).setOrigin(0.5).setScrollFactor(0);
    this.tweens.add({ targets: t, y: y - 60, alpha: 0, scaleX: 1.2, duration: 1200, ease: 'Power2', onComplete: () => t.destroy() });
  }

  private showEventPopup(title: string, subtitle: string): void {
    const overlay = this.add.graphics().setScrollFactor(0);
    overlay.fillStyle(0x000000, 0.6);
    overlay.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    const container = this.add.container(GAME_WIDTH / 2, GAME_HEIGHT / 2).setScrollFactor(0);

    // Panel bg - ornate
    const bg = this.add.graphics();
    bg.fillStyle(COLORS.panelBg, 0.96);
    bg.fillRoundedRect(-210, -75, 420, 150, 10);
    bg.lineStyle(1.5, COLORS.panelBorder, 0.7);
    bg.strokeRoundedRect(-210, -75, 420, 150, 10);
    bg.lineStyle(0.5, COLORS.goldDark, 0.25);
    bg.strokeRoundedRect(-206, -71, 412, 142, 8);
    // Title bar
    bg.fillStyle(COLORS.panelBorder, 0.35);
    bg.fillRoundedRect(-210, -75, 420, 32, { tl: 10, tr: 10, bl: 0, br: 0 });
    // Corner ornaments
    const cs = 8;
    bg.lineStyle(1.5, COLORS.goldBright, 0.4);
    bg.lineBetween(-210, -75 + cs, -210, -75);
    bg.lineBetween(-210, -75, -210 + cs, -75);
    bg.lineBetween(210 - cs, -75, 210, -75);
    bg.lineBetween(210, -75, 210, -75 + cs);
    bg.lineBetween(-210, 75 - cs, -210, 75);
    bg.lineBetween(-210, 75, -210 + cs, 75);
    bg.lineBetween(210 - cs, 75, 210, 75);
    bg.lineBetween(210, 75 - cs, 210, 75);
    container.add(bg);

    // Title
    container.add(this.add.text(0, -48, title, {
      fontSize: '20px', color: '#c9a84c', fontFamily: FONT_CN, fontStyle: 'bold',
    }).setOrigin(0.5));

    // Separator with diamond
    const sep = this.add.graphics();
    sep.lineStyle(0.5, COLORS.panelBorder, 0.4);
    sep.lineBetween(-150, -24, 150, -24);
    sep.fillStyle(COLORS.goldBright, 0.3);
    sep.fillCircle(0, -24, 3);
    container.add(sep);

    // Content
    container.add(this.add.text(0, 8, subtitle, {
      fontSize: '14px', color: '#b0c0d0', fontFamily: FONT_CN,
    }).setOrigin(0.5));

    // Close hint
    container.add(this.add.text(0, 50, '\u2014 \u70B9\u51FB\u4EFB\u610F\u5904\u5173\u95ED \u2014', {
      fontSize: '11px', color: '#7a8090', fontFamily: FONT_UI,
    }).setOrigin(0.5));

    const closeZone = this.add.zone(0, 0, 420, 150).setInteractive({ useHandCursor: true });
    container.add(closeZone);

    // Entrance animation
    container.setAlpha(0);
    container.setScale(0.85);
    this.tweens.add({
      targets: container, alpha: 1, scaleX: 1, scaleY: 1,
      duration: 280, ease: 'Back.easeOut',
    });

    const closePopup = (): void => {
      this.tweens.add({
        targets: container, alpha: 0, scaleX: 0.92, scaleY: 0.92,
        duration: 180, onComplete: () => { container.destroy(); overlay.destroy(); },
      });
    };
    closeZone.on('pointerdown', closePopup);
    this.time.delayedCall(4000, () => { if (container.active) closePopup(); });
  }
}
