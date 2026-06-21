/**
 * 连击系统类型定义
 */
import type { Element, CardInstance } from './Card';

/** 五行相生关系: 前一个元素生后一个 */
export type GenerativeChain = [Element, Element];

/** 五行相克关系: 前一个元素克后一个 */
export type RestrictiveChain = [Element, Element];

/** 连击类型 */
export type ComboCategory = 'generative' | 'restrictive' | 'special';

/** 连击规则 */
export interface ComboRule {
  id: string;
  name: string;
  /** 触发条件: 连续打出的元素序列 */
  elementSequence: Element[];
  /** 伤害倍率 */
  damageMultiplier: number;
  /** 额外效果描述 */
  bonusDescription: string;
  /** 视觉效果颜色 */
  effectColor: number;
  /** 连击类型: 相生/相克/特殊 */
  comboType: ComboCategory;
}

/** 连击结算结果 */
export interface ComboResult {
  triggered: boolean;
  rule?: ComboRule;
  totalDamage: number;
  bonusDamage: number;
  chain: CardInstance[];
  message: string;
}
