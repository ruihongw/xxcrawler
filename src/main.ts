import Phaser from 'phaser';
import { createPhaserConfig } from './config/PhaserConfig';
import { Logger } from './utils/Logger';

// 唯一的 Phaser.Game 实例(导出便于控制台调试)
export const game = new Phaser.Game(createPhaserConfig());

Logger.info('引擎启动,Phaser 版本:', Phaser.VERSION);

// ========== iOS Safari 移动端适配 ==========

// 1. 解锁 AudioContext(iOS 要求用户交互后才能播放音频)
const unlockAudio = (): void => {
  const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
  ctx.resume().catch(() => { /* ignore */ });
  document.removeEventListener('touchstart', unlockAudio);
  document.removeEventListener('touchend', unlockAudio);
};
document.addEventListener('touchstart', unlockAudio, { passive: true });
document.addEventListener('touchend', unlockAudio, { passive: true });

// 2. 阻止 iOS Safari 下拉刷新和橡皮筋滚动
document.addEventListener('touchmove', (e: TouchEvent) => {
  if (e.target === document.body || e.target === document.documentElement) {
    e.preventDefault();
  }
}, { passive: false });

// 3. 阻止双击缩放(iOS Safari)
let lastTouchEnd = 0;
document.addEventListener('touchend', (e: TouchEvent) => {
  const now = Date.now();
  if (now - lastTouchEnd <= 300) e.preventDefault();
  lastTouchEnd = now;
}, { passive: false });
