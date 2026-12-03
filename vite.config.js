import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/* На GitHub Pages сайт живёт в подпапке /<repo>/, поэтому base берётся из
   переменной окружения. Локально (npm run dev) base = '/'. */
export default defineConfig(({ command }) => ({
  plugins: [react()],
  base: command === 'build' ? process.env.VITE_BASE || '/' : '/',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
  },
  server: {
    host: '127.0.0.1',
    port: 4711,
    strictPort: true,
  },
}));
