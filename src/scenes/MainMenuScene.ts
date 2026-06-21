import Phaser from 'phaser';
import { SCENE_KEYS, GAME_WIDTH, GAME_HEIGHT, COLORS, FONT_CN, FONT_UI } from '../config/GameConfig';
import { loadMetaSave, saveMetaSave, META_UPGRADES, getUpgradeLevel } from '../systems/MetaProgression';
import { AudioManager } from '../systems/AudioManager';
import { CARDS, getStarterDeck } from '../data/Cards';

export class MainMenuScene extends Phaser.Scene {
  private cloudLayers: Phaser.GameObjects.Graphics[] = [];
  private titleGlow!: Phaser.GameObjects.Graphics;
  private swordAngle = 0;
  private swords: Phaser.GameObjects.Graphics[] = [];
  private isMuted = false;
  private muteBtnText!: Phaser.GameObjects.Text;

  constructor(key: string) {
    super({ key });
  }

  create(): void {
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;

    // Background
    if (this.textures.exists('menu_bg')) {
      this.add.image(cx, cy, 'menu_bg').setOrigin(0.5);
    }

    // Animated mist layers
    this.createMistLayers();
    this.createClouds();
    this.createSpiritParticles();

    // Flying swords decoration
    this.createFlyingSwords();

    // Top ornamental border
    this.drawOrnateLine(cx, cy - 210, 320);

    // Title with glow effect
    this.titleGlow = this.add.graphics();
    this.titleGlow.fillStyle(COLORS.goldBright, 0.04);
    this.titleGlow.fillEllipse(cx, cy - 155, 600, 100);
    this.titleGlow.fillStyle(COLORS.goldBright, 0.02);
    this.titleGlow.fillEllipse(cx, cy - 155, 400, 60);
    this.tweens.add({
      targets: this.titleGlow, scaleX: 1.05, scaleY: 1.1, alpha: { from: 0.7, to: 1 },
      duration: 2500, yoyo: true, repeat: -1, ease: 'Sine.inOut',
    });

    // Title shadow layer
    this.add.text(cx + 3, cy - 153, '\u4ED9\u9014 \u00B7 \u722C\u884C\u8005', {
      fontSize: '58px', color: '#06080e', fontFamily: FONT_CN, fontStyle: '900',
    }).setOrigin(0.5);
    // Title main
    const titleText = this.add.text(cx, cy - 156, '\u4ED9\u9014 \u00B7 \u722C\u884C\u8005', {
      fontSize: '58px', color: '#c9a84c', fontFamily: FONT_CN, fontStyle: '900',
      stroke: '#3a3428', strokeThickness: 1,
    }).setOrigin(0.5);
    this.tweens.add({
      targets: titleText, alpha: { from: 0.85, to: 1 }, duration: 3000,
      yoyo: true, repeat: -1, ease: 'Sine.inOut',
    });

    // Subtitle with decorative brackets
    this.add.text(cx, cy - 92, '\u3010 \u4FEE\u4ED9\u5361\u724C \u00D7 \u5730\u7262\u722C\u884C \u3011', {
      fontSize: '15px', color: '#a8b8cc', fontFamily: FONT_CN, fontStyle: '500',
    }).setOrigin(0.5);

    this.drawOrnateLine(cx, cy - 70, 200);

    // Five element indicator circles
    this.drawElementIndicators(cx, cy - 42);

    // Main button
    this.createXianxiaButton(cx, cy + 20, '\u8E0F \u5165 \u4ED9 \u9014', true, () => {
      AudioManager.playClick();
      this.cameras.main.fadeOut(600, 10, 12, 18);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.scene.start(SCENE_KEYS.DUNGEON);
      });
    });

    // Secondary buttons
    this.createGhostButton(cx, cy + 90, '\u5361 \u7EC4 \u4E00 \u89C8', () => { AudioManager.playClick(); this.showDeckViewer(); });
    this.createGhostButton(cx, cy + 135, '\u4FEE \u70BC \u5F3A \u5316', () => { AudioManager.playClick(); this.showMetaShop(); });

    // DaoYun display
    const save = loadMetaSave();
    this.add.text(cx, cy + 175, `\u2606 \u9053\u97F5: ${save.daoYun}    \u6E38\u73A9: ${save.totalRuns}\u6B21    \u901A\u5173: ${save.totalWins}\u6B21`, {
      fontSize: '12px', color: '#b0c0d8', fontFamily: FONT_UI,
    }).setOrigin(0.5);

    // Version tag
    this.add.text(GAME_WIDTH - 20, GAME_HEIGHT - 16, 'v0.3.1', {
      fontSize: '10px', color: '#2a2e38', fontFamily: FONT_UI,
    }).setOrigin(1, 1);

    // Mute toggle button (bottom-right)
    this.muteBtnText = this.add.text(GAME_WIDTH - 60, GAME_HEIGHT - 16, this.isMuted ? '\uD83D\uDD07 \u97F3\u5F8B\u5DF2\u5BC2' : '\uD83D\uDD0A \u97F3\u5F8B', {
      fontSize: '12px', color: '#b0c0d0', fontFamily: FONT_UI,
    }).setOrigin(1, 1).setInteractive({ useHandCursor: true });
    this.muteBtnText.on('pointerover', () => this.muteBtnText.setColor('#e0e8f0'));
    this.muteBtnText.on('pointerout', () => this.muteBtnText.setColor('#b0c0d0'));
    this.muteBtnText.on('pointerdown', () => {
      this.isMuted = !this.isMuted;
      AudioManager.setMuted(this.isMuted);
      this.muteBtnText.setText(this.isMuted ? '\uD83D\uDD07 \u97F3\u5F8B\u5DF2\u5BC2' : '\uD83D\uDD0A \u97F3\u5F8B');
    });

    // Bottom poetry
    this.add.text(cx, GAME_HEIGHT - 36, '\u2014\u2014 \u5FA1\u5251\u4E58\u98CE\u6765\uFF0C\u9664\u9B54\u5929\u5730\u95F4 \u2014\u2014', {
      fontSize: '13px', color: '#a09878', fontFamily: FONT_CN,
    }).setOrigin(0.5);

    this.cameras.main.fadeIn(800, 10, 12, 18);
    AudioManager.playBGM('menu');
  }

  private showMetaShop(): void {
    // Clear current UI
    this.children.removeAll(true);
    this.cloudLayers = [];
    this.swords = [];

    const overlay = this.add.graphics();
    overlay.fillStyle(COLORS.deepInk, 0.97);
    overlay.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    const save = loadMetaSave();

    // Title
    this.add.text(GAME_WIDTH / 2, 35, '\u4FEE \u70BC \u5F3A \u5316', {
      fontSize: '32px', color: '#c9a84c', fontFamily: FONT_CN, fontStyle: '900',
    }).setOrigin(0.5);
    this.add.text(GAME_WIDTH / 2, 68, `\u2606 \u9053\u97F5: ${save.daoYun}`, {
      fontSize: '16px', color: '#c0d0e8', fontFamily: FONT_UI, fontStyle: 'bold',
    }).setOrigin(0.5);

    // Upgrade grid
    const cols = 2;
    const cardW = 280, cardH = 90, gapX = 20, gapY = 12;
    const totalH = Math.ceil(META_UPGRADES.length / cols) * (cardH + gapY);
    const startY = 100;

    META_UPGRADES.forEach((upg, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const cx = GAME_WIDTH / 2 + (col - (cols - 1) / 2) * (cardW + gapX);
      const cy = startY + row * (cardH + gapY) + cardH / 2;
      const level = getUpgradeLevel(save, upg.id);
      const maxed = level >= upg.maxLevel;
      const cost = upg.costPerLevel * (level + 1);
      const canAfford = save.daoYun >= cost && !maxed;

      const container = this.add.container(cx, cy);

      // Card bg
      const bg = this.add.graphics();
      bg.fillStyle(COLORS.panelBg, 0.9);
      bg.fillRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 6);
      bg.lineStyle(1, canAfford ? COLORS.goldBright : COLORS.panelBorder, canAfford ? 0.5 : 0.3);
      bg.strokeRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 6);
      container.add(bg);

      // Icon
      this.add.text(cx - cardW / 2 + 25, cy, upg.icon, {
        fontSize: '22px', fontFamily: FONT_UI,
      }).setOrigin(0.5);

      // Name + level
      this.add.text(cx - cardW / 2 + 50, cy - 18, `${upg.name}  Lv.${level}/${upg.maxLevel}`, {
        fontSize: '14px', color: maxed ? '#5a8a5a' : '#f0e6d0', fontFamily: FONT_CN, fontStyle: 'bold',
      }).setOrigin(0, 0.5);

      // Description
      this.add.text(cx - cardW / 2 + 50, cy, upg.description, {
        fontSize: '11px', color: '#c0d0e0', fontFamily: FONT_CN,
      }).setOrigin(0, 0.5);

      // Cost / Max label
      const costLabel = maxed ? 'MAX' : `\u2606 ${cost}`;
      const costColor = maxed ? '#5a8a5a' : (canAfford ? '#e8c36a' : '#806850');
      this.add.text(cx + cardW / 2 - 15, cy, costLabel, {
        fontSize: '13px', color: costColor, fontFamily: FONT_UI, fontStyle: 'bold',
      }).setOrigin(1, 0.5);

      // Interactive
      if (!maxed) {
        const zone = this.add.zone(cx, cy, cardW, cardH).setInteractive({ useHandCursor: canAfford });
        zone.on('pointerover', () => { if (canAfford) { bg.clear(); bg.fillStyle(COLORS.inkLight, 0.9); bg.fillRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 6); bg.lineStyle(1, COLORS.goldBright, 0.7); bg.strokeRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 6); } });
        zone.on('pointerout', () => { bg.clear(); bg.fillStyle(COLORS.panelBg, 0.9); bg.fillRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 6); bg.lineStyle(1, canAfford ? COLORS.goldBright : COLORS.panelBorder, canAfford ? 0.5 : 0.3); bg.strokeRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 6); });
        zone.on('pointerdown', () => {
          if (!canAfford) return;
          const freshSave = loadMetaSave();
          const freshLevel = getUpgradeLevel(freshSave, upg.id);
          const freshCost = upg.costPerLevel * (freshLevel + 1);
          if (freshSave.daoYun >= freshCost && freshLevel < upg.maxLevel) {
            freshSave.daoYun -= freshCost;
            freshSave.upgrades[upg.id] = freshLevel + 1;
            saveMetaSave(freshSave);
            AudioManager.playPurchase();
            this.showMetaShop(); // Refresh
          }
        });
      }
    });

    // Back button
    const backY = startY + totalH + 20;
    const backBtn = this.add.text(GAME_WIDTH / 2, Math.min(backY, GAME_HEIGHT - 40), '\u8FD4\u56DE', {
      fontSize: '16px', color: '#b0c0d0', fontFamily: FONT_CN, fontStyle: 'bold',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    backBtn.on('pointerover', () => backBtn.setColor('#c9a84c'));
    backBtn.on('pointerout', () => backBtn.setColor('#b0c0d0'));
    backBtn.on('pointerdown', () => {
      this.scene.restart();
    });
  }

  private showDeckViewer(): void {
    this.children.removeAll(true);
    this.cloudLayers = [];
    this.swords = [];

    const overlay = this.add.graphics();
    overlay.fillStyle(COLORS.deepInk, 0.97);
    overlay.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    this.add.text(GAME_WIDTH / 2, 28, '\u5361 \u7EC4 \u4E00 \u89C8', {
      fontSize: '30px', color: '#c9a84c', fontFamily: FONT_CN, fontStyle: '900',
    }).setOrigin(0.5);

    const starterIds = new Set(getStarterDeck().map(c => c.id));
    const elemGroups: Array<{element: string; label: string; color: number; cards: typeof CARDS}> = [
      { element: 'gold', label: '\u91D1', color: COLORS.gold, cards: CARDS.filter(c => c.element === 'gold') },
      { element: 'wood', label: '\u6728', color: COLORS.wood, cards: CARDS.filter(c => c.element === 'wood') },
      { element: 'water', label: '\u6C34', color: COLORS.water, cards: CARDS.filter(c => c.element === 'water') },
      { element: 'fire', label: '\u706B', color: COLORS.fire, cards: CARDS.filter(c => c.element === 'fire') },
      { element: 'earth', label: '\u571F', color: COLORS.earth, cards: CARDS.filter(c => c.element === 'earth') },
    ];

    const cardW = 110, cardH = 155, colGap = 18, rowGap = 10;
    const totalW = elemGroups.length * cardW + (elemGroups.length - 1) * colGap;
    const startX = (GAME_WIDTH - totalW) / 2;
    const startY = 65;

    elemGroups.forEach((group, col) => {
      const cx = startX + col * (cardW + colGap) + cardW / 2;
      // Element header
      this.add.text(cx, startY + 10, group.label, {
        fontSize: '22px',
        color: `#${group.color.toString(16).padStart(6, '0')}`,
        fontFamily: FONT_CN, fontStyle: 'bold',
      }).setOrigin(0.5);

      const hdrLine = this.add.graphics();
      hdrLine.lineStyle(0.5, group.color, 0.3);
      hdrLine.lineBetween(cx - 40, startY + 24, cx + 40, startY + 24);


      group.cards.forEach((card, row) => {
        const cy = startY + 40 + row * (cardH + rowGap) + cardH / 2;
        const isStarter = starterIds.has(card.id);
        const container = this.add.container(cx, cy);


        const bg = this.add.graphics();
        bg.fillStyle(COLORS.panelBg, 0.9);
        bg.fillRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 6);
        bg.lineStyle(1, group.color, isStarter ? 0.7 : 0.25);
        bg.strokeRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 6);
        container.add(bg);

        container.add(this.add.text(0, -cardH / 2 + 22, group.label, {
          fontSize: '20px',
          color: `#${group.color.toString(16).padStart(6, '0')}`,
          fontFamily: FONT_CN, fontStyle: 'bold',
        }).setOrigin(0.5).setAlpha(isStarter ? 0.5 : 0.2));

        container.add(this.add.text(0, -cardH / 2 + 48, card.name, {
          fontSize: '11px', color: isStarter ? '#f0e6d0' : '#8090a0',
          fontFamily: FONT_CN, fontStyle: 'bold',
        }).setOrigin(0.5));

        let stats = '';
        if (card.damage > 0) stats += `\u65A9${card.damage} `;
        if (card.defense) stats += `\u76FE${card.defense} `;
        if (card.heal) stats += `\u6108${card.heal} `;
        stats += `\u8D39${card.cost}`;
        container.add(this.add.text(0, -cardH / 2 + 72, stats, {
          fontSize: '9px', color: '#c9a84c', fontFamily: FONT_UI,
        }).setOrigin(0.5));

        const rarityColors: Record<string, string> = { common: '#7a8090', rare: '#5a8ac0', epic: '#a050c0', legendary: '#e8c36a' };
        const rarityLabels: Record<string, string> = { common: '\u51E1\u54C1', rare: '\u7A00\u6709', epic: '\u53F2\u8BD7', legendary: '\u4F20\u8BF4' };
        container.add(this.add.text(0, cardH / 2 - 25, rarityLabels[card.rarity] ?? card.rarity, {
          fontSize: '9px', color: rarityColors[card.rarity] ?? '#8898a8', fontFamily: FONT_UI,
        }).setOrigin(0.5));

        if (isStarter) {
          container.add(this.add.text(cardW / 2 - 8, -cardH / 2 + 8, '\u2605', {
            fontSize: '10px', color: '#e8c36a',
          }).setOrigin(0.5));
        }

        if (!isStarter) container.setAlpha(0.55);

        // Click for detail
        const zone = this.add.zone(0, 0, cardW, cardH).setInteractive({ useHandCursor: true });
        container.add(zone);
        zone.on('pointerover', () => { container.setScale(1.07); });
        zone.on('pointerout', () => { container.setScale(1.0); });
        zone.on('pointerdown', () => { this.showCardDetailOverlay(card, group.label); });
      });
    });

    // Legend
    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT - 70,
      '\u2605 = \u521D\u59CB\u724C\u7EC4\u5361\u7247    \u70B9\u51FB\u5361\u724C\u67E5\u770B\u8BE6\u60C5', {
      fontSize: '11px', color: '#8898a8', fontFamily: FONT_UI,
    }).setOrigin(0.5);


    // Back button
    const backBtn = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT - 40, '\u8FD4\u56DE', {
      fontSize: '16px', color: '#b0c0d0', fontFamily: FONT_CN, fontStyle: 'bold',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    backBtn.on('pointerover', () => backBtn.setColor('#c9a84c'));
    backBtn.on('pointerout', () => backBtn.setColor('#b0c0d0'));
    backBtn.on('pointerdown', () => this.scene.restart());

  }

  private showCardDetailOverlay(card: import('../types/Card').CardData, elemLabel: string): void {
    const pw = 320, ph = 280;
    const px = (GAME_WIDTH - pw) / 2, py = (GAME_HEIGHT - ph) / 2;
    const ov = this.add.graphics().setDepth(200);
    ov.fillStyle(0x000000, 0.6);
    ov.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    ov.setInteractive();

    const panel = this.add.graphics().setDepth(201);
    panel.fillStyle(COLORS.panelBg, 0.98);
    panel.fillRoundedRect(px, py, pw, ph, 10);
    panel.lineStyle(2, COLORS.goldBright, 0.6);
    panel.strokeRoundedRect(px, py, pw, ph, 10);

    const cx = px + pw / 2;
    const texts: Phaser.GameObjects.Text[] = [];
    const addT = (x: number, y: number, txt: string, size: string, color: string, style?: string) => {
      const t = this.add.text(x, y, txt, {
        fontSize: size, color, fontFamily: FONT_CN, fontStyle: style ?? 'normal',
        wordWrap: { width: pw - 40 }, align: 'center',
      }).setOrigin(0.5).setDepth(202);
      texts.push(t);
    };

    addT(cx, py + 25, `${elemLabel} ${card.name}`, '22px', '#c9a84c', '900');
    const rarityLabels: Record<string, string> = { common: '\u51E1\u54C1', rare: '\u7A00\u6709', epic: '\u53F2\u8BD7', legendary: '\u4F20\u8BF4' };
    addT(cx, py + 50, rarityLabels[card.rarity] ?? card.rarity, '11px', '#7a8090');
    addT(cx, py + 75, card.description, '12px', '#a0a8b8');

    const div = this.add.graphics().setDepth(202);
    div.lineStyle(0.5, COLORS.panelBorder, 0.4);
    div.lineBetween(px + 30, py + 95, px + pw - 30, py + 95);

    const stats: string[] = [];
    if (card.damage > 0) stats.push(`\u65A9\u51FB: ${card.damage}`);
    if (card.defense) stats.push(`\u62A4\u76FE: ${card.defense}`);
    if (card.heal && card.heal > 0) stats.push(`\u6CBB\u7597: ${card.heal}`);
    if (card.heal && card.heal < 0) stats.push(`\u81EA\u4F24: ${Math.abs(card.heal)}`);
    stats.push(`\u7075\u529B: ${card.cost}`);
    addT(cx, py + 115, stats.join('    '), '14px', '#e8c36a', 'bold');

    const effectLabels: Record<string, string> = {
      drawCard: '\u62BD\u4E00\u5F20\u724C', drawTwo: '\u62BD\u4E24\u5F20\u724C', extraMana: '\u6062\u590D1\u70B9\u7075\u529B',
      poison: '\u65BD\u52A0\u6BD2\u7D20\uFF0C\u6BCF\u56DE\u5408\u6301\u7EED\u4F24\u5BB3',
      lifesteal: '\u5438\u53D6\u4F24\u5BB350%\u8F6C\u5316\u4E3A\u751F\u547D',
      piercing: '\u65E0\u89C6\u654C\u4EBA\u62A4\u7532\u76F4\u63A5\u9020\u6210\u4F24\u5BB3',
      weaken: '\u524A\u5F31\u654C\u4EBA\uFF0C\u4E0B\u56DE\u5408\u653B\u51FB\u51CF\u534A',
      doubleStrike: '\u4F24\u5BB3\u7FFB\u500D', shieldAll: '\u5168\u4F53\u62A4\u76FE',
    };
    if (card.effect && effectLabels[card.effect]) {
      addT(cx, py + 150, `\u7279\u6548: ${effectLabels[card.effect]}`, '12px', '#a8c8d8');
    }
    const targetLabels: Record<string, string> = { single: '\u5355\u4F53', all: '\u5168\u4F53', self: '\u81EA\u8EAB' };
    addT(cx, py + 180, `\u76EE\u6807: ${targetLabels[card.targetType] ?? card.targetType}`, '11px', '#7a8090');
    if (card.comboTag) addT(cx, py + 205, `\u8FDE\u51FB\u6807\u7B7E: ${card.comboTag}`, '11px', '#7a8090');

    addT(cx, py + ph - 20, '\u70B9\u51FB\u4EFB\u610F\u5904\u5173\u95ED', '10px', '#5a6070');

    ov.on('pointerdown', () => {
      ov.destroy(); panel.destroy(); div.destroy();
      for (const t of texts) t.destroy();
    });
  }

  update(_time: number, delta: number): void {
    // Cloud drift
    for (let i = 0; i < this.cloudLayers.length; i++) {
      const cloud = this.cloudLayers[i];
      cloud.x += (i % 2 === 0 ? 1 : -1) * delta * 0.006 * (i + 1);
      if (cloud.x > GAME_WIDTH + 250) cloud.x = -250;
      if (cloud.x < -250) cloud.x = GAME_WIDTH + 250;
    }
    // Sword orbit
    this.swordAngle += delta * 0.0003;
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2 - 155;
    this.swords.forEach((sword, i) => {
      const offset = (i / this.swords.length) * Math.PI * 2;
      const angle = this.swordAngle + offset;
      const rx = 220;
      const ry = 40;
      sword.x = cx + Math.cos(angle) * rx;
      sword.y = cy + Math.sin(angle) * ry;
      sword.angle = angle * (180 / Math.PI) + 90;
      sword.setAlpha(0.15 + Math.sin(angle) * 0.1);
    });
  }

  private drawOrnateLine(cx: number, y: number, width: number): void {
    const g = this.add.graphics();
    const halfW = width / 2;

    // Main line
    g.lineStyle(1, COLORS.panelBorder, 0.4);
    g.lineBetween(cx - halfW, y, cx + halfW, y);

    // Parallel accent lines
    g.lineStyle(0.3, COLORS.goldBright, 0.15);
    g.lineBetween(cx - halfW + 20, y - 3, cx + halfW - 20, y - 3);
    g.lineBetween(cx - halfW + 20, y + 3, cx + halfW - 20, y + 3);

    // End diamonds
    for (const side of [-1, 1]) {
      const dx = side * halfW;
      g.fillStyle(COLORS.goldDark, 0.5);
      g.fillTriangle(cx + dx, y - 5, cx + dx + side * 6, y, cx + dx, y + 5);
      g.lineStyle(0.5, COLORS.goldBright, 0.3);
      g.strokeTriangle(cx + dx, y - 5, cx + dx + side * 6, y, cx + dx, y + 5);
    }

    // Center ornament
    g.fillStyle(COLORS.goldBright, 0.3);
    g.fillCircle(cx, y, 3);
    g.lineStyle(0.5, COLORS.goldBright, 0.2);
    g.strokeCircle(cx, y, 6);
  }

  private drawElementIndicators(cx: number, y: number): void {
    const elements = [
      { color: COLORS.gold, label: '\u91D1' },
      { color: COLORS.wood, label: '\u6728' },
      { color: COLORS.water, label: '\u6C34' },
      { color: COLORS.fire, label: '\u706B' },
      { color: COLORS.earth, label: '\u571F' },
    ];
    const spacing = 50;
    const startX = cx - (elements.length - 1) * spacing / 2;

    elements.forEach((elem, i) => {
      const x = startX + i * spacing;
      const g = this.add.graphics();
      g.fillStyle(elem.color, 0.2);
      g.fillCircle(x, y, 12);
      g.lineStyle(0.5, elem.color, 0.4);
      g.strokeCircle(x, y, 12);
      this.add.text(x, y, elem.label, {
        fontSize: '11px', color: `#${elem.color.toString(16).padStart(6, '0')}`,
        fontFamily: FONT_CN, fontStyle: 'bold',
      }).setOrigin(0.5).setAlpha(0.85);

      // Connecting line to next
      if (i < elements.length - 1) {
        const line = this.add.graphics();
        line.lineStyle(0.3, COLORS.panelBorder, 0.2);
        line.lineBetween(x + 14, y, x + spacing - 14, y);
      }
    });
  }

  private createXianxiaButton(x: number, y: number, label: string, isPrimary: boolean, onClick: () => void): void {
    const btnW = isPrimary ? 280 : 220;
    const btnH = isPrimary ? 54 : 44;
    const container = this.add.container(x, y);

    // Outer glow
    const outerGlow = this.add.graphics();
    outerGlow.fillStyle(COLORS.gold, 0.03);
    outerGlow.fillRoundedRect(-btnW / 2 - 8, -btnH / 2 - 8, btnW + 16, btnH + 16, 14);
    outerGlow.fillStyle(COLORS.gold, 0.02);
    outerGlow.fillRoundedRect(-btnW / 2 - 4, -btnH / 2 - 4, btnW + 8, btnH + 8, 10);
    container.add(outerGlow);

    // Button bg
    const bg = this.add.graphics();
    this.drawButtonBg(bg, btnW, btnH, COLORS.panelBg, 0.95, COLORS.panelBorder, 0.7, COLORS.goldBright, 0.25);
    container.add(bg);

    // Corner ornaments - larger and more detailed
    const cornerG = this.add.graphics();
    const cs = 8;
    cornerG.lineStyle(1.5, COLORS.goldBright, 0.5);
    // TL
    cornerG.lineBetween(-btnW / 2, -btnH / 2 + cs, -btnW / 2, -btnH / 2);
    cornerG.lineBetween(-btnW / 2, -btnH / 2, -btnW / 2 + cs, -btnH / 2);
    cornerG.lineBetween(-btnW / 2 + 2, -btnH / 2 + cs - 2, -btnW / 2 + 2, -btnH / 2 + 2);
    cornerG.lineBetween(-btnW / 2 + 2, -btnH / 2 + 2, -btnW / 2 + cs - 2, -btnH / 2 + 2);
    // TR
    cornerG.lineBetween(btnW / 2 - cs, -btnH / 2, btnW / 2, -btnH / 2);
    cornerG.lineBetween(btnW / 2, -btnH / 2, btnW / 2, -btnH / 2 + cs);
    cornerG.lineBetween(btnW / 2 - cs + 2, -btnH / 2 + 2, btnW / 2 - 2, -btnH / 2 + 2);
    cornerG.lineBetween(btnW / 2 - 2, -btnH / 2 + 2, btnW / 2 - 2, -btnH / 2 + cs - 2);
    // BL
    cornerG.lineBetween(-btnW / 2, btnH / 2 - cs, -btnW / 2, btnH / 2);
    cornerG.lineBetween(-btnW / 2, btnH / 2, -btnW / 2 + cs, btnH / 2);
    cornerG.lineBetween(-btnW / 2 + 2, btnH / 2 - cs + 2, -btnW / 2 + 2, btnH / 2 - 2);
    cornerG.lineBetween(-btnW / 2 + 2, btnH / 2 - 2, -btnW / 2 + cs - 2, btnH / 2 - 2);
    // BR
    cornerG.lineBetween(btnW / 2 - cs, btnH / 2, btnW / 2, btnH / 2);
    cornerG.lineBetween(btnW / 2, btnH / 2 - cs, btnW / 2, btnH / 2);
    cornerG.lineBetween(btnW / 2 - cs + 2, btnH / 2 - 2, btnW / 2 - 2, btnH / 2 - 2);
    cornerG.lineBetween(btnW / 2 - 2, btnH / 2 - cs + 2, btnW / 2 - 2, btnH / 2 - 2);
    container.add(cornerG);

    // Label
    const fontSize = isPrimary ? '22px' : '16px';
    const txt = this.add.text(0, 0, label, {
      fontSize, color: '#f0e6d0', fontFamily: FONT_CN, fontStyle: 'bold',
    }).setOrigin(0.5);
    container.add(txt);

    // Subtle arrow indicator for primary
    if (isPrimary) {
      const arrow = this.add.graphics();
      arrow.fillStyle(COLORS.goldBright, 0.3);
      arrow.fillTriangle(btnW / 2 - 20, -4, btnW / 2 - 14, 0, btnW / 2 - 20, 4);
      container.add(arrow);
      this.tweens.add({
        targets: arrow, alpha: { from: 0.3, to: 0.8 },
        duration: 1200, yoyo: true, repeat: -1, ease: 'Sine.inOut',
      });
    }

    // Hit zone
    const zone = this.add.zone(0, 0, btnW, btnH).setInteractive({ useHandCursor: true });
    container.add(zone);

    zone.on('pointerover', () => {
      bg.clear();
      this.drawButtonBg(bg, btnW, btnH, COLORS.inkLight, 0.95, COLORS.goldBright, 0.9, COLORS.goldBright, 0.5);
      txt.setColor('#c9a84c');
      container.setScale(1.02);
    });
    zone.on('pointerout', () => {
      bg.clear();
      this.drawButtonBg(bg, btnW, btnH, COLORS.panelBg, 0.95, COLORS.panelBorder, 0.7, COLORS.goldBright, 0.25);
      txt.setColor('#f0e6d0');
      container.setScale(1.0);
    });
    zone.on('pointerdown', onClick);
  }

  private drawButtonBg(
    bg: Phaser.GameObjects.Graphics, w: number, h: number,
    fill: number, fa: number, stroke: number, sa: number, inner: number, ia: number,
  ): void {
    bg.fillStyle(fill, fa);
    bg.fillRoundedRect(-w / 2, -h / 2, w, h, 6);
    bg.lineStyle(1.5, stroke, sa);
    bg.strokeRoundedRect(-w / 2, -h / 2, w, h, 6);
    bg.lineStyle(0.5, inner, ia);
    bg.strokeRoundedRect(-w / 2 + 3, -h / 2 + 3, w - 6, h - 6, 4);
    // Subtle top highlight
    bg.fillStyle(0xffffff, 0.02);
    bg.fillRoundedRect(-w / 2 + 4, -h / 2 + 1, w - 8, h * 0.35, { tl: 4, tr: 4, bl: 0, br: 0 });
  }

  private createGhostButton(x: number, y: number, label: string, onClick: () => void): void {
    const btnW = 200;
    const btnH = 38;
    const container = this.add.container(x, y);

    const bg = this.add.graphics();
    bg.lineStyle(1, COLORS.panelBorder, 0.35);
    bg.strokeRoundedRect(-btnW / 2, -btnH / 2, btnW, btnH, 5);
    container.add(bg);

    const txt = this.add.text(0, 0, label, {
      fontSize: '14px', color: '#a8b0c0', fontFamily: FONT_CN,
    }).setOrigin(0.5);
    container.add(txt);

    const zone = this.add.zone(0, 0, btnW, btnH).setInteractive({ useHandCursor: true });
    container.add(zone);

    zone.on('pointerover', () => {
      bg.clear();
      bg.lineStyle(1, COLORS.goldBright, 0.5);
      bg.strokeRoundedRect(-btnW / 2, -btnH / 2, btnW, btnH, 5);
      txt.setColor('#c9a84c');
    });
    zone.on('pointerout', () => {
      bg.clear();
      bg.lineStyle(1, COLORS.panelBorder, 0.35);
      bg.strokeRoundedRect(-btnW / 2, -btnH / 2, btnW, btnH, 5);
      txt.setColor('#a8b0c0');
    });
    zone.on('pointerdown', onClick);
  }

  private createClouds(): void {
    for (let i = 0; i < 5; i++) {
      const cloud = this.add.graphics();
      cloud.fillStyle(COLORS.parchment, 0.03 + i * 0.01);
      cloud.fillEllipse(0, 0, 180 + i * 60, 25 + i * 8);
      cloud.fillEllipse(Phaser.Math.Between(-40, 40), Phaser.Math.Between(-5, 5), 120 + i * 40, 20 + i * 5);
      cloud.setPosition(Phaser.Math.Between(0, GAME_WIDTH), GAME_HEIGHT * (0.6 + i * 0.07));
      this.cloudLayers.push(cloud);
    }
  }

  private createMistLayers(): void {
    for (let i = 0; i < 3; i++) {
      const mist = this.add.graphics();
      mist.fillStyle(COLORS.shadowBlue, 0.06);
      mist.fillEllipse(
        Phaser.Math.Between(200, GAME_WIDTH - 200),
        GAME_HEIGHT * (0.7 + i * 0.08),
        Phaser.Math.Between(400, 700),
        Phaser.Math.Between(30, 50),
      );
      this.cloudLayers.push(mist);
    }
  }

  private createFlyingSwords(): void {
    for (let i = 0; i < 3; i++) {
      const sword = this.add.graphics();
      // Sword blade
      sword.fillStyle(COLORS.spiritBlue, 0.5);
      sword.fillTriangle(0, -12, -2, 8, 2, 8);
      // Sword glow trail
      sword.fillStyle(COLORS.spiritBlue, 0.1);
      sword.fillTriangle(-3, 8, 3, 8, 0, 20);
      this.swords.push(sword);
    }
  }

  private createSpiritParticles(): void {
    for (let i = 0; i < 18; i++) this.spawnParticle();
  }

  private spawnParticle(): void {
    const x = Phaser.Math.Between(50, GAME_WIDTH - 50);
    const p = this.add.graphics();
    const color = [COLORS.goldBright, COLORS.spiritBlue, COLORS.jade][Phaser.Math.Between(0, 2)]!;
    const size = Phaser.Math.Between(2, 4);
    p.fillStyle(color, Phaser.Math.FloatBetween(0.1, 0.35));
    p.fillCircle(0, 0, size);
    p.fillStyle(color, 0.04);
    p.fillCircle(0, 0, size * 3);
    p.setPosition(x, GAME_HEIGHT + 10);
    this.tweens.add({
      targets: p, y: -20, x: x + Phaser.Math.Between(-80, 80), alpha: 0,
      duration: Phaser.Math.Between(7000, 14000), ease: 'Power1',
      onComplete: () => { p.destroy(); this.spawnParticle(); },
    });
  }
}
