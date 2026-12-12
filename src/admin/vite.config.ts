import { fileURLToPath } from 'node:url';
import { defineConfig, mergeConfig } from 'vite';
import portalConfig from '../../vite.config';

// Opt-in multi-page build while shared Vite configuration is coordinated.
export default mergeConfig(portalConfig, defineConfig({
  build: {
    rollupOptions: {
      input: {
        portal: fileURLToPath(new URL('../../index.html', import.meta.url)),
        admin: fileURLToPath(new URL('../../admin.html', import.meta.url)),
        correction: fileURLToPath(new URL('../../correction.html', import.meta.url)),
      },
    },
  },
}));
