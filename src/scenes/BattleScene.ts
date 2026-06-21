import Phaser from 'phaser';
import type { CardData, CardInstance } from '../types/Card';
import type { BattleState, EnemyRuntime } from '../types/Battle';
import { SCENE_KEYS, GAME_WIDTH, GAME_HEIGHT, COLORS, FONT_CN, FONT_UI } from '../config/GameConfig';
import { CARDS, getStarterDeck } from '../data/Cards';
import { getRandomEnemy } from '../data/Monsters';
import { ComboResolver } from '../systems/ComboResolver';
import { Logger } from '../utils/Logger';
import { BATTLE_REWARDS, XP_FORMULA } from '../data/DungeonData';
import { loadMetaSave, saveMetaSave, getUpgradeValue } from '../systems/MetaProgression';
import { AudioManager } from '../systems/AudioManager';

interface CardUI {
  instance: CardInstance;
  container: Phaser.GameObjects.Container;
  bg: Phaser.GameObjects.Image;
  glowOverlay: Phaser.GameObjects.Graphics;
  comboBadge?: Phaser.GameObjects.Text;
  nameText: Phaser.GameObjects.Text;
  costText: Phaser.GameObjects.Text;
  damageText: Phaser.GameObjects.Text;
}

export class BattleScene extends Phaser.Scene {
  private state!: BattleState;
  private comboResolver = new ComboResolver();
  private enemyGroup!: Phaser.GameObjects.Container;
  private handGroup!: Phaser.GameObjects.Container;
  private manaText!: Phaser.GameObjects.Text;
  private turnText!: Phaser.GameObjects.Text;
  private hpText!: Phaser.GameObjects.Text;
  private shieldText!: Phaser.GameObjects.Text;
  private comboText!: Phaser.GameObjects.Text;
  private deckText!: Phaser.GameObjects.Text;
  private cardUIs: CardUI[] = [];
  private enemyUIs: Array<{ container: Phaser.GameObjects.Container; hpBar: Phaser.GameObjects.Graphics; enemy: EnemyRuntime }> = [];

  // Progression data
  private playerGold: number = 0;
  private playerXp: number = 0;
  private playerXpToNext: number = 35;
  private playerLevel: number = 1;
  private enemyLevel: number = 1;
  private isBoss: boolean = false;

  // Meta bonuses
  private metaDamageBonus: number = 0;
  private metaHealBonus: number = 0;
  private metaGoldBonus: number = 0;
  private metaStartDraw: number = 0;

  constructor(key: string) { super({ key }); }

