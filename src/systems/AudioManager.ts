/**
 * 音频管理器 —— Web Audio API 程序化生成中式玄幻音效
 *
 * 使用五声音阶(宫商角徵羽)生成BGM旋律,
 * 以及各类战斗/界面音效。
 */

type BGMType = 'menu' | 'dungeon' | 'battle' | 'none';

class AudioManagerImpl {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private currentBGM: BGMType = 'none';
  private bgmInterval: ReturnType<typeof setInterval> | null = null;
  private bgmNodes: OscillatorNode[] = [];
  private muted = false;

  private getContext(): AudioContext {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.5;
      this.masterGain.connect(this.ctx.destination);
      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = 0.3;
      this.bgmGain.connect(this.masterGain);
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.6;
      this.sfxGain.connect(this.masterGain);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  /** 切换BGM */
  playBGM(type: BGMType): void {
    if (this.currentBGM === type) return;
    this.stopBGM();
    if (type === 'none' || this.muted) return;
    this.currentBGM = type;
    const ctx = this.getContext();
    if (!this.bgmGain) return;

    switch (type) {
      case 'menu': this.startMenuBGM(ctx); break;
      case 'dungeon': this.startDungeonBGM(ctx); break;
      case 'battle': this.startBattleBGM(ctx); break;
    }
  }

  stopBGM(): void {
    if (this.bgmInterval) { clearInterval(this.bgmInterval); this.bgmInterval = null; }
    for (const node of this.bgmNodes) {
      try { node.stop(); } catch { /* ignore */ }
    }
    this.bgmNodes = [];
    this.currentBGM = 'none';
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain) this.masterGain.gain.value = muted ? 0 : 0.5;
    if (muted) this.stopBGM();
  }

  // ====== BGM 生成 ======

  /** 五声音阶频率 (宫商角徵羽 C D E G A) */
  private readonly PENTA = [261.6, 293.7, 329.6, 392.0, 440.0, 523.3, 587.3, 659.3];
  private readonly PENTA_LOW = [130.8, 146.8, 164.8, 196.0, 220.0];

