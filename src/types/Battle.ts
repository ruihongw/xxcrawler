/**
 * 战斗系统类型定义
 */
import type { CardData, CardInstance } from './Card';

/** 敌人数据模板 */
export interface EnemyData {
  id: string;
  name: string;
  emoji: string;         // 占位 Emoji
  hp: number;
  attack: number;
  defense: number;
  level: number;
  skills: EnemySkill[];
}

/** 敌人技能 */
export interface EnemySkill {
  name: string;
  damage: number;
  chance: number;        // 使用概率 0~1
  description: string;
}

/** 战斗状态 */
export type BattlePhase = 'player_turn' | 'enemy_turn' | 'combo_resolving' | 'victory' | 'defeat';

/** 战斗运行时状态 */
export interface BattleState {
  phase: BattlePhase;
  playerHp: number;
  playerMaxHp: number;
  playerShield: number;
  mana: number;          // 当前灵力
  manaMax: number;
  turn: number;
  hand: CardInstance[];
  deck: CardData[];
  discard: CardData[];
  enemies: EnemyRuntime[];
  comboChain: CardInstance[];  // 当前连击链
}

/** 敌人运行时实例 */
export interface EnemyRuntime extends EnemyData {
  currentHp: number;
  isDead: boolean;
  poisonStacks: number;   // 毒素层数
  weakened: boolean;      // 是否被削弱
}
