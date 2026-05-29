TextDecoderStream;
import { Elysia } from 'elysia';
import { cors } from '@elysiajs/cors';
import { initDatabase } from './db/schema';
import { taskRoutes } from './routes/tasks';
import { commentRoutes } from './routes/comments';
import { metaRoutes } from './routes/meta';
import { join } from 'path';
import { readFileSync } from 'fs';

// Initialize database and seed data
initDatabase();

const publicDir = join(import.meta.dir, '../public');

const app = new Elysia()
  .use(cors())
  .use(taskRoutes)
  .use(commentRoutes)
  .use(metaRoutes)
  .get('/assets/*', async ({ params }) => {
    const requestedPath = (params as any)['*'];

    // Block path traversal attempts
    if (requestedPath.includes('..') || requestedPath.includes('\\')) {
      return new Response('Forbidden', { status: 403 });
    }

    const filePath = join(publicDir, 'assets', requestedPath);
    const file = Bun.file(filePath);
    const exists = await file.exists();
    if (!exists) return new Response('Not found', { status: 404 });

    const ext = filePath.split('.').pop();
    const mimeTypes: Record<string, string> = {
      js: 'application/javascript',
      css: 'text/css',
      map: 'application/json',
    };
    return new Response(file, {
      headers: { 'Content-Type': mimeTypes[ext || ''] || 'application/octet-stream' },
    });
  })
  .get('*', () => {
    const indexPath = join(publicDir, 'index.html');
    const html = readFileSync(indexPath, 'utf-8');
    return new Response(html, {
      headers: { 'Content-Type': 'text/html' },
    });
  })
  .listen(3000);

console.log(`🚀 Task Manager rodando em http://localhost:${app.server?.port}`);
