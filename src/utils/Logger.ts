/**
 * 极简日志器。
 * DEV 日志在生产构建会被 Vite 静态求值为 false,整条调用可被 Tree-shaking 剔除。
 */
const isDev = import.meta.env.DEV;

export const Logger = {
  info: (...args: unknown[]): void => {
    if (isDev) console.log('%c[GAME]', 'color:#d4af37;font-weight:bold', ...args);
  },
  warn: (...args: unknown[]): void => {
    console.warn('[GAME]', ...args);
  },
  error: (...args: unknown[]): void => {
    console.error('[GAME]', ...args);
  },
};
