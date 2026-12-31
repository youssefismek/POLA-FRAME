import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';

// Site pages:
//   /         -> index.html         (static landing page, works without JavaScript)
//   /editor/  -> editor/index.html  (the React photo editor)
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
  build: {
    rollupOptions: {
      input: {
        main: path.resolve(__dirname, 'index.html'),
        editor: path.resolve(__dirname, 'editor/index.html'),
        privacy: path.resolve(__dirname, 'privacy/index.html'),
        terms: path.resolve(__dirname, 'terms/index.html'),
        vintage: path.resolve(__dirname, 'vintage-photo-filter/index.html'),
        mockups: path.resolve(__dirname, 'photo-mockups/index.html'),
        birthday: path.resolve(__dirname, 'birthday-photo-maker/index.html'),
        valentine: path.resolve(__dirname, 'valentine-photo-frame/index.html'),
        disposable: path.resolve(__dirname, 'disposable-camera-filter/index.html'),
        printable: path.resolve(__dirname, 'printable-photo-frames/index.html'),
      },
    },
  },
});
