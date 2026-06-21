/**
 * 卡牌类型定义 —— 数据驱动核心
 * // TODO: 替换为真实修仙美术素材
 */

/** 五行元素 */
export type Element = 'gold' | 'wood' | 'water' | 'fire' | 'earth';

/** 卡牌稀有度 */
export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';

/** 卡牌目标类型 */
export type TargetType = 'single' | 'all' | 'self';

/** 卡牌特效类型 */
export type CardEffect =
  | 'drawCard'      // 抽一张牌
  | 'drawTwo'       // 抽两张牌
  | 'extraMana'     // 额外+1灵力
  | 'poison'        // 毒素(每回合持续伤害)
  | 'lifesteal'     // 吸血(伤害转回血)
  | 'piercing'      // 穿透(无视护甲)
  | 'weaken'        // 削弱(敌人下回合攻击-50%)
  | 'shieldAll'     // 全体护盾
  | 'doubleStrike'; // 双重打击(伤害×2)

/** 单张卡牌的数据模板 */
export interface CardData {
  id: string;
  name: string;
  element: Element;
  cost: number;          // 灵力消耗
  damage: number;        // 基础伤害
  defense?: number;      // 护盾值(可选)
  heal?: number;         // 治疗值(可选)
  rarity: Rarity;
  targetType: TargetType;
  description: string;
  comboTag?: string;     // 连击标签
  effect?: CardEffect;   // 特殊效果
  effectValue?: number;  // 效果数值
  price?: number;        // 商店价格(灵石)
  tier?: number;         // 卡牌强化等级(默认1)
}

/** 手牌实例(运行时) */
export interface CardInstance extends CardData {
  instanceId: string;    // 运行时唯一 ID
  isPlayed?: boolean;
}
