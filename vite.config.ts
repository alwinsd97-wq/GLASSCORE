import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig(({ mode }) => ({
  plugins: [react(), ...(mode === 'standalone' ? [viteSingleFile(), {
    name: 'embed-inter-license',
    transformIndexHtml(html: string) {
      const license = readFileSync('public/Inter-OFL.txt', 'utf8');
      return html.replace('</body>', '<template id="inter-license">' + license + '</template></body>');
    },
  }] : [])],
  clearScreen: false,
  server: { port: 1420, strictPort: true },
  envPrefix: ['VITE_', 'TAURI_ENV_*'],
  build: {
    outDir: mode === 'standalone' ? 'standalone' : 'dist',
    target: process.env.TAURI_ENV_PLATFORM === 'windows' ? 'chrome105' : 'safari13',
  },
}));
