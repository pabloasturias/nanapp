import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  return {
    base: './',
    optimizeDeps: { entries: ['index.html'] },
    server: {
      watch: { ignored: ['**/android/**','**/dist/**','**/tmp/**','**/output/**'] },
      port: 5000,
      host: '0.0.0.0',
      allowedHosts: true as any,
    },
    plugins: [
      react(),
      tailwindcss()
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      }
    }
  };
});
