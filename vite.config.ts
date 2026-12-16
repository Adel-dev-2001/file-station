import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig, loadEnv } from 'vite';

import { inlineThemeInitPlugin } from './vite.theme-init';

import type { Plugin } from 'vite';

// Mirror GitHub Pages static hosting during `vite preview` by serving dist/404.html
// with HTTP 404 for unknown paths instead of Vite's default 200 SPA fallback.
function githubPages404PreviewPlugin(): Plugin {
  return {
    name: 'github-pages-404-preview',
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        const pathname = (req.url ?? '/').split('?')[0];
        const base = server.config.base;
        if (!pathname.startsWith(base)) {
          next();
          return;
        }
        const rel = pathname.slice(base.length).replace(/^\/+/, '');
        const distDir = path.resolve(__dirname, 'dist');
        const isExistingFile = (target: string): boolean => {
          const resolved = path.resolve(distDir, target);
          return (
            (resolved === distDir ||
              resolved.startsWith(`${distDir}${path.sep}`)) &&
            fs.existsSync(resolved) &&
            fs.statSync(resolved).isFile()
          );
        };
        const exists = rel
          ? isExistingFile(rel) || isExistingFile(path.join(rel, 'index.html'))
          : isExistingFile('index.html');
        if (exists) {
          next();
          return;
        }
        const notFoundFile = path.join(distDir, '404.html');
        if (fs.existsSync(notFoundFile)) {
          res.statusCode = 404;
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.end(fs.readFileSync(notFoundFile));
          return;
        }
        next();
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  return {
    base:
      process.env.VITE_BASE_PATH ||
      env.VITE_BASE_PATH ||
      (mode === 'development' ? '/' : '/file-station/'),
    plugins: [
      react(),
      tailwindcss(),
      inlineThemeInitPlugin(),
      githubPages404PreviewPlugin(),
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            const normalized = id.replace(/\\/g, '/');
            if (normalized.includes('/node_modules/pdf-lib/')) {
              return 'vendor-pdf';
            }
            if (normalized.includes('/node_modules/qrcode.react/')) {
              return 'vendor-qr';
            }
            if (normalized.includes('/node_modules/lucide-react/')) {
              return 'vendor-icons';
            }
            if (
              normalized.includes('/node_modules/i18next/') ||
              normalized.includes('/node_modules/react-i18next/')
            ) {
              return 'vendor-i18n';
            }
            if (
              normalized.includes('/node_modules/react/') ||
              normalized.includes('/node_modules/react-dom/') ||
              normalized.includes('/node_modules/react-router/') ||
              normalized.includes('/node_modules/react-router-dom/') ||
              normalized.includes('/node_modules/scheduler/')
            ) {
              return 'vendor-react';
            }
          },
        },
      },
      chunkSizeWarningLimit: 600,
    },
  };
});
