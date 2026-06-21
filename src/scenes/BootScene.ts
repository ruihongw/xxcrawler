/**
 * BootScene —— 启动场景
 * 仅负责跳转到 Preload,预留扩展(如检测 localStorage 存档)。
 */
import Phaser from 'phaser';
import { SCENE_KEYS } from '../config/GameConfig';

export class BootScene extends Phaser.Scene {
  constructor(key: string) {
    super({ key });
  }

  create(): void {
    this.scene.start(SCENE_KEYS.PRELOAD);
  }
}
