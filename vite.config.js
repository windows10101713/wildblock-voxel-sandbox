import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    host: '0.0.0.0',
    strictPort: true
  },
  build: {
    target: 'es2022',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          'three-vendor': ['three']
        }
      }
    }
  }
});
