import type { Plugin, ViteDevServer } from 'vite';
import { createApp } from './app';

export function apiPlugin(): Plugin {
  return {
    name: 'api-server',
    configureServer(server: ViteDevServer) {
      const app = createApp();
      // Mount Express app as Vite middleware (before Vite's own middleware)
      server.middlewares.use(app);
    },
  };
}
