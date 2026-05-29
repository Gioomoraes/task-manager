import { Elysia, t } from 'elysia';
import { db } from '../db/schema';

export const commentRoutes = new Elysia({ prefix: '/api/comments' })
  .get(
    '/task/:taskId',
    ({ params }) => {
      const comments = db
        .query('SELECT * FROM comments WHERE task_id = ? ORDER BY created_at DESC')
        .all(params.taskId);
      return comments;
    },
    { params: t.Object({ taskId: t.Numeric() }) },
  )
  .post(
    '/',
    ({ body }) => {
      const result = db
        .prepare('INSERT INTO comments (task_id, content, author) VALUES (?, ?, ?)')
        .run(body.task_id, body.content, body.author || 'Usuário');
      const comment = db.query('SELECT * FROM comments WHERE id = ?').get(result.lastInsertRowid);
      return comment;
    },
    {
      body: t.Object({
        task_id: t.Number(),
        content: t.String(),
        author: t.Optional(t.String()),
      }),
    },
  )
  .delete(
    '/:id',
    ({ params }) => {
      db.prepare('DELETE FROM comments WHERE id = ?').run(params.id);
      return { success: true };
    },
    { params: t.Object({ id: t.Numeric() }) },
  );
