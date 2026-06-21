/**
 * 地牢配置数据 - 仙侠秘境风格
 */
import type { DungeonLevelConfig, EventId } from '../types/Dungeon';

export const DUNGEON_LEVELS: DungeonLevelConfig[] = [
  { level: 1, mapWidth: 20, mapHeight: 15, roomCount: 5, enemyChance: 0.3, treasureChance: 0.15, restChance: 0.1, shopChance: 0.12, eventChance: 0.15 },
  { level: 2, mapWidth: 24, mapHeight: 18, roomCount: 7, enemyChance: 0.4, treasureChance: 0.12, restChance: 0.08, shopChance: 0.1, eventChance: 0.18 },
  { level: 3, mapWidth: 28, mapHeight: 20, roomCount: 9, enemyChance: 0.5, treasureChance: 0.1, restChance: 0.06, shopChance: 0.08, eventChance: 0.2 },
];

export const TILE_DISPLAY: Record<string, { color: number; emoji: string; glowColor?: number }> = {
  wall:     { color: 0x0e1018, emoji: '' },
  floor:    { color: 0x1e2030, emoji: '' },
  enemy:    { color: 0x2a1518, emoji: '\uD83D\uDC80', glowColor: 0xc4463a },
  treasure: { color: 0x2a2818, emoji: '\uD83D\uDCE6', glowColor: 0xc9a84c },
  rest:     { color: 0x152a1a, emoji: '\uD83C\uDFD5\uFE0F', glowColor: 0x5b9a6f },
  boss:     { color: 0x2a1528, emoji: '\uD83D\uDC79', glowColor: 0x8a3070 },
  shop:     { color: 0x2a2a18, emoji: '\uD83C\uDFEA', glowColor: 0xe8c36a },
  exit:     { color: 0x15202a, emoji: '\uD83D\uDEAA', glowColor: 0x4a8db7 },
  start:    { color: 0x1e2820, emoji: '\u26E9\uFE0F', glowColor: 0x6aad8e },
};

/** 事件格子显示配置 */
export const EVENT_DISPLAY: Record<EventId, { color: number; emoji: string; glowColor: number; name: string }> = {
  trap:    { color: 0x2a1818, emoji: '\u26A0\uFE0F', glowColor: 0xd04040, name: '\u7981\u5236\u9677\u9631' },
  shrine:  { color: 0x1a2820, emoji: '\u26E9\uFE0F', glowColor: 0x60c880, name: '\u4ED9\u7075\u795E\u9F9B' },
  gamble:  { color: 0x28201a, emoji: '\uD83C\uDFB2', glowColor: 0xd0a040, name: '\u8D4C\u574A' },
  mystery: { color: 0x201a28, emoji: '\u2753', glowColor: 0x9070c0, name: '\u795E\u79D8\u4E8B\u4EF6' },
};

export const TILE_SIZE = 48;
export const FOG_RADIUS = 3;
export const WALL_COLORS = [0x0e1018, 0x101220, 0x0c0e16];
export const FLOOR_COLORS = [0x1e2030, 0x1c1e2c, 0x202234];

/** 升级所需经验公式: xp = base + level * scaling */
export const XP_FORMULA = { base: 20, scaling: 15 };

/** 战斗奖励配置 */
export const BATTLE_REWARDS = {
  xpPerLevel: 12,      // 每级敌人给的基础经验
  goldPerLevel: 8,     // 每级敌人给的基础灵石
  bossMultiplier: 3,   // Boss奖励倍数
};

/** 商店价格配置 */
export const SHOP_PRICES = {
  commonCard: 15,
  rareCard: 30,
  epicCard: 50,
  upgradeCard: 20,
};
