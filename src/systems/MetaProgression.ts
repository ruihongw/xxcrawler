/**
 * 局外成长系统 (Meta-Progression)
 *
 * 玩家每次游戏结束后,可用"道韵"(永久货币)购买永久升级。
 * 数据通过 localStorage 持久化保存。
 */

export interface MetaUpgrade {
  id: string;
  name: string;
  description: string;
  maxLevel: number;
  costPerLevel: number;   // 每级所需道韵
  icon: string;
}

export interface MetaSaveData {
  daoYun: number;                  // 道韵(永久货币)
  upgrades: Record<string, number>; // upgradeId → 当前等级
  totalRuns: number;               // 总游玩次数
  totalWins: number;               // 总通关次数
}

/** 局外升级列表 */
export const META_UPGRADES: MetaUpgrade[] = [
  {
    id: 'max_hp', name: '根骨强化',
    description: '初始气血上限+10',
    maxLevel: 10, costPerLevel: 15, icon: '♥',
  },
  {
    id: 'start_shield', name: '护体真气',
    description: '战斗开始时获得+3护盾',
    maxLevel: 5, costPerLevel: 20, icon: '◈',
  },
  {
    id: 'start_mana', name: '灵脉开拓',
    description: '初始灵力+1',
    maxLevel: 3, costPerLevel: 30, icon: '◆',
  },
  {
    id: 'damage_bonus', name: '剑意凝练',
    description: '所有卡牌基础伤害+2',
    maxLevel: 5, costPerLevel: 25, icon: '⚔',
  },
  {
    id: 'gold_bonus', name: '财运亨通',
    description: '战斗奖励灵石+20%',
    maxLevel: 5, costPerLevel: 20, icon: '💰',
  },
  {
    id: 'rare_chance', name: '机缘深厚',
    description: '商店出现稀有卡概率提升',
    maxLevel: 3, costPerLevel: 25, icon: '✨',
  },
  {
    id: 'heal_bonus', name: '生机盎然',
    description: '治疗效果+3',
    maxLevel: 5, costPerLevel: 18, icon: '🌿',
  },
  {
    id: 'start_draw', name: '先手优势',
    description: '首回合多抽1张牌',
    maxLevel: 2, costPerLevel: 35, icon: '🃏',
  },
];

const STORAGE_KEY = 'xianxia_crawler_meta';

/** 读取存档 */
export const loadMetaSave = (): MetaSaveData => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const data = JSON.parse(raw) as MetaSaveData;
      return { ...getDefaultSave(), ...data };
    }
  } catch {
    // ignore parse errors
  }
  return getDefaultSave();
};

/** 保存存档 */
export const saveMetaSave = (data: MetaSaveData): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage errors
  }
};

/** 默认存档 */
export const getDefaultSave = (): MetaSaveData => ({
  daoYun: 0,
  upgrades: {},
  totalRuns: 0,
  totalWins: 0,
});

/** 获取某升级的当前等级 */
export const getUpgradeLevel = (save: MetaSaveData, upgradeId: string): number =>
  save.upgrades[upgradeId] ?? 0;

/** 获取升级加成的实际数值 */
export const getUpgradeValue = (save: MetaSaveData, upgradeId: string): number => {
  const level = getUpgradeLevel(save, upgradeId);
  switch (upgradeId) {
    case 'max_hp': return level * 10;
    case 'start_shield': return level * 3;
    case 'start_mana': return level;
    case 'damage_bonus': return level * 2;
    case 'gold_bonus': return level * 0.2;
    case 'rare_chance': return level * 0.1;
    case 'heal_bonus': return level * 3;
    case 'start_draw': return level;
    default: return 0;
  }
};
