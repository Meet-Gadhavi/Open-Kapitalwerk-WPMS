import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { createSetupMiddleware } from './scripts/setup-engine.mjs';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'open-kapitalwerk-setup-bridge',
      configureServer(server) {
        server.middlewares.use(createSetupMiddleware(process.cwd()));
      },
    },
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
