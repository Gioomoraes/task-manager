import { Elysia } from 'elysia';
import { db } from '../db/schema';

export const metaRoutes = new Elysia({ prefix: '/api' })
  .get('/categories', () => {
    return db.query('SELECT * FROM categories ORDER BY name').all();
  })
  .get('/priorities', () => {
    return db.query('SELECT * FROM priorities ORDER BY level').all();
  });
