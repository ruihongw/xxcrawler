/**
 * 卡牌数据库 —— 数据驱动,所有卡牌集中管理
 */
import type { CardData } from '../types/Card';

export const CARDS: CardData[] = [
  // ====== 金系 ======
  {
    id: 'gold_slash', name: '金锋斩', element: 'gold', cost: 1, damage: 8,
    rarity: 'common', targetType: 'single', description: '凝聚金之灵气,化为利刃斩出。',
    comboTag: 'sharp',
  },
  {
    id: 'gold_shield', name: '金钟罩', element: 'gold', cost: 2, damage: 0, defense: 12,
    rarity: 'common', targetType: 'self', description: '金光护体,形成坚固护盾。',
    comboTag: 'shield',
  },
  {
    id: 'gold_sword_rain', name: '万剑归宗', element: 'gold', cost: 4, damage: 25,
    rarity: 'rare', targetType: 'all', description: '召唤漫天金剑,对全体敌人造成伤害。',
    comboTag: 'sharp',
  },
  {
    id: 'gold_pierce', name: '破甲金针', element: 'gold', cost: 2, damage: 12,
    rarity: 'common', targetType: 'single', description: '金气化针,无视护甲直透经脉。',
    comboTag: 'sharp', effect: 'piercing', effectValue: 1,
  },
  {
    id: 'gold_double', name: '双剑合璧', element: 'gold', cost: 3, damage: 10,
    rarity: 'rare', targetType: 'single', description: '双剑齐出,伤害翻倍。',
    comboTag: 'sharp', effect: 'doubleStrike', effectValue: 2,
  },

  // ====== 木系 ======
  {
    id: 'wood_vine', name: '缠藤术', element: 'wood', cost: 1, damage: 5,
    rarity: 'common', targetType: 'single', description: '召唤灵藤缠绕敌人。',
    comboTag: 'bind',
  },
  {
    id: 'wood_heal', name: '生机术', element: 'wood', cost: 2, damage: 0, heal: 15,
    rarity: 'common', targetType: 'self', description: '木灵之气恢复生命。',
    comboTag: 'heal',
  },
  {
    id: 'wood_forest', name: '万木成林', element: 'wood', cost: 3, damage: 12, heal: 8,
    rarity: 'rare', targetType: 'all', description: '灵木丛生,伤敌并回血。',
    comboTag: 'bind',
  },
  {
    id: 'wood_poison', name: '蛊毒藤', element: 'wood', cost: 2, damage: 3,
    rarity: 'common', targetType: 'single', description: '毒藤缠绕,每回合持续伤害。',
    comboTag: 'bind', effect: 'poison', effectValue: 4,
  },
  {
    id: 'wood_lifesteal', name: '吸星大法', element: 'wood', cost: 2, damage: 10,
    rarity: 'rare', targetType: 'single', description: '吸取敌人生命力恢复自身。',
    comboTag: 'heal', effect: 'lifesteal', effectValue: 1,
  },

  // ====== 水系 ======
  {
    id: 'water_wave', name: '寒冰掌', element: 'water', cost: 1, damage: 7,
    rarity: 'common', targetType: 'single', description: '凝聚水灵寒气攻击。',
    comboTag: 'freeze',
  },
  {
    id: 'water_mirror', name: '水镜术', element: 'water', cost: 2, damage: 0, defense: 8,
    rarity: 'common', targetType: 'self', description: '水镜反射部分伤害。',
    comboTag: 'reflect',
  },
  {
    id: 'water_draw', name: '灵泉涌', element: 'water', cost: 1, damage: 0,
    rarity: 'common', targetType: 'self', description: '灵泉涌现,额外抽取两张牌。',
    comboTag: 'flow', effect: 'drawTwo', effectValue: 2,
  },
  {
    id: 'water_mana', name: '水灵聚气', element: 'water', cost: 0, damage: 0,
    rarity: 'rare', targetType: 'self', description: '水灵汇聚,恢复1点灵力。',
    comboTag: 'flow', effect: 'extraMana', effectValue: 1,
  },
  {
    id: 'water_weaken', name: '寒冰锁链', element: 'water', cost: 2, damage: 4,
    rarity: 'common', targetType: 'single', description: '冰锁束缚,削弱敌人攻击力。',
    comboTag: 'freeze', effect: 'weaken', effectValue: 1,
  },

  // ====== 火系 ======
  {
    id: 'fire_bolt', name: '烈焰弹', element: 'fire', cost: 1, damage: 10,
    rarity: 'common', targetType: 'single', description: '掷出炽热火球。',
    comboTag: 'burn',
  },
  {
    id: 'fire_rain', name: '天火降世', element: 'fire', cost: 4, damage: 22,
    rarity: 'rare', targetType: 'all', description: '召唤天火灼烧所有敌人。',
    comboTag: 'burn',
  },
  {
    id: 'fire_berserk', name: '焚身以火', element: 'fire', cost: 2, damage: 18,
    rarity: 'rare', targetType: 'single', description: '以自损换取爆焰一击(自伤5)。',
    comboTag: 'burn', effect: 'piercing', effectValue: 1,
    heal: -5,
  },
  {
    id: 'fire_draw', name: '星火燎原', element: 'fire', cost: 1, damage: 5,
    rarity: 'common', targetType: 'single', description: '火焰灼烧,顺手抽一张牌。',
    comboTag: 'burn', effect: 'drawCard', effectValue: 1,
  },

  // ====== 土系 ======
  {
    id: 'earth_wall', name: '土墙术', element: 'earth', cost: 1, damage: 0, defense: 10,
    rarity: 'common', targetType: 'self', description: '凝聚大地之力形成石墙。',
    comboTag: 'shield',
  },
  {
    id: 'earth_quake', name: '地裂术', element: 'earth', cost: 3, damage: 18,
    rarity: 'common', targetType: 'all', description: '大地崩裂,全体敌人受伤。',
    comboTag: 'crush',
  },
  {
    id: 'earth_shield_all', name: '大地庇护', element: 'earth', cost: 2, damage: 0, defense: 6,
    rarity: 'common', targetType: 'self', description: '大地庇护,获得护盾并抽1张牌。',
    comboTag: 'shield', effect: 'drawCard', effectValue: 1,
  },
  {
    id: 'earth_mana', name: '地脉聚灵', element: 'earth', cost: 1, damage: 0,
    rarity: 'common', targetType: 'self', description: '地脉灵气涌出,恢复1灵力。',
    comboTag: 'crush', effect: 'extraMana', effectValue: 1,
  },
];

/** 按 ID 索引查找卡牌 */
export const getCardById = (id: string): CardData | undefined =>
  CARDS.find((c) => c.id === id);

/** 获取初始卡组(默认起始卡组) */
export const getStarterDeck = (): CardData[] => [
  ...Array(3).fill(null).map(() => ({ ...getCardById('gold_slash')! })),
  ...Array(2).fill(null).map(() => ({ ...getCardById('fire_bolt')! })),
  ...Array(2).fill(null).map(() => ({ ...getCardById('water_wave')! })),
  ...Array(2).fill(null).map(() => ({ ...getCardById('earth_wall')! })),
  { ...getCardById('wood_heal')! },
  { ...getCardById('water_draw')! },
];
