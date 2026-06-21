/**
 * 连击规则数据库 —— 五行相生相克
 *
 * 五行相生: 金生水, 水生木, 木生火, 火生土, 土生金
 *   → 触发: 伤害倍率 + 恢复HP/灵力
 * 五行相克: 金克木, 木克土, 土克水, 水克火, 火克金
 *   → 触发: 高伤害倍率
 */
import type { ComboRule } from '../types/Combo';
import { COLORS } from '../config/GameConfig';

/** 五行相生连击规则 */
export const GENERATIVE_COMBOS: ComboRule[] = [
  {
    id: 'gold_water', name: '金水相生·寒锋', comboType: 'generative',
    elementSequence: ['gold', 'water'], damageMultiplier: 1.5,
    bonusDescription: '金生水 ×1.5 + 回复', effectColor: COLORS.gold,
  },
  {
    id: 'water_wood', name: '水木相生·灵泉', comboType: 'generative',
    elementSequence: ['water', 'wood'], damageMultiplier: 1.5,
    bonusDescription: '水生木 ×1.5 + 回血', effectColor: COLORS.water,
  },
  {
    id: 'wood_fire', name: '木火相生·燎原', comboType: 'generative',
    elementSequence: ['wood', 'fire'], damageMultiplier: 1.8,
    bonusDescription: '木生火 ×1.8 + 回复', effectColor: COLORS.fire,
  },
  {
    id: 'fire_earth', name: '火土相生·熔岩', comboType: 'generative',
    elementSequence: ['fire', 'earth'], damageMultiplier: 1.5,
    bonusDescription: '火生土 ×1.5 + 护盾', effectColor: COLORS.earth,
  },
  {
    id: 'earth_gold', name: '土金相生·矿脉', comboType: 'generative',
    elementSequence: ['earth', 'gold'], damageMultiplier: 1.5,
    bonusDescription: '土生金 ×1.5 + 回复', effectColor: COLORS.gold,
  },
];

/** 五行相克连击规则(更高伤害倍率) */
export const RESTRICTIVE_COMBOS: ComboRule[] = [
  {
    id: 'gold_wood_break', name: '金克木·断藤', comboType: 'restrictive',
    elementSequence: ['gold', 'wood'], damageMultiplier: 2.0,
    bonusDescription: '金克木 ×2.0 爆发', effectColor: COLORS.gold,
  },
  {
    id: 'wood_earth_break', name: '木克土·破壤', comboType: 'restrictive',
    elementSequence: ['wood', 'earth'], damageMultiplier: 2.0,
    bonusDescription: '木克土 ×2.0 爆发', effectColor: COLORS.wood,
  },
  {
    id: 'earth_water_break', name: '土克水·堰塞', comboType: 'restrictive',
    elementSequence: ['earth', 'water'], damageMultiplier: 2.0,
    bonusDescription: '土克水 ×2.0 爆发', effectColor: COLORS.earth,
  },
  {
    id: 'water_fire_break', name: '水克火·灭焰', comboType: 'restrictive',
    elementSequence: ['water', 'fire'], damageMultiplier: 2.0,
    bonusDescription: '水克火 ×2.0 爆发', effectColor: COLORS.water,
  },
  {
    id: 'fire_gold_break', name: '火克金·熔金', comboType: 'restrictive',
    elementSequence: ['fire', 'gold'], damageMultiplier: 2.0,
    bonusDescription: '火克金 ×2.0 爆发', effectColor: COLORS.fire,
  },
];

/** 三连击特殊规则 */
export const TRIPLE_COMBOS: ComboRule[] = [
  {
    id: 'triple_fire', name: '三昧真火', comboType: 'special',
    elementSequence: ['fire', 'fire', 'fire'], damageMultiplier: 3.0,
    bonusDescription: '三重火灵 ×3.0', effectColor: 0xff6600,
  },
  {
    id: 'five_elements', name: '五行轮转', comboType: 'special',
    elementSequence: ['gold', 'water', 'wood', 'fire', 'earth'], damageMultiplier: 5.0,
    bonusDescription: '五行齐聚 ×5.0!', effectColor: 0xffffff,
  },
];

/** 所有连击规则汇总 */
export const ALL_COMBO_RULES: ComboRule[] = [
  ...GENERATIVE_COMBOS,
  ...RESTRICTIVE_COMBOS,
  ...TRIPLE_COMBOS,
];
