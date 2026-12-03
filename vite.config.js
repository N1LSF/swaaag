import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/* Сайт живёт на своём домене, поэтому base всегда "/". Переменная окружения
   здесь не годится: Git Bash на Windows превращает VITE_BASE="/" в путь
   к своей установке, и все ассеты ломаются. */
export default defineConfig({
  plugins: [react()],
  base: '/',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
  },
  server: {
    host: '127.0.0.1',
    port: 4711,
    strictPort: true,
  },
});
