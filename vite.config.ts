import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

const zhipuProxy = {
  '/zhipu-api': {
    target: 'https://open.bigmodel.cn',
    changeOrigin: true,
    rewrite: (path: string) => path.replace(/^\/zhipu-api/, '/api/paas/v4'),
  },
};

export default defineConfig({
  base: './',
  plugins: [react(), viteSingleFile({ removeViteModuleLoader: true })],
  build: {
    target: 'esnext',
    assetsInlineLimit: 100_000_000,
    cssCodeSplit: false,
    chunkSizeWarningLimit: 100_000,
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
    proxy: zhipuProxy,
  },
  preview: {
    host: '127.0.0.1',
    port: 4173,
    proxy: zhipuProxy,
  },
});
