import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (/\/node_modules\/(recharts|d3-[^/]+)\//.test(id)) return 'charts';
          if (id.includes('/node_modules/framer-motion/')) return 'motion';
          if (/\/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'react';
        }
      }
    }
  }
});
