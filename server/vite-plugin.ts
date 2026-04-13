import type { Plugin, ViteDevServer } from 'vite';
import type { Request, Response, NextFunction } from 'express';
import { createApp } from './app';

export function apiPlugin(): Plugin {
  return {
    name: 'api-server',
    configureServer(server: ViteDevServer) {
      const app = createApp();

      // Catch unhandled errors so they don't crash the Vite dev server
      app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
        console.error('[api]', err.message);
        if (!res.headersSent) {
          res.status(500).json({ error: '伺服器內部錯誤' });
        }
      });

      server.middlewares.use(app);
    },
  };
}
