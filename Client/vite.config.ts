import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const rawApiUrl = process.env.VITE_API_URL || process.env.VITE_API_BASE_URL || env.VITE_API_URL || env.VITE_API_BASE_URL || 'http://localhost:5000';
  const apiTarget = /^https?:\/\//.test(rawApiUrl) ? rawApiUrl.replace(/\/api\/?$/, '').replace(/\/+$/, '') : 'http://localhost:5000';
  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: apiTarget,
          changeOrigin: true,
        },
        '/uploads': {
          target: apiTarget,
          changeOrigin: true,
        },
      },
    },
  };
});
