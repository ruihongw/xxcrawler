/**
 * 地牢地图生成器
 *
 * 算法: 简单房间 + 走廊生成
 *   1. 全墙初始化
 *   2. 随机放置不重叠的房间
 *   3. 用 L 形走廊连接相邻房间
 *   4. 在房间中放置特殊格子(敌人/宝箱/休息/Boss)
 *   5. 放置起始点和出口
 */
import type { DungeonMap, DungeonLevelConfig, EventId, Room, Tile, TileType } from '../types/Dungeon';

export class DungeonGenerator {
  /** 生成一层地牢地图 */
  static generate(config: DungeonLevelConfig): DungeonMap {
    const { mapWidth, mapHeight, roomCount } = config;

    // Step 1: 全墙初始化
    const tiles: Tile[][] = [];
    for (let y = 0; y < mapHeight; y++) {
      tiles[y] = [];
      for (let x = 0; x < mapWidth; x++) {
        tiles[y][x] = { x, y, type: 'wall', explored: false };
      }
    }

    // Step 2: 随机生成房间
    const rooms = this.generateRooms(mapWidth, mapHeight, roomCount);

    // Step 3: 将房间刻入地图
    for (const room of rooms) {
      this.carveRoom(tiles, room);
    }

    // Step 4: 用走廊连接房间
    for (let i = 0; i < rooms.length - 1; i++) {
      this.connectRooms(tiles, rooms[i], rooms[i + 1]);
    }

    // Step 5: 设置起始房间
    const startRoom = rooms[0];
    startRoom.type = 'start';
    const startX = Math.floor(startRoom.x + startRoom.width / 2);
    const startY = Math.floor(startRoom.y + startRoom.height / 2);
    tiles[startY][startX].type = 'start';

    // Step 6: 设置 Boss 房间(最后一个房间)
    const bossRoom = rooms[rooms.length - 1];
    bossRoom.type = 'boss';
    const bossX = Math.floor(bossRoom.x + bossRoom.width / 2);
    const bossY = Math.floor(bossRoom.y + bossRoom.height / 2);
    tiles[bossY][bossX].type = 'boss';

    // Step 7: 在中间房间放置特殊格子
    for (let i = 1; i < rooms.length - 1; i++) {
      this.populateRoom(tiles, rooms[i], config);
    }

    return {
      width: mapWidth,
      height: mapHeight,
      tiles,
      rooms,
      playerStart: { x: startX, y: startY },
    };
  }

  /** 随机生成不重叠的房间 */
  private static generateRooms(mapW: number, mapH: number, count: number): Room[] {
    const rooms: Room[] = [];
    const maxAttempts = 200;
    let attempts = 0;

    while (rooms.length < count && attempts < maxAttempts) {
      attempts++;
      const w = this.randInt(3, 6);
      const h = this.randInt(3, 5);
      const x = this.randInt(1, mapW - w - 2);
      const y = this.randInt(1, mapH - h - 2);

      // 检查重叠(含间距)
      const overlaps = rooms.some(
        (r) => x < r.x + r.width + 2 && x + w + 2 > r.x && y < r.y + r.height + 2 && y + h + 2 > r.y,
      );

      if (!overlaps) {
        rooms.push({ x, y, width: w, height: h, type: 'normal' });
      }
    }

    return rooms;
  }

  /** 将房间区域刻为地板 */
  private static carveRoom(tiles: Tile[][], room: Room): void {
    for (let y = room.y; y < room.y + room.height; y++) {
      for (let x = room.x; x < room.x + room.width; x++) {
        tiles[y][x].type = 'floor';
      }
    }
  }

  /** 用 L 形走廊连接两个房间的中心点 */
  private static connectRooms(tiles: Tile[][], a: Room, b: Room): void {
    const ax = Math.floor(a.x + a.width / 2);
    const ay = Math.floor(a.y + a.height / 2);
    const bx = Math.floor(b.x + b.width / 2);
    const by = Math.floor(b.y + b.height / 2);

    // 先水平后垂直
    const startX = Math.min(ax, bx);
    const endX = Math.max(ax, bx);
    for (let x = startX; x <= endX; x++) {
      tiles[ay][x].type = 'floor';
    }

    const startY = Math.min(ay, by);
    const endY = Math.max(ay, by);
    for (let y = startY; y <= endY; y++) {
      tiles[y][bx].type = 'floor';
    }
  }

  /** 在房间中随机放置特殊格子 */
  private static populateRoom(tiles: Tile[][], room: Room, config: DungeonLevelConfig): void {
    const floors: Tile[] = [];
    for (let y = room.y; y < room.y + room.height; y++) {
      for (let x = room.x; x < room.x + room.width; x++) {
        if (tiles[y][x].type === 'floor') floors.push(tiles[y][x]);
      }
    }

    // 打乱顺序
    this.shuffle(floors);

    let idx = 0;
    const place = (type: TileType, chance: number): void => {
      if (idx >= floors.length) return;
      if (Math.random() < chance && floors.length > 2) {
        floors[idx].type = type;
        idx++;
      }
    };

    place('enemy', config.enemyChance);
    place('enemy', config.enemyChance);
    place('treasure', config.treasureChance);
    place('rest', config.restChance);
    place('shop', config.shopChance);
    // Place random event tiles
    if (config.eventChance > 0) {
      const placeEvent = (): void => {
        if (idx >= floors.length) return;
        if (Math.random() < config.eventChance && floors.length > 2) {
          floors[idx].type = 'event';
          const eventIds: EventId[] = ['trap', 'shrine', 'gamble', 'mystery'];
          floors[idx].eventId = eventIds[Math.floor(Math.random() * eventIds.length)];
          idx++;
        }
      };
      placeEvent();
      placeEvent(); // Up to 2 events per room
    }
  }

  /** 洗牌(Fisher-Yates) */
  private static shuffle<T>(arr: T[]): void {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
  }

  /** 随机整数 [min, max] */
  private static randInt(min: number, max: number): number {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }
}
