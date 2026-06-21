/**
 * 连击结算器 (ComboResolver)
 *
 * 核心逻辑:
 *   1. 每次玩家出牌,将卡牌追加到 comboChain。
 *   2. 检查 chain 尾部的元素序列是否匹配任意 ComboRule。
 *   3. 匹配成功 → 按倍率追加伤害;失败 → 重置 chain。
 *
 * 设计原则:
 *   - 纯逻辑层,不涉及任何 Phaser / Canvas 渲染。
 *   - 返回 ComboResult,由 BattleScene 负责表现。
 */
import type { CardInstance, Element } from '../types/Card';
import type { ComboResult, ComboRule } from '../types/Combo';
import { ALL_COMBO_RULES } from '../data/Combos';

export class ComboResolver {
  private chain: CardInstance[] = [];

  /** 追加一张牌到连击链 */
  addCard(card: CardInstance): void {
    this.chain.push(card);
  }

  /** 尝试结算当前链是否触发连击 */
  resolve(): ComboResult {
    if (this.chain.length < 2) {
      return this.noCombo();
    }

    const elements = this.chain.map((c) => c.element);

    // 从长到短检查,优先匹配更长的连击
    for (let len = elements.length; len >= 2; len--) {
      const tail = elements.slice(-len);
      const rule = this.findMatchingRule(tail);
      if (rule) {
        const chainCards = this.chain.slice(-len);
        const baseDamage = chainCards.reduce((sum, c) => sum + c.damage, 0);
        const totalDamage = Math.floor(baseDamage * rule.damageMultiplier);
        const bonusDamage = totalDamage - baseDamage;

        const result: ComboResult = {
          triggered: true,
          rule,
          totalDamage,
          bonusDamage,
          chain: chainCards,
          message: `⚡ ${rule.name}! ${rule.bonusDescription}`,
        };

        // 触发后重置链
        this.chain = [];
        return result;
      }
    }

    return this.noCombo();
  }

  /** 重置连击链(回合结束时调用) */
  resetChain(): void {
    this.chain = [];
  }

  /** 获取当前链(用于 UI 显示) */
  getChain(): CardInstance[] {
    return [...this.chain];
  }

  /** 获取链中元素序列(用于 UI 显示) */
  getChainElements(): Element[] {
    return this.chain.map((c) => c.element);
  }

  /** 预览: 如果追加某元素是否能触发连击 */
  wouldCombo(element: Element): boolean {
    const elements = [...this.chain.map((c) => c.element), element];
    if (elements.length < 2) return false;
    // Check all possible tail lengths
    for (let len = 2; len <= elements.length; len++) {
      const tail = elements.slice(-len);
      if (this.findMatchingRule(tail)) return true;
    }
    return false;
  }

  /** 预览: 返回匹配的连击规则(用于 UI 区分相生/相克/特殊) */
  wouldComboRule(element: Element): ComboRule | undefined {
    const elements = [...this.chain.map((c) => c.element), element];
    if (elements.length < 2) return undefined;
    for (let len = elements.length; len >= 2; len--) {
      const tail = elements.slice(-len);
      const rule = this.findMatchingRule(tail);
      if (rule) return rule;
    }
    return undefined;
  }

  /** 查找匹配的规则 */
  private findMatchingRule(elements: Element[]): ComboRule | undefined {
    return ALL_COMBO_RULES.find((rule) => {
      if (rule.elementSequence.length !== elements.length) return false;
      return rule.elementSequence.every((e, i) => e === elements[i]);
    });
  }

  /** 生成无连击的结果 */
  private noCombo(): ComboResult {
    const baseDamage = this.chain.reduce((sum, c) => sum + c.damage, 0);
    return {
      triggered: false,
      totalDamage: baseDamage,
      bonusDamage: 0,
      chain: [...this.chain],
      message: '',
    };
  }
}
