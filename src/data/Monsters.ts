/**
 * 怪物数据库
 */
import type { EnemyData } from '../types/Battle';

export const ENEMIES: EnemyData[] = [
  // ====== Level 1 ======
  {
    id: 'demon_rat', name: '妖鼠', emoji: '🐀',
    hp: 20, attack: 5, defense: 0, level: 1,
    skills: [
      { name: '啃咬', damage: 5, chance: 0.7, description: '用利齿啃咬' },
      { name: '鼠窜', damage: 3, chance: 0.3, description: '快速冲撞' },
    ],
  },
  {
    id: 'poison_spider', name: '蛛妖', emoji: '🕷️',
    hp: 25, attack: 4, defense: 1, level: 1,
    skills: [
      { name: '毒牙', damage: 4, chance: 0.5, description: '淬毒利齿攻击' },
      { name: '蛛丝缠缚', damage: 3, chance: 0.3, description: '喷出粘稠蛛丝' },
      { name: '毒雾', damage: 6, chance: 0.2, description: '释放腐蚀性毒雾' },
    ],
  },
  {
    id: 'wild_boar', name: '妖猪', emoji: '🐗',
    hp: 30, attack: 6, defense: 2, level: 1,
    skills: [
      { name: '蛮力冲撞', damage: 7, chance: 0.6, description: '以蛮力猛冲' },
      { name: '獠牙', damage: 5, chance: 0.4, description: '用獠牙撕咬' },
    ],
  },

  // ====== Level 2 ======
  {
    id: 'ghost_cultivator', name: '鬼修', emoji: '👻',
    hp: 35, attack: 8, defense: 2, level: 2,
    skills: [
      { name: '鬼爪', damage: 8, chance: 0.5, description: '阴寒鬼爪攻击' },
      { name: '噬魂', damage: 12, chance: 0.3, description: '吞噬灵魂' },
      { name: '鬼影', damage: 4, chance: 0.2, description: '化为鬼影撞击' },
    ],
  },
  {
    id: 'ice_cultivator', name: '冰修', emoji: '🧊',
    hp: 32, attack: 7, defense: 4, level: 2,
    skills: [
      { name: '寒冰箭', damage: 7, chance: 0.5, description: '凝冰为箭射出' },
      { name: '冰甲术', damage: 4, chance: 0.3, description: '凝聚冰甲反震' },
      { name: '霜冻吐息', damage: 10, chance: 0.2, description: '呼出寒气冻结一切' },
    ],
  },
  {
    id: 'bandit_leader', name: '山贼头领', emoji: '🗡️',
    hp: 40, attack: 9, defense: 3, level: 2,
    skills: [
      { name: '横斩', damage: 9, chance: 0.5, description: '大力横扫一刀' },
      { name: '旋风斩', damage: 14, chance: 0.3, description: '旋转挥砍' },
      { name: '暗器', damage: 6, chance: 0.2, description: '暗器偷袭' },
    ],
  },

  // ====== Level 3 ======
  {
    id: 'stone_golem', name: '石魔傀儡', emoji: '🗿',
    hp: 50, attack: 10, defense: 5, level: 3,
    skills: [
      { name: '石拳', damage: 10, chance: 0.6, description: '巨拳砸下' },
      { name: '地震', damage: 15, chance: 0.4, description: '双拳砸地引发震荡' },
    ],
  },
  {
    id: 'fire_demon', name: '炎魔', emoji: '🔥',
    hp: 45, attack: 14, defense: 3, level: 3,
    skills: [
      { name: '烈焰吐息', damage: 14, chance: 0.5, description: '喷出炽热火焰' },
      { name: '焚天', damage: 20, chance: 0.3, description: '召唤天火' },
      { name: '火拳', damage: 10, chance: 0.2, description: '火焰拳攻击' },
    ],
  },
  {
    id: 'wind_demon', name: '风妖', emoji: '🌪️',
    hp: 38, attack: 12, defense: 2, level: 3,
    skills: [
      { name: '风刃', damage: 12, chance: 0.5, description: '凝聚风刃切割' },
      { name: '疾风连斩', damage: 8, chance: 0.3, description: '连续风刃攻击两次' },
      { name: '旋风', damage: 16, chance: 0.2, description: '卷起毁灭旋风' },
    ],
  },
  {
    id: 'snake_demon', name: '蛇妖', emoji: '🐍',
    hp: 42, attack: 11, defense: 3, level: 3,
    skills: [
      { name: '毒牙', damage: 8, chance: 0.4, description: '剧毒蛇牙' },
      { name: '蛇尾鞭', damage: 12, chance: 0.4, description: '巨尾横扫' },
      { name: '妖瞳', damage: 15, chance: 0.2, description: '妖异之瞳精神攻击' },
    ],
  },

  // ====== Level 4 ======
  {
    id: 'blood_demon', name: '血魔', emoji: '🩸',
    hp: 55, attack: 16, defense: 4, level: 4,
    skills: [
      { name: '血爪', damage: 14, chance: 0.4, description: '凝聚血气化为利爪' },
      { name: '吸血', damage: 12, chance: 0.3, description: '吸取生命恢复自身' },
      { name: '血爆', damage: 22, chance: 0.3, description: '引爆血气造成大范围伤害' },
    ],
  },
  {
    id: 'fox_spirit', name: '九尾狐妖', emoji: '🦊',
    hp: 48, attack: 15, defense: 3, level: 4,
    skills: [
      { name: '狐火', damage: 13, chance: 0.4, description: '幽蓝狐火灼烧灵魂' },
      { name: '魅惑', damage: 8, chance: 0.3, description: '妖媚幻术扰乱心神' },
      { name: '九尾天火', damage: 25, chance: 0.3, description: '九尾齐出天火燎原' },
    ],
  },

  // ====== Level 5 (Boss) ======
  {
    id: 'dark_lord', name: '魔尊', emoji: '😈',
    hp: 120, attack: 20, defense: 8, level: 5,
    skills: [
      { name: '魔气侵蚀', damage: 18, chance: 0.3, description: '魔气弥漫侵蚀身心' },
      { name: '灭世黑莲', damage: 30, chance: 0.3, description: '释放毁天灭地的黑莲' },
      { name: '魔爪', damage: 15, chance: 0.4, description: '凝聚魔气的利爪攻击' },
    ],
  },
  {
    id: 'dragon', name: '烛龙', emoji: '🐉',
    hp: 150, attack: 22, defense: 10, level: 5,
    skills: [
      { name: '龙息', damage: 20, chance: 0.3, description: '烛龙之息焚灭万物' },
      { name: '龙尾', damage: 16, chance: 0.3, description: '龙尾横扫' },
      { name: '天劫雷', damage: 35, chance: 0.2, description: '引动天劫雷罚' },
      { name: '龙爪', damage: 18, chance: 0.2, description: '龙爪撕裂' },
    ],
  },
];

/** 按 ID 查找敌人 */
export const getEnemyById = (id: string): EnemyData | undefined =>
  ENEMIES.find((e) => e.id === id);

/** 按等级范围获取敌人列表 */
export const getEnemiesByLevel = (minLevel: number, maxLevel: number): EnemyData[] =>
  ENEMIES.filter((e) => e.level >= minLevel && e.level <= maxLevel);

/** 随机获取一个适配等级的敌人 */
export const getRandomEnemy = (level: number): EnemyData => {
  const candidates = getEnemiesByLevel(Math.max(1, level - 1), level + 1);
  return candidates[Math.floor(Math.random() * candidates.length)] ?? ENEMIES[0];
};
