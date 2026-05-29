import { Elysia, t } from 'elysia';
import { db } from '../db/schema';

export const taskRoutes = new Elysia({ prefix: '/api/tasks' })
  .get('/', () => {
    const tasks = db
      .query(
        `
      SELECT t.*, p.name as priority_name, p.color as priority_color, p.level as priority_level,
             c.name as category_name, c.color as category_color
      FROM tasks t
      JOIN priorities p ON t.priority_id = p.id
      JOIN categories c ON t.category_id = c.id
      ORDER BY t.created_at DESC
    `,
      )
      .all();
    return tasks;
  })
  .get(
    '/:id',
    ({ params }) => {
      const task = db
        .query(
          `
      SELECT t.*, p.name as priority_name, p.color as priority_color, p.level as priority_level,
             c.name as category_name, c.color as category_color
      FROM tasks t
      JOIN priorities p ON t.priority_id = p.id
      JOIN categories c ON t.category_id = c.id
      WHERE t.id = ?
    `,
        )
        .get(params.id);
      if (!task) return new Response('Task not found', { status: 404 });
      return task;
    },
    { params: t.Object({ id: t.Numeric() }) },
  )
  .post(
    '/',
    ({ body }) => {
      const result = db
        .prepare(
          'INSERT INTO tasks (title, description, status, priority_id, category_id, due_date) VALUES (?, ?, ?, ?, ?, ?)',
        )
        .run(
          body.title,
          body.description || '',
          body.status || 'todo',
          body.priority_id,
          body.category_id,
          body.due_date || null,
        );

      const task = db
        .query(
          `
      SELECT t.*, p.name as priority_name, p.color as priority_color, p.level as priority_level,
             c.name as category_name, c.color as category_color
      FROM tasks t
      JOIN priorities p ON t.priority_id = p.id
      JOIN categories c ON t.category_id = c.id
      WHERE t.id = ?
    `,
        )
        .get(result.lastInsertRowid);
      return task;
    },
    {
      body: t.Object({
        title: t.String(),
        description: t.Optional(t.String()),
        status: t.Optional(t.String()),
        priority_id: t.Number(),
        category_id: t.Number(),
        due_date: t.Optional(t.Nullable(t.String())),
      }),
    },
  )
  .put(
    '/:id',
    ({ params, body }) => {
      const existing = db.query('SELECT * FROM tasks WHERE id = ?').get(params.id);
      if (!existing) return new Response('Task not found', { status: 404 });

      db.prepare(
        "UPDATE tasks SET title = ?, description = ?, status = ?, priority_id = ?, category_id = ?, due_date = ?, updated_at = datetime('now') WHERE id = ?",
      ).run(
        body.title,
        body.description || '',
        body.status,
        body.priority_id,
        body.category_id,
        body.due_date || null,
        params.id,
      );

      const task = db
        .query(
          `
      SELECT t.*, p.name as priority_name, p.color as priority_color, p.level as priority_level,
             c.name as category_name, c.color as category_color
      FROM tasks t
      JOIN priorities p ON t.priority_id = p.id
      JOIN categories c ON t.category_id = c.id
      WHERE t.id = ?
    `,
        )
        .get(params.id);
      return task;
    },
    {
      params: t.Object({ id: t.Numeric() }),
      body: t.Object({
        title: t.String(),
        description: t.Optional(t.String()),
        status: t.String(),
        priority_id: t.Number(),
        category_id: t.Number(),
        due_date: t.Optional(t.Nullable(t.String())),
      }),
    },
  )
  .patch(
    '/:id/status',
    ({ params, body }) => {
      const existing = db.query('SELECT * FROM tasks WHERE id = ?').get(params.id);
      if (!existing) return new Response('Task not found', { status: 404 });

      db.prepare("UPDATE tasks SET status = ?, updated_at = datetime('now') WHERE id = ?").run(
        body.status,
        params.id,
      );

      const task = db
        .query(
          `
      SELECT t.*, p.name as priority_name, p.color as priority_color, p.level as priority_level,
             c.name as category_name, c.color as category_color
      FROM tasks t
      JOIN priorities p ON t.priority_id = p.id
      JOIN categories c ON t.category_id = c.id
      WHERE t.id = ?
    `,
        )
        .get(params.id);
      return task;
    },
    {
      params: t.Object({ id: t.Numeric() }),
      body: t.Object({ status: t.String() }),
    },
  )
  .delete(
    '/:id',
    ({ params }) => {
      const existing = db.query('SELECT * FROM tasks WHERE id = ?').get(params.id);
      if (!existing) return new Response('Task not found', { status: 404 });
      db.prepare('DELETE FROM tasks WHERE id = ?').run(params.id);
      return { success: true };
    },
    { params: t.Object({ id: t.Numeric() }) },
  );
