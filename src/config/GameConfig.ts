/**
 * Global Game Config - Data-driven hub
 */

export const GAME_WIDTH = 1280;
export const GAME_HEIGHT = 720;

export const BG_COLOR = '#0a0c12';

export const COLORS = {
  gold: 0xc9a84c,
  wood: 0x5b9a6f,
  water: 0x4a8db7,
  fire: 0xc94a3a,
  earth: 0x9c7a50,
  ink: 0x0a0c12,
  inkLight: 0x151820,
  parchment: 0x1a1d28,
  panelBg: 0x12151e,
  panelBorder: 0x3a3428,
  goldBright: 0xe8c36a,
  goldDark: 0x8a7030,
  jade: 0x6aad8e,
  cinnabar: 0xc4463a,
  mist: 0x8899aa,
  text: 0xf0e6d0,
  subText: 0x7a8090,
  danger: 0xd94040,
  // --- v2 palette additions ---
  deepInk: 0x06080e,
  panelHighlight: 0x4a4230,
  softGold: 0xd4b86a,
  crimson: 0xa03030,
  spiritBlue: 0x6ab8e8,
  spiritPurple: 0x8a6abf,
  warmWhite: 0xfff8e8,
  shadowBlue: 0x1a2030,
  tileDark: 0x0e1018,
  tileLight: 0x181c28,
  fogEdge: 0x0d0f16,
  hpGreen: 0x58b070,
  hpYellow: 0xc8b040,
  hpRed: 0xc04040,
  manaBlue: 0x5090d0,
} as const;

export const SCENE_KEYS = {
  BOOT: 'Boot',
  PRELOAD: 'Preload',
  MAIN_MENU: 'MainMenu',
  DUNGEON: 'Dungeon',
  BATTLE: 'Battle',
} as const;

export const FONT_CN = '"Noto Serif SC", "STKaiti", "KaiTi", serif';
export const FONT_UI = '"Noto Sans SC", "Microsoft YaHei", sans-serif';
