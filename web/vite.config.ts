import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const apiTarget = env.VITE_API_URL || env.API_PROXY_TARGET;

  return {
    plugins: [react()],
    publicDir: '../public',
    base: '/',
    build: {
      outDir: 'dist',
      emptyOutDir: true,
    },
    server: apiTarget
      ? {
          proxy: {
            '/v1': apiTarget,
            '/health': apiTarget,
            '/docs': apiTarget,
            '/openapi.yaml': apiTarget,
          },
        }
      : undefined,
  };
});
