/**
 * 地牢系统类型定义
 */
import type { CardData } from './Card';

/** 地牢格子类型 */
export type TileType =
  | 'wall'        // 墙壁(不可通行)
  | 'floor'       // 地板(可通行)
  | 'enemy'       // 敌人(触发战斗)
  | 'treasure'    // 宝箱(获得卡牌/道具)
  | 'rest'        // 休息点(恢复 HP)
  | 'boss'        // Boss 房
  | 'shop'        // 商店
  | 'event'       // 随机事件(陷阱/神龛/赌坊/神秘)
  | 'exit'        // 出口(下一层)
  | 'start';      // 起始点

/** 随机事件子类型 */
export type EventId = 'trap' | 'shrine' | 'gamble' | 'mystery';

/** 单个格子 */
export interface Tile {
  x: number;
  y: number;
  type: TileType;
  explored: boolean;     // 是否已探索(迷雾)
  enemyId?: string;      // 关联敌人 ID
  eventId?: EventId;     // 事件子类型(仅 type='event' 时有效)
}

/** 地牢地图 */
export interface DungeonMap {
  width: number;
  height: number;
  tiles: Tile[][];       // [y][x] 二维数组
  rooms: Room[];
  playerStart: { x: number; y: number };
}

/** 房间 */
export interface Room {
  x: number;
  y: number;
  width: number;
  height: number;
  type: 'normal' | 'treasure' | 'boss' | 'rest' | 'start';
}

/** 地牢层配置 */
export interface DungeonLevelConfig {
  level: number;
  mapWidth: number;
  mapHeight: number;
  roomCount: number;
  enemyChance: number;   // 敌人出现概率
  treasureChance: number;
  restChance: number;
  shopChance: number;    // 商店出现概率
  eventChance: number;   // 随机事件出现概率
}

/** 玩家在地牢中的状态 */
export interface DungeonPlayerState {
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  deck: CardData[];      // 玩家卡组
  level: number;         // 当前地牢层数
  gold: number;          // 灵石
  xp: number;            // 当前经验
  xpToNext: number;      // 升级所需经验
  playerLevel: number;   // 修士等级
}
