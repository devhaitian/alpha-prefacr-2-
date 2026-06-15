import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import app from './server/app';

async function startServer() {
  const PORT = 3000;

  // Vite development integration or production static serving
  if (process.env.NODE_ENV !== 'production') {
    console.log('[Server] Mounting Vite Middleware for Development...');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    console.log('[Server] Serving production builds from dist...');
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    // Serve index.html for SPA page paths
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Server] Alpha PREFAC Backend server up and running on dev port: ${PORT}`);
    console.log(`[Server] Local URL: http://localhost:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error('[Server Error] Failed to start server:', error);
});
