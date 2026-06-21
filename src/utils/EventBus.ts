import Phaser from 'phaser';

/**
 * 全局事件总线 —— 单例。
 *
 * 用途:
 *  1. 场景之间通信(避免直接耦合 SceneManager)。
 *  2. Phase 4: Canvas(Phaser) ↔ DOM(HTML/CSS 覆盖层)双向通信。
 *
 * 用法:
 *   EventBus.emit('open-deck-panel', deckData);
 *   EventBus.on('close-deck-panel', () => { ... });
 */
export const EventBus = new Phaser.Events.EventEmitter();