  init(data?: {
    playerHp?: number; playerMaxHp?: number; enemyLevel?: number;
    gold?: number; xp?: number; xpToNext?: number; playerLevel?: number;
    isBoss?: boolean; playerDeck?: CardData[];
  }): void {
    const metaSave = loadMetaSave();
    const bonusHp = getUpgradeValue(metaSave, 'max_hp');
    const bonusShield = getUpgradeValue(metaSave, 'start_shield');
    const bonusMana = getUpgradeValue(metaSave, 'start_mana');
    this.metaDamageBonus = getUpgradeValue(metaSave, 'damage_bonus');
    this.metaHealBonus = getUpgradeValue(metaSave, 'heal_bonus');
    this.metaGoldBonus = getUpgradeValue(metaSave, 'gold_bonus');
    this.metaStartDraw = getUpgradeValue(metaSave, 'start_draw');

    const playerMaxHp = (data?.playerMaxHp ?? 80) + bonusHp;
    const playerHp = Math.min(data?.playerHp ?? 80, playerMaxHp);
    this.enemyLevel = data?.enemyLevel ?? 1;
    this.isBoss = data?.isBoss ?? false;
    this.playerGold = data?.gold ?? 0;
    this.playerXp = data?.xp ?? 0;
    this.playerXpToNext = data?.xpToNext ?? (XP_FORMULA.base + XP_FORMULA.scaling);
    this.playerLevel = data?.playerLevel ?? 1;

    const enemy = getRandomEnemy(this.enemyLevel);
    let deckCards: CardData[];
    if (data?.playerDeck && data.playerDeck.length > 0) {
      deckCards = data.playerDeck.map((c) => ({ ...c }));
    } else {
      deckCards = getStarterDeck().map((c) => ({ ...c }));
    }
    for (let i = deckCards.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deckCards[i], deckCards[j]] = [deckCards[j], deckCards[i]];
    }
    const baseMana = 3 + bonusMana;
    this.state = {
      phase: 'player_turn', playerHp, playerMaxHp, playerShield: bonusShield,
      mana: baseMana, manaMax: baseMana, turn: 1, hand: [], deck: deckCards, discard: [],
      enemies: [{ ...enemy, currentHp: enemy.hp, isDead: false, poisonStacks: 0, weakened: false }], comboChain: [],
    };
    this.comboResolver = new ComboResolver();
  }

  create(): void {
    if (this.textures.exists('battle_bg')) {
      this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'battle_bg').setOrigin(0.5);
    }
    this.drawBattleField();
    this.drawBattleDecorations();
    this.createAmbientParticles();
    this.enemyGroup = this.add.container(0, 0);
    this.renderEnemies();
    this.renderInfoPanel();
    this.handGroup = this.add.container(0, 0);
    this.drawCards(5);
    this.renderHand();
    this.createEndTurnButton();
    this.cameras.main.fadeIn(500, 10, 12, 18);
    AudioManager.playBGM('battle');
    Logger.info('Battle start!', this.state.enemies.map((e) => e.name));
  }

  update(_time: number, _delta: number): void {
    this.updateComboHighlights();
  }

  private updateComboHighlights(): void {
    const elemColors: Record<string, number> = {
      gold: COLORS.gold, wood: COLORS.wood, water: COLORS.water, fire: COLORS.fire, earth: COLORS.earth,
    };
    // Combo type visual configs
    const comboStyles: Record<string, { glowColor: number; borderColor: number; badgeText: string; badgeBg: number }> = {
      generative: { glowColor: 0xd4a030, borderColor: 0xf0c848, badgeText: '\u751F', badgeBg: 0xc89020 },
      restrictive: { glowColor: 0xd03030, borderColor: 0xff4848, badgeText: '\u514B', badgeBg: 0xb02828 },
      special: { glowColor: 0x9050d0, borderColor: 0xb070f0, badgeText: '\u7279', badgeBg: 0x7040a0 },
    };
    for (const cu of this.cardUIs) {
      const comboRule = this.comboResolver.wouldComboRule(cu.instance.element);
      const willCombo = !!comboRule;
      if (willCombo && this.state.phase === 'player_turn' && cu.instance.cost <= this.state.mana) {
        const style = comboStyles[comboRule.comboType] ?? comboStyles.generative;
        const elemGlow = elemColors[cu.instance.element] ?? COLORS.goldBright;
        const pulse = Math.sin(this.time.now * (comboRule.comboType === 'restrictive' ? 0.008 : 0.005)) * 0.5 + 0.5;
        cu.glowOverlay.clear();

        if (comboRule.comboType === 'restrictive') {
          // 相克: Sharp red border with aggressive pulsing
          cu.glowOverlay.fillStyle(style.glowColor, 0.05 + pulse * 0.06);
          cu.glowOverlay.fillRoundedRect(-54, -76, 108, 152, 10);
          // Thick sharp red border
          cu.glowOverlay.lineStyle(3.5, style.borderColor, 0.7 + pulse * 0.3);
          cu.glowOverlay.strokeRoundedRect(-50, -72, 100, 144, 4); // smaller radius = sharper
          // Inner red accent
          cu.glowOverlay.lineStyle(1.5, style.glowColor, 0.4 + pulse * 0.4);
          cu.glowOverlay.strokeRoundedRect(-47, -69, 94, 138, 3);
          // Fill glow
          cu.glowOverlay.fillStyle(style.glowColor, 0.08 + pulse * 0.08);
          cu.glowOverlay.fillRoundedRect(-48, -70, 96, 140, 4);
        } else if (comboRule.comboType === 'special') {
          // 特殊: Purple with sparkle effect
          cu.glowOverlay.fillStyle(style.glowColor, 0.06 + pulse * 0.05);
          cu.glowOverlay.fillRoundedRect(-54, -76, 108, 152, 10);
          cu.glowOverlay.lineStyle(3, style.borderColor, 0.6 + pulse * 0.4);
          cu.glowOverlay.strokeRoundedRect(-50, -72, 100, 144, 7);
          cu.glowOverlay.lineStyle(1, COLORS.goldBright, 0.3 + pulse * 0.3);
          cu.glowOverlay.strokeRoundedRect(-47, -69, 94, 138, 5);
          cu.glowOverlay.fillStyle(style.glowColor, 0.06 + pulse * 0.06);
          cu.glowOverlay.fillRoundedRect(-48, -70, 96, 140, 6);
        } else {
          // 相生: Warm golden glow, soft and flowing
          cu.glowOverlay.fillStyle(elemGlow, 0.04 + pulse * 0.04);
          cu.glowOverlay.fillRoundedRect(-54, -76, 108, 152, 10);
          // Thick warm border
          cu.glowOverlay.lineStyle(3, style.borderColor, 0.5 + pulse * 0.4);
          cu.glowOverlay.strokeRoundedRect(-50, -72, 100, 144, 8); // larger radius = rounder
          // Inner gold accent border
          cu.glowOverlay.lineStyle(1, style.glowColor, 0.3 + pulse * 0.3);
          cu.glowOverlay.strokeRoundedRect(-47, -69, 94, 138, 6);
          // Fill glow
          cu.glowOverlay.fillStyle(style.glowColor, 0.05 + pulse * 0.05);
          cu.glowOverlay.fillRoundedRect(-48, -70, 96, 140, 7);
        }

        // Badge background
        cu.glowOverlay.fillStyle(style.badgeBg, 0.9);
        cu.glowOverlay.fillRoundedRect(-18, -78, 36, 16, 4);
        cu.glowOverlay.setVisible(true);

        // Badge text (update or create)
        if (!cu.comboBadge) {
          cu.comboBadge = this.add.text(0, -70, style.badgeText, {
            fontSize: '11px', color: '#ffffff', fontFamily: FONT_CN, fontStyle: 'bold',
          }).setOrigin(0.5);
          cu.container.add(cu.comboBadge);
        }
        cu.comboBadge.setText(style.badgeText);
        cu.comboBadge.setVisible(true);
        cu.comboBadge.setAlpha(0.7 + pulse * 0.3);
      } else {
        cu.glowOverlay.setVisible(false);
        if (cu.comboBadge) cu.comboBadge.setVisible(false);
        cu.container.setData('comboLifted', false);
      }
    }
  }

  private drawBattleField(): void {
    const g = this.add.graphics();
    g.fillStyle(COLORS.cinnabar, 0.03);
    g.fillEllipse(GAME_WIDTH / 2, 130, 350, 80);
    g.lineStyle(0.5, COLORS.cinnabar, 0.08);
    g.strokeEllipse(GAME_WIDTH / 2, 130, 350, 80);
    g.fillStyle(COLORS.jade, 0.02);
    g.fillEllipse(GAME_WIDTH / 2, GAME_HEIGHT - 100, 500, 120);
  }

  private drawBattleDecorations(): void {
    const g = this.add.graphics();
    g.lineStyle(1, COLORS.panelBorder, 0.25);
    g.lineBetween(60, 220, GAME_WIDTH - 60, 220);
    g.lineStyle(0.3, COLORS.goldBright, 0.1);
    g.lineBetween(80, 218, GAME_WIDTH - 80, 218);
    g.lineStyle(1, COLORS.panelBorder, 0.15);
    g.lineBetween(40, 465, GAME_WIDTH - 40, 465);
    const corners = [[40, 30], [GAME_WIDTH - 40, 30], [40, GAME_HEIGHT - 30], [GAME_WIDTH - 40, GAME_HEIGHT - 30]];
    for (const [x, y] of corners) {
      g.fillStyle(COLORS.panelBorder, 0.12);
      g.fillCircle(x, y, 6);
      g.lineStyle(0.8, COLORS.goldDark, 0.2);
      g.strokeCircle(x, y, 10);
    }
  }

  private createAmbientParticles(): void {
    for (let i = 0; i < 8; i++) this.spawnBattleParticle();
  }

  private spawnBattleParticle(): void {
    const p = this.add.graphics();
    p.fillStyle(COLORS.goldBright, Phaser.Math.FloatBetween(0.05, 0.15));
    p.fillCircle(0, 0, Phaser.Math.Between(1, 3));
    p.setPosition(Phaser.Math.Between(100, GAME_WIDTH - 100), GAME_HEIGHT + 10);
    this.tweens.add({
      targets: p, y: -10, x: p.x + Phaser.Math.Between(-40, 40), alpha: 0,
      duration: Phaser.Math.Between(5000, 10000), ease: 'Power1',
      onComplete: () => { p.destroy(); this.spawnBattleParticle(); },
    });
  }

  private renderEnemies(): void {
    this.enemyGroup.removeAll(true);
    this.enemyUIs = [];
    const startX = GAME_WIDTH / 2 - (this.state.enemies.length - 1) * 80;
    this.state.enemies.forEach((enemy, i) => {
      const x = startX + i * 160;
      const y = 110;
      const container = this.add.container(x, y);
      if (!enemy.isDead) {
        const mc = this.add.graphics();
        mc.lineStyle(1.5, COLORS.cinnabar, 0.25); mc.strokeCircle(0, 22, 38);
        mc.lineStyle(0.8, COLORS.goldDark, 0.15); mc.strokeCircle(0, 22, 30);
        mc.lineStyle(0.4, COLORS.cinnabar, 0.1);
        mc.lineBetween(-18, 22, 18, 22); mc.lineBetween(0, 4, 0, 40);
        for (let d = 0; d < 4; d++) {
          const angle = (d / 4) * Math.PI * 2;
          mc.fillStyle(COLORS.cinnabar, 0.2);
          mc.fillCircle(Math.cos(angle) * 38, 22 + Math.sin(angle) * 38, 2);
        }
        container.add(mc);
        this.tweens.add({ targets: container, y: y - 3, duration: 1500 + i * 200, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      }
      container.add(this.add.text(0, -10, enemy.emoji, { fontSize: '52px' }).setOrigin(0.5));
      const nameBg = this.add.graphics();
      nameBg.fillStyle(COLORS.deepInk, 0.75); nameBg.fillRoundedRect(-44, 30, 88, 22, 4);
      nameBg.lineStyle(0.5, COLORS.panelBorder, 0.3); nameBg.strokeRoundedRect(-44, 30, 88, 22, 4);
      container.add(nameBg);
      container.add(this.add.text(0, 41, enemy.name, { fontSize: '12px', color: '#f0e6d0', fontFamily: FONT_CN }).setOrigin(0.5));
      const hpBar = this.add.graphics();
      this.drawHpBar(hpBar, -40, 58, 80, 10, enemy.currentHp, enemy.hp);
      container.add(hpBar);
      container.add(this.add.text(0, 78, `${enemy.currentHp} / ${enemy.hp}`, { fontSize: '10px', color: '#7a8090', fontFamily: FONT_UI }).setOrigin(0.5));
      // Status effects
      if (!enemy.isDead) {
        let statusX = -30;
        if (enemy.poisonStacks > 0) {
          const pBg = this.add.graphics();
          pBg.fillStyle(COLORS.wood, 0.2); pBg.fillRoundedRect(statusX - 2, 88, 34, 14, 3);
          container.add(pBg);
          container.add(this.add.text(statusX + 15, 95, `\u2620${enemy.poisonStacks}`, {
            fontSize: '9px', color: '#4a9a5a', fontFamily: FONT_UI, fontStyle: 'bold',
          }).setOrigin(0.5));
          statusX += 38;
        }
        if (enemy.weakened) {
          const wBg = this.add.graphics();
          wBg.fillStyle(COLORS.water, 0.2); wBg.fillRoundedRect(statusX - 2, 88, 38, 14, 3);
          container.add(wBg);
          container.add(this.add.text(statusX + 17, 95, `\u2193\u524A`, {
            fontSize: '9px', color: '#5a8ac0', fontFamily: FONT_UI, fontStyle: 'bold',
          }).setOrigin(0.5));
        }
      }
      if (enemy.isDead) { container.setAlpha(0.2); this.tweens.add({ targets: container, angle: 15, duration: 300 }); }
      this.enemyGroup.add(container);
      this.enemyUIs.push({ container, hpBar, enemy });
    });
  }

  private drawHpBar(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, cur: number, max: number): void {
    g.clear();
    g.lineStyle(1, COLORS.panelBorder, 0.6); g.strokeRoundedRect(x - 1, y - 1, w + 2, h + 2, 3);
    g.fillStyle(COLORS.deepInk, 0.9); g.fillRoundedRect(x, y, w, h, 2);
    const ratio = Math.max(0, cur / max);
    const color = ratio > 0.5 ? COLORS.hpGreen : ratio > 0.25 ? COLORS.hpYellow : COLORS.hpRed;
    if (ratio > 0) {
      g.fillStyle(color, 0.8); g.fillRoundedRect(x + 1, y + 1, (w - 2) * ratio, h - 2, 2);
      g.fillStyle(0xffffff, 0.08); g.fillRect(x + 1, y + 1, (w - 2) * ratio, (h - 2) * 0.4);
    }
  }

  private renderInfoPanel(): void {
    const px = 24, py = 235, pw = 250, ph = 120;
    const panel = this.add.graphics();
    panel.fillStyle(COLORS.panelBg, 0.92); panel.fillRoundedRect(px, py, pw, ph, 8);
    panel.lineStyle(1.2, COLORS.panelBorder, 0.5); panel.strokeRoundedRect(px, py, pw, ph, 8);
    panel.lineStyle(0.4, COLORS.goldDark, 0.2); panel.strokeRoundedRect(px + 3, py + 3, pw - 6, ph - 6, 6);
    panel.fillStyle(COLORS.panelBorder, 0.25); panel.fillRoundedRect(px, py, pw, 26, { tl: 8, tr: 8, bl: 0, br: 0 });
    this.add.text(px + 14, py + 6, '\u4FEE\u58EB\u72B6\u6001', { fontSize: '12px', color: '#c9a84c', fontFamily: FONT_CN, fontStyle: 'bold' });

    this.hpText = this.add.text(px + 16, py + 34, '', { fontSize: '14px', color: '#f0e6d0', fontFamily: FONT_UI });
    this.shieldText = this.add.text(px + 16, py + 58, '', { fontSize: '13px', color: '#6aad8e', fontFamily: FONT_UI });
    this.manaText = this.add.text(px + 16, py + 82, '', { fontSize: '14px', color: '#c9a84c', fontFamily: FONT_UI, fontStyle: 'bold' });

    // Right panel - turn + deck info
    const rpx = GAME_WIDTH - 180, rpy = py;
    const rp = this.add.graphics();
    rp.fillStyle(COLORS.panelBg, 0.92); rp.fillRoundedRect(rpx, rpy, 156, 62, 8);
    rp.lineStyle(1.2, COLORS.panelBorder, 0.5); rp.strokeRoundedRect(rpx, rpy, 156, 62, 8);
    rp.lineStyle(0.4, COLORS.goldDark, 0.2); rp.strokeRoundedRect(rpx + 3, rpy + 3, 150, 56, 6);
    rp.fillStyle(COLORS.panelBorder, 0.25); rp.fillRoundedRect(rpx, rpy, 156, 22, { tl: 8, tr: 8, bl: 0, br: 0 });
    this.add.text(rpx + 12, rpy + 4, '\u6218\u5C40', { fontSize: '11px', color: '#c9a84c', fontFamily: FONT_CN, fontStyle: 'bold' });
    this.turnText = this.add.text(rpx + 78, rpy + 32, '', { fontSize: '15px', color: '#b8c8d8', fontFamily: FONT_CN, fontStyle: 'bold' }).setOrigin(0.5);
    this.deckText = this.add.text(rpx + 78, rpy + 50, '', { fontSize: '10px', color: '#9aa0b0', fontFamily: FONT_UI }).setOrigin(0.5);

    this.comboText = this.add.text(GAME_WIDTH / 2, 310, '', {
      fontSize: '22px', color: '#c9a84c', fontFamily: FONT_CN, fontStyle: 'bold', stroke: '#0a0c12', strokeThickness: 4,
    }).setOrigin(0.5);
    this.updateInfoPanel();
  }

  private updateInfoPanel(): void {
    this.hpText.setText(`\u2665 \u6C14\u8840  ${this.state.playerHp} / ${this.state.playerMaxHp}`);
    this.shieldText.setText(`\u25C8 \u62A4\u4F53  ${this.state.playerShield}`);
    this.manaText.setText(`\u25C6 \u7075\u529B  ${this.state.mana} / ${this.state.manaMax}`);
    this.turnText.setText(`\u7B2C ${this.state.turn} \u56DE\u5408`);
    this.deckText.setText(`\u5361\u7EC4 ${this.state.deck.length} / \u5F03\u724C ${this.state.discard.length}`);
    const chain = this.comboResolver.getChainElements();
    const emoji: Record<string, string> = { gold: '\u91D1', wood: '\u6728', water: '\u6C34', fire: '\u706B', earth: '\u571F' };
    if (chain.length > 0) {
      this.comboText.setText(`\u4E94\u884C\u8FDE\u51FB: ${chain.map((e) => emoji[e] ?? e).join(' \u2192 ')}`);
      this.tweens.add({ targets: this.comboText, scaleX: 1.08, scaleY: 1.08, duration: 150, yoyo: true });
    } else {
      this.comboText.setText('');
    }
  }

  private drawCards(count: number): void {
    for (let i = 0; i < count; i++) {
      if (this.state.deck.length === 0) {
        if (this.state.discard.length === 0) break;
        this.state.deck = this.state.discard.map((c) => ({ ...c }));
        this.state.discard = [];
        for (let j = this.state.deck.length - 1; j > 0; j--) {
          const k = Math.floor(Math.random() * (j + 1));
          [this.state.deck[j], this.state.deck[k]] = [this.state.deck[k], this.state.deck[j]];
        }
      }
      const card = this.state.deck.pop()!;
      this.state.hand.push({ ...card, instanceId: `${card.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}` });
    }
  }

  private renderHand(): void {
    for (const cu of this.cardUIs) cu.container.destroy();
    this.cardUIs = [];
    const handY = GAME_HEIGHT - 95;
    const cardW = 96, gap = 8;
    const totalW = this.state.hand.length * (cardW + gap) - gap;
    const startX = (GAME_WIDTH - totalW) / 2;

    this.state.hand.forEach((card, i) => {
      const x = startX + i * (cardW + gap) + cardW / 2;
      const container = this.add.container(x, handY);
      const bg = this.add.image(0, 0, `card_${card.element}`).setOrigin(0.5);
      container.add(bg);

      // Combo glow overlay
      const glowOverlay = this.add.graphics();
      glowOverlay.setVisible(false);
      container.add(glowOverlay);

      // Element symbol
      const elemSym: Record<string, string> = { gold: '\u91D1', wood: '\u6728', water: '\u6C34', fire: '\u706B', earth: '\u571F' };
      const symColor: Record<string, number> = { gold: COLORS.gold, wood: COLORS.wood, water: COLORS.water, fire: COLORS.fire, earth: COLORS.earth };
      container.add(this.add.text(0, -18, elemSym[card.element] ?? '', {
        fontSize: '24px', color: `#${(symColor[card.element] ?? 0xffffff).toString(16).padStart(6, '0')}`,
        fontFamily: FONT_CN, fontStyle: 'bold',
      }).setOrigin(0.5).setAlpha(0.35));

      // Cost orb
      const cc = this.add.graphics();
      cc.fillStyle(COLORS.deepInk, 0.9); cc.fillCircle(-34, -52, 14);
      cc.lineStyle(1.5, COLORS.goldBright, 0.5); cc.strokeCircle(-34, -52, 14);
      cc.fillStyle(COLORS.goldBright, 0.08); cc.fillCircle(-34, -52, 14);
      container.add(cc);
      container.add(this.add.text(-34, -52, `${card.cost}`, {
        fontSize: '16px', color: '#c9a84c', fontFamily: FONT_CN, fontStyle: 'bold',
      }).setOrigin(0.5));

      // Tier indicator
      const tier = card.tier ?? 1;
      if (tier > 1) {
        container.add(this.add.text(34, -52, `+${tier - 1}`, {
          fontSize: '11px', color: '#e8c36a', fontFamily: FONT_UI, fontStyle: 'bold',
        }).setOrigin(0.5));
      }

      container.add(this.add.text(0, 24, card.name, { fontSize: '12px', color: '#f0e6d0', fontFamily: FONT_CN, fontStyle: 'bold' }).setOrigin(0.5));

      let eff = '';
      if (card.damage > 0) eff += `\u65A9${card.damage} `;
      if (card.defense) eff += `\u76FE${card.defense} `;
      if (card.heal && card.heal > 0) eff += `\u6108${card.heal} `;
      if (card.heal && card.heal < 0) eff += `\u81EA\u4F24${Math.abs(card.heal)} `;
      // Effect label
      const effectLabels: Record<string, string> = {
        drawCard: '\u62BD\u724C', drawTwo: '\u62BD2\u724C', extraMana: '+\u7075\u529B',
        poison: '\u6BD2', lifesteal: '\u5438\u8840', piercing: '\u7A7F\u900F',
        weaken: '\u524A\u5F31', shieldAll: '\u62A4\u76FE', doubleStrike: '\u53CC\u51FB',
      };
      if (card.effect && effectLabels[card.effect]) eff += effectLabels[card.effect];
      const dmgTxt = this.add.text(0, 44, eff, { fontSize: '11px', color: '#c9a84c', fontFamily: FONT_UI }).setOrigin(0.5);
      container.add(dmgTxt);

      // Unplayable dim overlay
      if (card.cost > this.state.mana || this.state.phase !== 'player_turn') {
        const dim = this.add.graphics();
        dim.fillStyle(0x000000, 0.4);
        dim.fillRoundedRect(-48, -70, 96, 140, 6);
        container.add(dim);
      }

      container.setSize(cardW, 140);
      container.setInteractive({ useHandCursor: true });
      const baseY = handY;
      container.on('pointerover', () => { container.y = baseY - 28; container.setScale(1.14); bg.setTint(COLORS.goldBright); });
      container.on('pointerout', () => { container.y = baseY; container.setScale(1.0); bg.clearTint(); });
      container.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        if (pointer.rightButtonDown()) { this.showCardDetail(card); return; }
        this.playCard(i);
      });
      this.handGroup.add(container);
      this.cardUIs.push({ instance: card, container, bg, glowOverlay, nameText: container.getAt(3) as Phaser.GameObjects.Text, costText: container.getAt(4) as Phaser.GameObjects.Text, damageText: dmgTxt });
    });
  }

  private createEndTurnButton(): void {
    const x = GAME_WIDTH - 105, y = GAME_HEIGHT - 52, btnW = 155, btnH = 44;
    const container = this.add.container(x, y);
    const glow = this.add.graphics();
    glow.fillStyle(COLORS.cinnabar, 0.06);
    glow.fillRoundedRect(-btnW / 2 - 4, -btnH / 2 - 4, btnW + 8, btnH + 8, 10);
    container.add(glow);
    const bg = this.add.graphics();
    bg.fillStyle(COLORS.cinnabar, 0.75); bg.fillRoundedRect(-btnW / 2, -btnH / 2, btnW, btnH, 6);
    bg.lineStyle(1.2, COLORS.goldBright, 0.35); bg.strokeRoundedRect(-btnW / 2, -btnH / 2, btnW, btnH, 6);
    bg.lineStyle(0.4, COLORS.goldBright, 0.15); bg.strokeRoundedRect(-btnW / 2 + 3, -btnH / 2 + 3, btnW - 6, btnH - 6, 4);
    container.add(bg);
    const txt = this.add.text(0, 0, '\u6536 \u62DB', { fontSize: '18px', color: '#f0e6d0', fontFamily: FONT_CN, fontStyle: 'bold' }).setOrigin(0.5);
    container.add(txt);
    const zone = this.add.zone(0, 0, btnW, btnH).setInteractive({ useHandCursor: true });
    container.add(zone);
    zone.on('pointerover', () => { bg.setAlpha(1); txt.setColor('#ffffff'); container.setScale(1.03); });
    zone.on('pointerout', () => { bg.setAlpha(0.85); txt.setColor('#f0e6d0'); container.setScale(1.0); });
    zone.on('pointerdown', () => this.endPlayerTurn());
  }

  private playCard(idx: number): void {
    if (this.state.phase !== 'player_turn') return;
    const card = this.state.hand[idx];
    if (!card) return;
    if (this.state.mana < card.cost) {
      this.showFloatingText(GAME_WIDTH / 2, GAME_HEIGHT - 180, '\u7075\u529B\u4E0D\u8DB3!', COLORS.cinnabar);
      this.cameras.main.shake(100, 0.003);
      return;
    }
    this.state.mana -= card.cost;
    this.state.hand.splice(idx, 1);
    this.comboResolver.addCard(card);
    const result = this.comboResolver.resolve();
    AudioManager.playCard();
    let dmg = result.totalDamage + this.metaDamageBonus;

    // doubleStrike effect
    if (card.effect === 'doubleStrike') dmg *= (card.effectValue ?? 2);

    this.applyCardEffect(card, dmg);

    if (result.triggered) {
      const comboType = result.rule?.comboType ?? 'special';
      this.showComboEffect(result.message, result.rule?.effectColor ?? COLORS.gold);
      AudioManager.playCombo(comboType === 'generative');
      // Generative (相生): restore HP and mana
      if (comboType === 'generative') {
        const healAmt = Math.floor(dmg * 0.25) + 3;
        const manaAmt = 1;
        this.state.playerHp = Math.min(this.state.playerMaxHp, this.state.playerHp + healAmt);
        this.state.mana = Math.min(this.state.manaMax, this.state.mana + manaAmt);
        this.showFloatingText(150, 300, `+${healAmt} HP`, COLORS.wood);
        this.showFloatingText(200, 320, `+${manaAmt} \u7075\u529B`, COLORS.manaBlue);
      }
    } else if (dmg > 0) {
      const target = this.getFirstAliveEnemy();
      if (target) {
        const ei = this.state.enemies.indexOf(target);
        const tx = GAME_WIDTH / 2 - (this.state.enemies.length - 1) * 80 + ei * 160;
        this.showFloatingText(tx, 60, `-${dmg}`, COLORS.cinnabar);
        this.showEnemyHitEffect(ei);
      }
    }
    if (card.defense) { this.state.playerShield += card.defense; this.showFloatingText(150, 280, `+${card.defense} \u62A4\u4F53`, COLORS.jade); }
    if (card.heal) {
      const healAmt = card.heal + (card.heal > 0 ? this.metaHealBonus : 0);
      if (healAmt > 0) {
        this.state.playerHp = Math.min(this.state.playerMaxHp, this.state.playerHp + healAmt);
        this.showFloatingText(150, 260, `+${healAmt} \u56DE\u6625`, COLORS.wood);
      } else {
        this.state.playerHp = Math.max(1, this.state.playerHp + healAmt);
        this.showFloatingText(150, 260, `${healAmt} \u81EA\u4F24`, COLORS.cinnabar);
      }
    }

    // Special effects
    if (card.effect === 'drawCard') { this.drawCards(card.effectValue ?? 1); this.showFloatingText(GAME_WIDTH / 2, GAME_HEIGHT - 200, `\u62BD${card.effectValue ?? 1}\u724C`, COLORS.spiritBlue); }
    if (card.effect === 'drawTwo') { this.drawCards(card.effectValue ?? 2); this.showFloatingText(GAME_WIDTH / 2, GAME_HEIGHT - 200, `\u62BD${card.effectValue ?? 2}\u724C`, COLORS.spiritBlue); }
    if (card.effect === 'extraMana') { this.state.mana += (card.effectValue ?? 1); this.showFloatingText(GAME_WIDTH / 2, GAME_HEIGHT - 200, `+${card.effectValue ?? 1}\u7075\u529B`, COLORS.manaBlue); }
    if (card.effect === 'lifesteal' && dmg > 0) {
      const steal = Math.floor(dmg * 0.5);
      this.state.playerHp = Math.min(this.state.playerMaxHp, this.state.playerHp + steal);
      this.showFloatingText(150, 240, `+${steal} \u5438\u8840`, COLORS.crimson);
    }

    this.state.discard.push(card);
    this.renderEnemies(); this.renderHand(); this.updateInfoPanel(); this.checkBattleEnd();
  }

  private showEnemyHitEffect(enemyIdx: number): void {
    const ui = this.enemyUIs[enemyIdx];
    if (!ui) return;
    this.tweens.add({ targets: ui.container, alpha: 0.4, duration: 80, yoyo: true, repeat: 2, ease: 'Linear' });
    const ex = GAME_WIDTH / 2 - (this.state.enemies.length - 1) * 80 + enemyIdx * 160;
    for (let i = 0; i < 8; i++) {
      const p = this.add.graphics();
      p.fillStyle(COLORS.cinnabar, 0.8); p.fillCircle(0, 0, Phaser.Math.Between(1, 3));
      p.setPosition(ex + Phaser.Math.Between(-20, 20), 110 + Phaser.Math.Between(-20, 20));
      this.tweens.add({
        targets: p, alpha: 0, scaleX: 2, scaleY: 2,
        y: p.y - Phaser.Math.Between(20, 60), x: p.x + Phaser.Math.Between(-30, 30),
        duration: 400, ease: 'Power2', onComplete: () => p.destroy(),
      });
    }
  }

  private applyCardEffect(card: CardInstance, dmg: number): void {
    const targets = card.targetType === 'all' ? this.state.enemies.filter((e) => !e.isDead) : [this.getFirstAliveEnemy()].filter(Boolean);
    const isPiercing = card.effect === 'piercing';
    for (const t of targets) {
      if (!t || t.isDead) continue;
      const d = isPiercing ? dmg : Math.max(0, dmg - t.defense);
      t.currentHp -= d;
      // Apply status effects
      if (card.effect === 'poison') {
        t.poisonStacks += (card.effectValue ?? 3);
        this.showFloatingText(GAME_WIDTH / 2, 40, `\u6BD2 ${t.poisonStacks}`, COLORS.wood);
      }
      if (card.effect === 'weaken') {
        t.weakened = true;
        this.showFloatingText(GAME_WIDTH / 2, 40, `\u524A\u5F31!`, COLORS.water);
      }
      if (t.currentHp <= 0) { t.currentHp = 0; t.isDead = true; }
    }
  }

  private getFirstAliveEnemy(): EnemyRuntime | undefined { return this.state.enemies.find((e) => !e.isDead); }

  private endPlayerTurn(): void {
    if (this.state.phase !== 'player_turn') return;
    this.state.phase = 'enemy_turn';
    this.comboResolver.resetChain();
    this.updateInfoPanel();
    this.time.delayedCall(500, () => this.enemyTurn());
  }

  private enemyTurn(): void {
    // Process poison ticks
    for (const enemy of this.state.enemies) {
      if (enemy.isDead) continue;
      if (enemy.poisonStacks > 0) {
        const poisonDmg = enemy.poisonStacks;
        enemy.currentHp -= poisonDmg;
        enemy.poisonStacks = Math.max(0, enemy.poisonStacks - 1);
        const ei = this.state.enemies.indexOf(enemy);
        const tx = GAME_WIDTH / 2 - (this.state.enemies.length - 1) * 80 + ei * 160;
        this.showFloatingText(tx, 80, `\u6BD2 -${poisonDmg}`, COLORS.wood);
        if (enemy.currentHp <= 0) { enemy.currentHp = 0; enemy.isDead = true; this.renderEnemies(); }
      }
    }
    if (this.state.enemies.every((e) => e.isDead)) { this.state.phase = 'victory'; this.time.delayedCall(400, () => this.showResult()); return; }

    for (const enemy of this.state.enemies) {
      if (enemy.isDead) continue;
      const roll = Math.random();
      let cum = 0;
      let skill = enemy.skills[0];
      for (const s of enemy.skills) { cum += s.chance; if (roll <= cum) { skill = s; break; } }
      let dmg = skill.damage;
      // Weaken reduces attack by 50%
      if (enemy.weakened) { dmg = Math.floor(dmg * 0.5); enemy.weakened = false; }
      if (this.state.playerShield > 0) { const abs = Math.min(this.state.playerShield, dmg); this.state.playerShield -= abs; dmg -= abs; }
      this.state.playerHp -= dmg;
      this.showFloatingText(GAME_WIDTH / 2, 290, `${enemy.name}\u00B7${skill.name} -${skill.damage}`, COLORS.cinnabar);
      AudioManager.playHit();
      this.cameras.main.shake(250, 0.006);
      const flash = this.add.graphics();
      flash.fillStyle(COLORS.cinnabar, 0.08); flash.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
      this.tweens.add({ targets: flash, alpha: 0, duration: 300, onComplete: () => flash.destroy() });
      if (this.state.playerHp <= 0) { this.state.playerHp = 0; this.state.phase = 'defeat'; this.updateInfoPanel(); this.checkBattleEnd(); return; }
    }
    this.time.delayedCall(800, () => this.startNewTurn());
  }

  private startNewTurn(): void {
    this.state.turn++; this.state.mana = this.state.manaMax; this.state.phase = 'player_turn';
    this.drawCards(3 + (this.state.turn === 2 ? this.metaStartDraw : 0));
    if (this.state.hand.length > 7) this.state.hand = this.state.hand.slice(0, 7);
    this.renderHand(); this.updateInfoPanel();
    this.showFloatingText(GAME_WIDTH / 2, GAME_HEIGHT / 2, `\u7B2C ${this.state.turn} \u56DE\u5408`, COLORS.goldBright);
  }

  private checkBattleEnd(): void {
    if (this.state.enemies.every((e) => e.isDead)) {
      this.state.phase = 'victory';
      this.time.delayedCall(400, () => this.showResult());
    } else if (this.state.playerHp <= 0) {
      this.state.phase = 'defeat';
      this.time.delayedCall(400, () => this.showResult());
    }
  }

  private calculateRewards(): { xp: number; gold: number } {
    const mult = this.isBoss ? BATTLE_REWARDS.bossMultiplier : 1;
    const goldMult = 1 + this.metaGoldBonus;
    return {
      xp: this.enemyLevel * BATTLE_REWARDS.xpPerLevel * mult,
      gold: Math.floor(this.enemyLevel * BATTLE_REWARDS.goldPerLevel * mult * goldMult),
    };
  }

  private showResult(): void {
    const overlay = this.add.graphics();
    overlay.fillStyle(0x000000, 0.8);
    overlay.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    const isV = this.state.phase === 'victory';
    if (isV) AudioManager.playVictory(); else AudioManager.playDefeat();
    const tc = isV ? '#c9a84c' : '#c4463a';
    const title = isV ? '\u80DC' : '\u9668';
    const subtitle = isV ? '\u5996\u9B54\u5DF2\u88AB\u964D\u670D\uFF0C\u9053\u5FC3\u66F4\u575A' : '\u9053\u6D88\u9B54\u957F\uFF0C\u6765\u4E16\u518D\u4FEE';

    // Title
    this.add.text(GAME_WIDTH / 2 + 4, GAME_HEIGHT / 2 - 83, title, { fontSize: '80px', color: '#060810', fontFamily: FONT_CN, fontStyle: '900' }).setOrigin(0.5);
    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 86, title, { fontSize: '80px', color: tc, fontFamily: FONT_CN, fontStyle: '900', stroke: '#1a1510', strokeThickness: 3 }).setOrigin(0.5);
    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 20, subtitle, { fontSize: '16px', color: '#8899aa', fontFamily: FONT_CN }).setOrigin(0.5);

    // Rewards
    if (isV) {
      const rewards = this.calculateRewards();
      this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 10, `\u2728 \u7ECF\u9A8C +${rewards.xp}    \uD83D\uDCB0 \u7075\u77F3 +${rewards.gold}`, {
        fontSize: '18px', color: '#e8c36a', fontFamily: FONT_UI, fontStyle: 'bold',
      }).setOrigin(0.5);
    }

    // DaoYun (meta currency) earned - shown for both victory and defeat
    const daoYunEarned = isV
      ? Math.floor(this.enemyLevel * 5 + (this.isBoss ? 15 : 0))
      : Math.floor(this.enemyLevel * 2);
    if (daoYunEarned > 0) {
      this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + (isV ? 35 : 10), `\u2606 \u9053\u97F5 +${daoYunEarned}`, {
        fontSize: '16px', color: '#a8b8d0', fontFamily: FONT_UI, fontStyle: 'bold',
      }).setOrigin(0.5);
    }

    // Ornamental line
    const line = this.add.graphics();
    const lineY = GAME_HEIGHT / 2 + (isV ? 55 : 35);
    line.lineStyle(1, COLORS.panelBorder, 0.4);
    line.lineBetween(GAME_WIDTH / 2 - 130, lineY, GAME_WIDTH / 2 + 130, lineY);
    line.fillStyle(COLORS.goldDark, 0.4);
    line.fillCircle(GAME_WIDTH / 2, lineY, 3);

    // Continue button
    const bx = GAME_WIDTH / 2, by = lineY + 40;
    const bb = this.add.graphics();
    bb.fillStyle(COLORS.panelBg, 0.92); bb.fillRoundedRect(bx - 110, by - 22, 220, 44, 6);
    bb.lineStyle(1, COLORS.panelBorder, 0.6); bb.strokeRoundedRect(bx - 110, by - 22, 220, 44, 6);
    bb.lineStyle(0.4, COLORS.goldBright, 0.2); bb.strokeRoundedRect(bx - 107, by - 19, 214, 38, 4);
    const btnLabel = isV ? '\u7EE7\u7EED\u4FEE\u884C' : '\u8FD4\u56DE\u5B97\u95E8';
    const btnTxt = this.add.text(bx, by, btnLabel, { fontSize: '16px', color: '#f0e6d0', fontFamily: FONT_CN }).setOrigin(0.5);
    const zone = this.add.zone(bx, by, 220, 44).setInteractive({ useHandCursor: true });
    zone.on('pointerover', () => { btnTxt.setColor('#c9a84c'); });
    zone.on('pointerout', () => { btnTxt.setColor('#f0e6d0'); });
    zone.on('pointerdown', () => {
      // Save daoYun to meta progression
      const metaSave = loadMetaSave();
      metaSave.daoYun += daoYunEarned;
      metaSave.totalRuns++;
      if (isV) metaSave.totalWins++;
      saveMetaSave(metaSave);

      if (isV) {
        this.handleVictoryRewards();
      } else {
        // Defeat: return to main menu
        this.scene.start(SCENE_KEYS.MAIN_MENU);
      }
    });

    // Victory particles
    if (isV) {
      for (let i = 0; i < 20; i++) {
        const p = this.add.graphics();
        p.fillStyle(COLORS.goldBright, 0.6); p.fillCircle(0, 0, Phaser.Math.Between(1, 3));
        p.setPosition(Phaser.Math.Between(200, GAME_WIDTH - 200), GAME_HEIGHT + 10);
        this.tweens.add({
          targets: p, y: Phaser.Math.Between(-20, 100), alpha: 0, x: p.x + Phaser.Math.Between(-60, 60),
          duration: Phaser.Math.Between(2000, 4000), ease: 'Power1', onComplete: () => p.destroy(),
        });
      }
    }
  }

  private handleVictoryRewards(): void {
    const rewards = this.calculateRewards();
    this.playerGold += rewards.gold;
    this.playerXp += rewards.xp;

    // Post-battle healing: recover 10% maxHP
    const healAmt = Math.floor(this.state.playerMaxHp * 0.1);
    this.state.playerHp = Math.min(this.state.playerMaxHp, this.state.playerHp + healAmt);

    // Check level up
    if (this.playerXp >= this.playerXpToNext) {
      this.playerXp -= this.playerXpToNext;
      this.playerLevel++;
      this.playerXpToNext = XP_FORMULA.base + this.playerLevel * XP_FORMULA.scaling;
      this.showLevelUpSelection();
    } else {
      this.returnToDungeon();
    }
  }

  private returnToDungeon(): void {
    this.scene.start(SCENE_KEYS.DUNGEON, {
      returnFromBattle: true, playerHp: this.state.playerHp, playerMaxHp: this.state.playerMaxHp,
      gold: this.playerGold, xp: this.playerXp, xpToNext: this.playerXpToNext, playerLevel: this.playerLevel,
      playerDeck: this.state.deck.concat(this.state.discard),
      isBossBattle: this.isBoss,
    });
  }

  private showLevelUpSelection(): void {
    // CRITICAL: Save hand cards back to discard before clearing UI
    for (const card of this.state.hand) {
      this.state.discard.push(card);
    }
    this.state.hand = [];

    // Clear result overlay
    this.children.removeAll(true);
    AudioManager.playLevelUp();

    const overlay = this.add.graphics();
    overlay.fillStyle(0x000000, 0.9);
    overlay.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Level up title
    this.add.text(GAME_WIDTH / 2 + 2, 82, '\u5883\u754C\u7A81\u7834!', {
      fontSize: '38px', color: '#060810', fontFamily: FONT_CN, fontStyle: '900',
    }).setOrigin(0.5);
    this.add.text(GAME_WIDTH / 2, 80, '\u5883\u754C\u7A81\u7834!', {
      fontSize: '38px', color: '#e8c36a', fontFamily: FONT_CN, fontStyle: '900',
      stroke: '#3a3428', strokeThickness: 2,
    }).setOrigin(0.5);
    this.add.text(GAME_WIDTH / 2, 120, `\u4FEE\u58EB\u7B49\u7EA7 ${this.playerLevel} \u2014\u2014 \u9009\u62E9\u4E00\u9879\u5F3A\u5316`, {
      fontSize: '15px', color: '#8899aa', fontFamily: FONT_CN,
    }).setOrigin(0.5);

    // Generate 3 options: new cards or upgrades
    const options = this.generateLevelUpOptions();
    const cardWidth = 200;
    const cardHeight = 260;
    const gap = 40;
    const totalWidth = options.length * cardWidth + (options.length - 1) * gap;
    const startOptX = (GAME_WIDTH - totalWidth) / 2;

    options.forEach((opt, i) => {
      const cx = startOptX + i * (cardWidth + gap) + cardWidth / 2;
      const cy = GAME_HEIGHT / 2 + 20;
      const container = this.add.container(cx, cy);

      // Card bg
      const bg = this.add.graphics();
      bg.fillStyle(COLORS.panelBg, 0.95);
      bg.fillRoundedRect(-cardWidth / 2, -cardHeight / 2, cardWidth, cardHeight, 10);
      bg.lineStyle(2, opt.borderColor, 0.7);
      bg.strokeRoundedRect(-cardWidth / 2, -cardHeight / 2, cardWidth, cardHeight, 10);
      bg.lineStyle(0.5, COLORS.goldBright, 0.2);
      bg.strokeRoundedRect(-cardWidth / 2 + 4, -cardHeight / 2 + 4, cardWidth - 8, cardHeight - 8, 8);
      container.add(bg);

      // Option type label
      container.add(this.add.text(0, -cardHeight / 2 + 22, opt.typeLabel, {
        fontSize: '12px', color: '#8899aa', fontFamily: FONT_UI,
      }).setOrigin(0.5));

      // Element symbol or icon
      container.add(this.add.text(0, -cardHeight / 2 + 65, opt.icon, {
        fontSize: '40px',
        color: `#${opt.elementColor.toString(16).padStart(6, '0')}`,
        fontFamily: FONT_CN, fontStyle: 'bold',
      }).setOrigin(0.5).setAlpha(0.7));

      // Card name
      container.add(this.add.text(0, -cardHeight / 2 + 110, opt.name, {
        fontSize: '16px', color: '#f0e6d0', fontFamily: FONT_CN, fontStyle: 'bold',
      }).setOrigin(0.5));

      // Description
      container.add(this.add.text(0, -cardHeight / 2 + 140, opt.description, {
        fontSize: '12px', color: '#8899aa', fontFamily: FONT_CN, align: 'center',
        wordWrap: { width: cardWidth - 30 },
      }).setOrigin(0.5));

      // Stats
      container.add(this.add.text(0, -cardHeight / 2 + 190, opt.statsText, {
        fontSize: '14px', color: '#e8c36a', fontFamily: FONT_UI, fontStyle: 'bold',
      }).setOrigin(0.5));

      // Choose button
      const btnBg = this.add.graphics();
      btnBg.fillStyle(opt.borderColor, 0.6);
      btnBg.fillRoundedRect(-50, cardHeight / 2 - 45, 100, 32, 6);
      btnBg.lineStyle(1, COLORS.goldBright, 0.3);
      btnBg.strokeRoundedRect(-50, cardHeight / 2 - 45, 100, 32, 6);
      container.add(btnBg);
      container.add(this.add.text(0, cardHeight / 2 - 29, '\u9009\u62E9', {
        fontSize: '14px', color: '#f0e6d0', fontFamily: FONT_CN, fontStyle: 'bold',
      }).setOrigin(0.5));

      const zone = this.add.zone(0, 0, cardWidth, cardHeight).setInteractive({ useHandCursor: true });
      container.add(zone);

      zone.on('pointerover', () => { container.setScale(1.05); bg.setAlpha(1); });
      zone.on('pointerout', () => { container.setScale(1.0); bg.setAlpha(0.95); });
      zone.on('pointerdown', () => {
        opt.apply();
        this.returnToDungeon();
      });
    });

    // Sparkle particles
    for (let i = 0; i < 15; i++) {
      const p = this.add.graphics();
      p.fillStyle(COLORS.goldBright, 0.5); p.fillCircle(0, 0, Phaser.Math.Between(1, 3));
      p.setPosition(Phaser.Math.Between(100, GAME_WIDTH - 100), GAME_HEIGHT + 5);
      this.tweens.add({
        targets: p, y: Phaser.Math.Between(50, 200), alpha: 0,
        duration: Phaser.Math.Between(2000, 5000), ease: 'Power1',
        onComplete: () => p.destroy(),
      });
    }
  }

  private generateLevelUpOptions(): Array<{
    name: string; icon: string; description: string; statsText: string;
    typeLabel: string; borderColor: number; elementColor: number;
    apply: () => void;
  }> {
    const options: Array<{
      name: string; icon: string; description: string; statsText: string;
      typeLabel: string; borderColor: number; elementColor: number;
      apply: () => void;
    }> = [];

    const elemSym: Record<string, string> = { gold: '\u91D1', wood: '\u6728', water: '\u6C34', fire: '\u706B', earth: '\u571F' };
    const elemColor: Record<string, number> = { gold: COLORS.gold, wood: COLORS.wood, water: COLORS.water, fire: COLORS.fire, earth: COLORS.earth };

    // Pool of cards not yet in deck
    const deckIds = new Set(this.state.deck.concat(this.state.discard).map((c) => c.id));
    const availableCards = CARDS.filter((c) => !deckIds.has(c.id));

    // Option 1: Add a new random card
    if (availableCards.length > 0) {
      const newCard = availableCards[Math.floor(Math.random() * availableCards.length)]!;
      options.push({
        name: newCard.name,
        icon: elemSym[newCard.element] ?? '?',
        description: newCard.description,
        statsText: this.buildStatsText(newCard),
        typeLabel: '\u65B0\u5361\u724C',
        borderColor: elemColor[newCard.element] ?? COLORS.gold,
        elementColor: elemColor[newCard.element] ?? COLORS.gold,
        apply: () => { this.state.deck.push({ ...newCard }); },
      });
    }

    // Option 2: Upgrade a random card in deck (boost damage/defense/heal)
    const allPlayerCards = [...this.state.deck, ...this.state.discard];
    const upgradeableCards = allPlayerCards.filter((c) => (c.damage > 0 || (c.defense && c.defense > 0) || (c.heal && c.heal > 0)));
    if (upgradeableCards.length > 0) {
      const upCard = upgradeableCards[Math.floor(Math.random() * upgradeableCards.length)]!;
      const tier = (upCard.tier ?? 1) + 1;
      const boostDesc = upCard.damage > 0 ? `\u65A9\u51FB+5 (${upCard.damage}\u2192${upCard.damage + 5})` :
        upCard.defense ? `\u62A4\u76FE+4 (${upCard.defense}\u2192${upCard.defense + 4})` :
          `\u6CBB\u7597+4 (${upCard.heal}\u2192${(upCard.heal ?? 0) + 4})`;
      options.push({
        name: `${upCard.name} +${tier - 1}`,
        icon: `\u2B06`,
        description: `\u5F3A\u5316${upCard.name}: ${boostDesc}`,
        statsText: boostDesc,
        typeLabel: '\u5F3A\u5316\u5361\u724C',
        borderColor: elemColor[upCard.element] ?? COLORS.gold,
        elementColor: elemColor[upCard.element] ?? COLORS.gold,
        apply: () => {
          const target = [...this.state.deck, ...this.state.discard].find((c) => c.id === upCard.id);
          if (target) {
            target.tier = tier;
            if (target.damage > 0) target.damage += 5;
            if (target.defense) target.defense += 4;
            if (target.heal) target.heal += 4;
          }
        },
      });
    }

    // Option 3: Max HP boost
    options.push({
      name: '\u6C14\u8840\u7A81\u7834',
      icon: '\u2665',
      description: `\u6C14\u8840\u4E0A\u9650 +15 (${this.state.playerMaxHp}\u2192${this.state.playerMaxHp + 15})`,
      statsText: `\u6C14\u8840\u4E0A\u9650 +15`,
      typeLabel: '\u4F53\u8D28\u5F3A\u5316',
      borderColor: COLORS.cinnabar,
      elementColor: COLORS.cinnabar,
      apply: () => {
        this.state.playerMaxHp += 15;
        this.state.playerHp = Math.min(this.state.playerHp + 15, this.state.playerMaxHp);
      },
    });

    // Fill remaining slots with more new cards if available
    while (options.length < 3 && availableCards.length > 0) {
      const idx = Math.floor(Math.random() * availableCards.length);
      const newCard = availableCards.splice(idx, 1)[0]!;
      options.push({
        name: newCard.name,
        icon: elemSym[newCard.element] ?? '?',
        description: newCard.description,
        statsText: this.buildStatsText(newCard),
        typeLabel: '\u65B0\u5361\u724C',
        borderColor: elemColor[newCard.element] ?? COLORS.gold,
        elementColor: elemColor[newCard.element] ?? COLORS.gold,
        apply: () => { this.state.deck.push({ ...newCard }); },
      });
    }

    return options.slice(0, 3);
  }

  private buildStatsText(card: CardData): string {
    const parts: string[] = [];
    if (card.damage > 0) parts.push(`\u65A9${card.damage}`);
    if (card.defense) parts.push(`\u76FE${card.defense}`);
    if (card.heal) parts.push(`\u6108${card.heal}`);
    return parts.join(' ') + ` \u8D39${card.cost}\u7075`;
  }

  private showFloatingText(x: number, y: number, text: string, color: number): void {
    const hex = `#${color.toString(16).padStart(6, '0')}`;
    const t = this.add.text(x, y, text, {
      fontSize: '20px', color: hex, fontFamily: FONT_CN, fontStyle: 'bold',
      stroke: '#060810', strokeThickness: 3,
    }).setOrigin(0.5);
    this.tweens.add({ targets: t, y: y - 70, alpha: 0, scaleX: 1.3, scaleY: 1.3, duration: 1200, ease: 'Power2', onComplete: () => t.destroy() });
  }

  /** 右键显示卡牌详情 */
  private showCardDetail(card: CardInstance): void {
    AudioManager.playClick();
    const overlay = this.add.graphics().setScrollFactor(0).setDepth(100);
    overlay.fillStyle(0x000000, 0.7);
    overlay.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    overlay.setInteractive();

    const pw = 300, ph = 340;
    const px = (GAME_WIDTH - pw) / 2, py = (GAME_HEIGHT - ph) / 2;
    const panel = this.add.graphics().setScrollFactor(0).setDepth(101);
    panel.fillStyle(COLORS.panelBg, 0.97);
    panel.fillRoundedRect(px, py, pw, ph, 10);
    panel.lineStyle(2, COLORS.goldBright, 0.6);
    panel.strokeRoundedRect(px, py, pw, ph, 10);
    panel.lineStyle(0.5, COLORS.goldBright, 0.2);
    panel.strokeRoundedRect(px + 4, py + 4, pw - 8, ph - 8, 8);

    const elemSym: Record<string, string> = { gold: '\u91D1', wood: '\u6728', water: '\u6C34', fire: '\u706B', earth: '\u571F' };
    const elemColor: Record<string, string> = { gold: '#c9a84c', wood: '#4a9a5a', water: '#5a8ac0', fire: '#c44a3a', earth: '#a08050' };
    const cx = px + pw / 2;

    const texts: Phaser.GameObjects.Text[] = [];
    const addT = (x: number, y: number, txt: string, size: string, color: string, style?: string) => {
      const t = this.add.text(x, y, txt, { fontSize: size, color, fontFamily: FONT_CN, fontStyle: style ?? 'normal', wordWrap: { width: pw - 40 }, align: 'center' }).setOrigin(0.5).setScrollFactor(0).setDepth(102);
      texts.push(t);
      return t;
    };

    // Element + Name
    addT(cx, py + 30, `${elemSym[card.element] ?? ''} ${card.name}`, '24px', elemColor[card.element] ?? '#f0e6d0', '900');
    // Tier
    if ((card.tier ?? 1) > 1) addT(cx, py + 55, `+${(card.tier ?? 1) - 1} \u5F3A\u5316`, '12px', '#e8c36a');
    // Rarity
    const rarityLabels: Record<string, string> = { common: '\u51E1\u54C1', rare: '\u7A00\u6709', epic: '\u53F2\u8BD7', legendary: '\u4F20\u8BF4' };
    addT(cx, py + 75, rarityLabels[card.rarity] ?? card.rarity, '11px', '#8899aa');
    // Description
    addT(cx, py + 105, card.description, '13px', '#a0a8b8');

    // Divider
    const div = this.add.graphics().setScrollFactor(0).setDepth(102);
    div.lineStyle(0.5, COLORS.panelBorder, 0.4);
    div.lineBetween(px + 30, py + 130, px + pw - 30, py + 130);

    // Stats
    const stats: string[] = [];
    if (card.damage > 0) stats.push(`\u65A9\u51FB: ${card.damage}`);
    if (card.defense) stats.push(`\u62A4\u76FE: ${card.defense}`);
    if (card.heal && card.heal > 0) stats.push(`\u6CBB\u7597: ${card.heal}`);
    if (card.heal && card.heal < 0) stats.push(`\u81EA\u4F24: ${Math.abs(card.heal)}`);
    stats.push(`\u7075\u529B\u6D88\u8017: ${card.cost}`);
    addT(cx, py + 155, stats.join('    '), '14px', '#e8c36a', 'bold');

    // Effect
    const effectLabels: Record<string, string> = {
      drawCard: '\u62BD\u4E00\u5F20\u724C', drawTwo: '\u62BD\u4E24\u5F20\u724C', extraMana: '\u6062\u590D1\u70B9\u7075\u529B',
      poison: '\u65BD\u52A0\u6BD2\u7D20\uFF0C\u6BCF\u56DE\u5408\u6301\u7EED\u4F24\u5BB3',
      lifesteal: '\u5438\u53D6\u4F24\u5BB350%\u8F6C\u5316\u4E3A\u751F\u547D',
      piercing: '\u65E0\u89C6\u654C\u4EBA\u62A4\u7532\u76F4\u63A5\u9020\u6210\u4F24\u5BB3',
      weaken: '\u524A\u5F31\u654C\u4EBA\uFF0C\u4E0B\u56DE\u5408\u653B\u51FB\u51CF\u534A',
      doubleStrike: '\u4F24\u5BB3\u7FFB\u500D',
    };
    if (card.effect && effectLabels[card.effect]) {
      addT(cx, py + 190, `\u7279\u6548: ${effectLabels[card.effect]}`, '13px', '#a8c8d8');
    }

    // Target type
    const targetLabels: Record<string, string> = { single: '\u5355\u4F53', all: '\u5168\u4F53', self: '\u81EA\u8EAB' };
    addT(cx, py + 220, `\u76EE\u6807: ${targetLabels[card.targetType] ?? card.targetType}`, '12px', '#7a8090');

    // Combo tag
    if (card.comboTag) {
      addT(cx, py + 245, `\u8FDE\u51FB\u6807\u7B7E: ${card.comboTag}`, '12px', '#7a8090');
    }

    // Close hint
    addT(cx, py + ph - 25, '\u70B9\u51FB\u4EFB\u610F\u5904\u5173\u95ED', '11px', '#5a6070');

    // Close on click
    overlay.on('pointerdown', () => {
      overlay.destroy(); panel.destroy(); div.destroy();
      for (const t of texts) t.destroy();
    });
  }

  private showComboEffect(message: string, color: number): void {
    const hex = `#${color.toString(16).padStart(6, '0')}`;
    const t = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 80, message, {
      fontSize: '32px', color: hex, fontFamily: FONT_CN, fontStyle: 'bold',
      stroke: '#060810', strokeThickness: 5,
    }).setOrigin(0.5);
    this.tweens.add({
      targets: t, scaleX: 1.5, scaleY: 1.5, yoyo: true, duration: 300,
      onComplete: () => { this.tweens.add({ targets: t, alpha: 0, y: t.y - 60, duration: 1000, onComplete: () => t.destroy() }); },
    });
    for (let i = 0; i < 24; i++) {
      const angle = (i / 24) * Math.PI * 2;
      const dist = Phaser.Math.Between(80, 250);
      const px = GAME_WIDTH / 2 + Math.cos(angle) * dist;
      const py = GAME_HEIGHT / 2 - 80 + Math.sin(angle) * dist;
      const p = this.add.graphics();
      p.fillStyle(color, 0.9); p.fillCircle(0, 0, Phaser.Math.Between(2, 5));
      p.fillStyle(color, 0.2); p.fillCircle(0, 0, Phaser.Math.Between(6, 12));
      p.setPosition(px, py);
      this.tweens.add({
        targets: p, alpha: 0, y: py - Phaser.Math.Between(30, 100), x: px + Phaser.Math.Between(-40, 40),
        scaleX: 0.2, scaleY: 0.2, duration: 600 + Math.random() * 500, ease: 'Power2', onComplete: () => p.destroy(),
      });
    }
    for (let r = 0; r < 3; r++) {
      const halo = this.add.graphics();
      halo.lineStyle(1.5, color, 0.4 - r * 0.1);
      halo.strokeCircle(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 80, 15);
      this.tweens.add({
        targets: halo, scaleX: 5 + r * 2, scaleY: 5 + r * 2, alpha: 0,
        duration: 500 + r * 150, ease: 'Power2', delay: r * 100,
        onComplete: () => halo.destroy(),
      });
    }
    const flash = this.add.graphics();
    flash.fillStyle(color, 0.1); flash.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    this.tweens.add({ targets: flash, alpha: 0, duration: 400, onComplete: () => flash.destroy() });
    this.cameras.main.shake(300, 0.004);
  }
}
