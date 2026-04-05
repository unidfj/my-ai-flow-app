import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

// https://vitejs.dev/config
export default defineConfig(async () => {
  const tailwindcss = (await import('@tailwindcss/vite')).default;

  return {
    root: path.resolve(__dirname, 'src', 'renderer'),
    plugins: [react(), tailwindcss()],
    build: {
      outDir: path.resolve(__dirname, '.vite/build/renderer/main_window'),
      emptyOutDir: true,
      rollupOptions: {
        input: path.resolve(__dirname, 'src', 'renderer', 'index.html'),
      },
    },
  };
});
