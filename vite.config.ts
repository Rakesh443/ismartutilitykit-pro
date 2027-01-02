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
      'flashraw',
      '@huggingface/transformers',
      '@mediapipe/tasks-vision',
      '@neslinesli93/qpdf-wasm',
      'sql.js',
      '@ffmpeg/ffmpeg',
      '@ffmpeg/util',
    ],
  },
  build: {
    target: 'es2022',
    outDir: 'dist',
    emptyOutDir: true,
    chunkSizeWarningLimit: 3000,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/ag-psd')) return 'codec-psd';
          if (id.includes('node_modules/libheif-js')) return 'codec-heif';
          if (id.includes('node_modules/utif2')) return 'codec-tiff';
          if (id.includes('node_modules/exifr')) return 'codec-exif';
          if (id.includes('node_modules/pica')) return 'codec-pica';
          if (id.includes('node_modules/flashraw')) return 'codec-raw';
          if (id.includes('node_modules/@neslinesli93/qpdf-wasm')) return 'codec-qpdf';
          if (id.includes('node_modules/sql.js')) return 'codec-sqljs';
          if (id.includes('node_modules/exceljs')) return 'codec-exceljs';
          if (id.includes('node_modules/papaparse')) return 'codec-papaparse';
          if (id.includes('node_modules/@breezystack/lamejs')) return 'codec-lamejs';
          if (id.includes('node_modules/@ffmpeg/')) return 'video-ffmpeg';
          if (id.includes('node_modules/culori')) return 'design-culori';
          if (id.includes('node_modules/@noble/')) return 'sec-noble';
          if (id.includes('node_modules/prettier/plugins/')) return undefined; // keep each Prettier parser plugin its own dynamic chunk
          if (id.includes('node_modules/prettier')) return 'dev-prettier';
          if (id.includes('node_modules/ajv')) return 'dev-ajv';
          if (id.includes('node_modules/js-yaml')) return 'dev-yaml';
          if (id.includes('node_modules/diff')) return 'dev-diff';
          if (id.includes('node_modules/tesseract.js')) return 'ai-tesseract';
          if (id.includes('node_modules/@mediapipe/tasks-vision')) return 'ai-mediapipe';
          if (id.includes('node_modules/@huggingface/transformers')) return 'ai-transformers';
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
