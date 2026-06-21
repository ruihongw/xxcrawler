import { defineConfig } from 'vite';

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  // GitHub Pages 部署时 base 需要设为仓库名路径
  // 开发模式保持 '/' 以便本地调试
  base: mode === 'production' ? '/xxcrawler/' : '/',
  build: {
    target: 'es2020',
    sourcemap: false,
  },
}));