  private playNote(ctx: AudioContext, freq: number, startTime: number, duration: number, type: OscillatorType = 'sine', vol = 0.15, dest?: AudioNode): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, startTime);
    gain.gain.linearRampToValueAtTime(vol, startTime + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
    osc.connect(gain);
    gain.connect(dest ?? this.bgmGain!);
    osc.start(startTime);
    osc.stop(startTime + duration);
    this.bgmNodes.push(osc);
  }

  /** 菜单BGM: 悠远的古筝意境 */
  private startMenuBGM(ctx: AudioContext): void {
    const playPhrase = () => {
      if (this.currentBGM !== 'menu') return;
      const now = ctx.currentTime;
      // Drone bass
      this.playNote(ctx, 130.8, now, 4, 'sine', 0.06);
      // Melody notes
      const melody = [0, 2, 4, 3, 2, 4, 5, 4, 2, 0];
      let t = 0;
      for (const idx of melody) {
        const freq = this.PENTA[idx]!;
        const dur = 0.3 + Math.random() * 0.2;
        this.playNote(ctx, freq, now + t, dur + 0.5, 'triangle', 0.1);
        t += dur;
      }
    };
    playPhrase();
    this.bgmInterval = setInterval(playPhrase, 4500);
  }

  /** 地牢BGM: 幽暗神秘氛围 — 低频呍哮+稀疏音符+幽远回响 */
  private startDungeonBGM(ctx: AudioContext): void {
    const playPhrase = () => {
      if (this.currentBGM !== 'dungeon') return;
      const now = ctx.currentTime;
      // Low drone (deep, ominous)
      this.playNote(ctx, 65.4, now, 6, 'sine', 0.08);
      this.playNote(ctx, 98.0, now, 6, 'sine', 0.04);
      // Sparse haunting notes (minor intervals)
      const notes = [0, 2, 4, 3, 1];
      let t = 0;
      for (const idx of notes) {
        const freq = this.PENTA_LOW[idx % this.PENTA_LOW.length]!;
        this.playNote(ctx, freq, now + t, 1.0 + Math.random() * 0.5, 'sine', 0.07);
        t += 0.8 + Math.random() * 0.4;
      }
      // Eerie high-register whisper (distant, ghostly)
      const eerieNotes = [659.3, 784.0, 659.3, 523.3];
      const eerieIdx = Math.floor(Math.random() * eerieNotes.length);
      this.playNote(ctx, eerieNotes[eerieIdx]!, now + 2 + Math.random(), 2.5, 'sine', 0.015);
    };
    playPhrase();
    this.bgmInterval = setInterval(playPhrase, 6000);
  }

  /** 战斗BGM: 紧张激昂的节奏 — 高频旋律+驱动节奏+打击乐 */
  private startBattleBGM(ctx: AudioContext): void {
    // C minor pentatonic scale (higher register for intensity)
    const MINOR_PENTA = [523.3, 622.3, 698.5, 784.0, 932.3, 1046.5];
    const playPhrase = () => {
      if (this.currentBGM !== 'battle') return;
      const now = ctx.currentTime;
      // Driving bass drum pattern (8 hits over 1.5s)
      for (let i = 0; i < 8; i++) {
        const t = now + i * 0.1875;
        this.playPercussion(ctx, t, i % 2 === 0 ? 0.08 : 0.04);
      }
      // Fast ascending arpeggios (2 sets)
      const arp1 = [0, 2, 4, 5, 4, 2, 0, 1, 3, 5, 4, 2];
      let t = 0;
      for (const idx of arp1) {
        const freq = MINOR_PENTA[idx % MINOR_PENTA.length]!;
        this.playNote(ctx, freq, now + t, 0.1, 'square', 0.06);
        // Harmony layer (fifth above)
        if (idx % 3 === 0) {
          this.playNote(ctx, freq * 1.5, now + t, 0.08, 'sine', 0.03);
        }
        t += 0.125;
      }
      // Tension riser (ascending sweep)
      for (let i = 0; i < 4; i++) {
        this.playNote(ctx, MINOR_PENTA[i]! * 2, now + 1.5 + i * 0.06, 0.12, 'sawtooth', 0.02);
      }
    };
    playPhrase();
    this.bgmInterval = setInterval(playPhrase, 1800);
  }

  /** 打击乐: 噪声爆发模拟鼓点 */
  private playPercussion(ctx: AudioContext, startTime: number, vol: number): void {
    const bufferSize = ctx.sampleRate * 0.05;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.3));
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.06);
    // Bandpass filter for punchier sound
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 800;
    filter.Q.value = 1.5;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmGain!);
    source.start(startTime);
    source.stop(startTime + 0.08);
  }

  // ====== 音效 ======

  private playSFX(freq: number, duration: number, type: OscillatorType = 'sine', vol = 0.3, freqEnd?: number): void {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!this.sfxGain) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (freqEnd) osc.frequency.linearRampToValueAtTime(freqEnd, ctx.currentTime + duration);
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + duration);
  }

  /** 出牌音效: 清脆弹拨 */
  playCard(): void {
    this.playSFX(523, 0.15, 'triangle', 0.25);
    this.playSFX(659, 0.1, 'triangle', 0.15);
  }

  /** 连击触发: 华丽的和弦 */
  playCombo(isGenerative: boolean): void {
    if (isGenerative) {
      // 相生: 和谐上升音
      this.playSFX(392, 0.3, 'sine', 0.3);
      setTimeout(() => this.playSFX(523, 0.3, 'sine', 0.25), 100);
      setTimeout(() => this.playSFX(659, 0.4, 'sine', 0.2), 200);
    } else {
      // 相克: 激烈的碰撞音
      this.playSFX(440, 0.2, 'sawtooth', 0.3, 880);
      setTimeout(() => this.playSFX(660, 0.15, 'square', 0.2), 80);
    }
  }

  /** 受击音效 */
  playHit(): void {
    this.playSFX(200, 0.15, 'sawtooth', 0.2, 80);
  }

  /** 治疗音效: 温柔上升 */
  playHeal(): void {
    this.playSFX(440, 0.3, 'sine', 0.2, 660);
    setTimeout(() => this.playSFX(550, 0.3, 'sine', 0.15, 770), 150);
  }

  /** 胜利音效: 凯旋号角 */
  playVictory(): void {
    const notes = [392, 523, 659, 784];
    notes.forEach((f, i) => {
      setTimeout(() => this.playSFX(f, 0.4, 'triangle', 0.25), i * 150);
    });
  }

  /** 失败音效: 低沉下行 */
  playDefeat(): void {
    this.playSFX(330, 0.5, 'sine', 0.2, 165);
    setTimeout(() => this.playSFX(220, 0.8, 'sine', 0.15, 110), 300);
  }

  /** 升级音效: 灵气升腾 */
  playLevelUp(): void {
    const notes = [523, 659, 784, 1047];
    notes.forEach((f, i) => {
      setTimeout(() => this.playSFX(f, 0.35, 'sine', 0.2), i * 120);
    });
  }

  /** UI点击 */
  playClick(): void {
    this.playSFX(800, 0.05, 'square', 0.1);
  }

  /** 购买/获得 */
  playPurchase(): void {
    this.playSFX(523, 0.1, 'triangle', 0.2);
    setTimeout(() => this.playSFX(784, 0.15, 'triangle', 0.2), 80);
  }
}

/** 全局单例 */
export const AudioManager = new AudioManagerImpl();
