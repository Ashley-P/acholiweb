import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // Preserve the browser's Host so the backend can enforce same-origin writes.
      '/api': { target: 'http://127.0.0.1:3001', changeOrigin: false },
    },
  },
});
