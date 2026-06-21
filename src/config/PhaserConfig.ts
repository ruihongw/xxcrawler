import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, BG_COLOR, SCENE_KEYS } from './GameConfig';
import { BootScene } from '../scenes/BootScene';
import { PreloadScene } from '../scenes/PreloadScene';
import { MainMenuScene } from '../scenes/MainMenuScene';
import { DungeonScene } from '../scenes/DungeonScene';
import { BattleScene } from '../scenes/BattleScene';

/**
 * 组装 Phaser.Core.GameConfig。
 *
 * 响应式缩放方案:
 *   mode = FIT          → 等比缩放,完整显示(保留黑边),适配 PC + 移动端
 *   autoCenter = BOTH   → 居中
 *   width/height        → 逻辑分辨率,场景内统一使用该坐标系
 *
 * 注册的场景顺序即首次启动顺序,Boot 自行 start 到 Preload。
 */
export const createPhaserConfig = (): Phaser.Types.Core.GameConfig => ({
  type: Phaser.AUTO, // 优先 WebGL,失败回退 Canvas
  parent: 'game-container',
  backgroundColor: BG_COLOR,
  pixelArt: false, // 矢量/色块占位,无需像素化
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
  },
  // 场景顺序:Boot → (start) → Preload → MainMenu → Dungeon ↔ Battle
  scene: [
    new BootScene(SCENE_KEYS.BOOT),
    new PreloadScene(SCENE_KEYS.PRELOAD),
    new MainMenuScene(SCENE_KEYS.MAIN_MENU),
    new DungeonScene(SCENE_KEYS.DUNGEON),
    new BattleScene(SCENE_KEYS.BATTLE),
  ],
});
