import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  worker: {
    format: 'es',
  },
  optimizeDeps: {
    exclude: [
      '@jsquash/avif',
      '@jsquash/jpeg',
      '@jsquash/jxl',
      '@jsquash/png',
      '@jsquash/webp',
      'libheif-js',
    ],
  },
  build: {
    target: 'es2022',
    outDir: 'dist',
    emptyOutDir: true,
    chunkSizeWarningLimit: 2500,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/ag-psd')) return 'codec-psd';
          if (id.includes('node_modules/libheif-js')) return 'codec-heif';
          if (id.includes('node_modules/utif2')) return 'codec-tiff';
          if (id.includes('node_modules/exifr')) return 'codec-exif';
          if (id.includes('node_modules/pica')) return 'codec-pica';
          return undefined;
        },
      },
    },
  },
  server: {
    port: 5173,
    strictPort: false,
  },
});
