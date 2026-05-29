import { Elysia, t } from 'elysia';
import { Database } from 'bun:sqlite';
import { join } from 'path';

// --- Types ---

export interface TestContext {
  app: Elysia;
  db: Database;
}

// --- Request Helpers ---

const BASE_URL = 'http://localhost';
const JSON_HEADERS = { 'Content-Type': 'application/json' };

export function get(path: string): Request {
  return new Request(`${BASE_URL}${path}`);
}

export function post(path: string, body: unknown): Request {
  return new Request(`${BASE_URL}${path}`, {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify(body),
  });
}

export function postRaw(path: string, rawBody: string): Request {
  return new Request(`${BASE_URL}${path}`, {
    method: 'POST',
    headers: JSON_HEADERS,
    body: rawBody,
  });
}

export function patch(path: string, body: unknown): Request {
  return new Request(`${BASE_URL}${path}`, {
    method: 'PATCH',
    headers: JSON_HEADERS,
    body: JSON.stringify(body),
  });
}

export function put(path: string, body: unknown): Request {
  return new Request(`${BASE_URL}${path}`, {
    method: 'PUT',
    headers: JSON_HEADERS,
    body: JSON.stringify(body),
  });
}

export function del(path: string): Request {
  return new Request(`${BASE_URL}${path}`, { method: 'DELETE' });
}

// --- Fixture Data ---

export const fixtures = {
  validTask: {
    title: 'Test task',
    priority_id: 1,
    category_id: 1,
  },
  validComment: {
    task_id: 1,
    content: 'A valid comment',
  },
  sqlInjectionTitle: "Robert'); DROP TABLE tasks;--",
  sqlInjectionComment: "'; DELETE FROM comments; --",
  xssScript: '<script>alert("XSS")</script>',
  xssImg: '<img src=x onerror=alert(1)>',
  nonExistentId: 99999,
} as const;

// --- Database Setup ---

export function createTestDb(): Database {
  const db = new Database(':memory:');
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec(`
    CREATE TABLE categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      color TEXT NOT NULL DEFAULT '#6366f1'
    );
    CREATE TABLE priorities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      level INTEGER NOT NULL,
      color TEXT NOT NULL
    );
    CREATE TABLE tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'todo' CHECK(status IN ('todo', 'in_progress', 'done')),
      priority_id INTEGER NOT NULL,
      category_id INTEGER NOT NULL,
      due_date TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (priority_id) REFERENCES priorities(id),
      FOREIGN KEY (category_id) REFERENCES categories(id)
    );
    CREATE TABLE comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      task_id INTEGER NOT NULL,
      content TEXT NOT NULL,
      author TEXT NOT NULL DEFAULT 'Usuário',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE
    );
  `);

  // Seed minimal data
  db.prepare('INSERT INTO priorities (name, level, color) VALUES (?, ?, ?)').run('Baixa', 1, '#22c55e');
  db.prepare('INSERT INTO priorities (name, level, color) VALUES (?, ?, ?)').run('Alta', 3, '#ef4444');
  db.prepare('INSERT INTO categories (name, color) VALUES (?, ?)').run('Trabalho', '#6366f1');
  db.prepare(
    'INSERT INTO tasks (title, description, status, priority_id, category_id) VALUES (?, ?, ?, ?, ?)',
  ).run('Test Task', 'A test task', 'todo', 1, 1);
  db.prepare('INSERT INTO comments (task_id, content, author) VALUES (?, ?, ?)').run(
    1,
    'Test comment',
    'Tester',
  );

  return db;
}

// --- App Factory ---

export function createTestApp(db: Database): Elysia {
  return new Elysia()
    .get('/api/tasks', () => {
      return db
        .query(
          `SELECT t.*, p.name as priority_name, p.color as priority_color, p.level as priority_level,
                  c.name as category_name, c.color as category_color
           FROM tasks t
           JOIN priorities p ON t.priority_id = p.id
           JOIN categories c ON t.category_id = c.id
           ORDER BY t.created_at DESC`,
        )
        .all();
    })
    .get(
      '/api/tasks/:id',
      ({ params }) => {
        const task = db
          .query(
            `SELECT t.*, p.name as priority_name, p.color as priority_color, p.level as priority_level,
                    c.name as category_name, c.color as category_color
             FROM tasks t
             JOIN priorities p ON t.priority_id = p.id
             JOIN categories c ON t.category_id = c.id
             WHERE t.id = ?`,
          )
          .get(params.id);
        if (!task) return new Response('Task not found', { status: 404 });
        return task;
      },
      { params: t.Object({ id: t.Numeric() }) },
    )
    .post(
      '/api/tasks',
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
            `SELECT t.*, p.name as priority_name, p.color as priority_color, p.level as priority_level,
                    c.name as category_name, c.color as category_color
             FROM tasks t
             JOIN priorities p ON t.priority_id = p.id
             JOIN categories c ON t.category_id = c.id
             WHERE t.id = ?`,
          )
          .get(result.lastInsertRowid);
        return task;
      },
      {
        body: t.Object({
          title: t.String({ minLength: 1, maxLength: 500 }),
          description: t.Optional(t.String({ maxLength: 5000 })),
          status: t.Optional(t.String()),
          priority_id: t.Number(),
          category_id: t.Number(),
          due_date: t.Optional(t.Nullable(t.String())),
        }),
      },
    )
    .patch(
      '/api/tasks/:id/status',
      ({ params, body }) => {
        const validStatuses = ['todo', 'in_progress', 'done'];
        if (!validStatuses.includes(body.status)) {
          return new Response(
            JSON.stringify({ error: 'Invalid status. Must be: todo, in_progress, done' }),
            { status: 400, headers: { 'Content-Type': 'application/json' } },
          );
        }

        const existing = db.query('SELECT * FROM tasks WHERE id = ?').get(params.id);
        if (!existing) return new Response('Task not found', { status: 404 });

        db.prepare("UPDATE tasks SET status = ?, updated_at = datetime('now') WHERE id = ?").run(
          body.status,
          params.id,
        );

        const task = db
          .query(
            `SELECT t.*, p.name as priority_name, p.color as priority_color, p.level as priority_level,
                    c.name as category_name, c.color as category_color
             FROM tasks t
             JOIN priorities p ON t.priority_id = p.id
             JOIN categories c ON t.category_id = c.id
             WHERE t.id = ?`,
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
      '/api/tasks/:id',
      ({ params }) => {
        const existing = db.query('SELECT * FROM tasks WHERE id = ?').get(params.id);
        if (!existing) return new Response('Task not found', { status: 404 });
        db.prepare('DELETE FROM tasks WHERE id = ?').run(params.id);
        return { success: true };
      },
      { params: t.Object({ id: t.Numeric() }) },
    )
    .get(
      '/api/comments/task/:taskId',
      ({ params }) => {
        return db
          .query('SELECT * FROM comments WHERE task_id = ? ORDER BY created_at DESC')
          .all(params.taskId);
      },
      { params: t.Object({ taskId: t.Numeric() }) },
    )
    .post(
      '/api/comments',
      ({ body }) => {
        const taskExists = db.query('SELECT id FROM tasks WHERE id = ?').get(body.task_id);
        if (!taskExists) {
          return new Response(
            JSON.stringify({ error: 'Task not found' }),
            { status: 404, headers: { 'Content-Type': 'application/json' } },
          );
        }

        const result = db
          .prepare('INSERT INTO comments (task_id, content, author) VALUES (?, ?, ?)')
          .run(body.task_id, body.content, body.author || 'Usuário');
        const comment = db.query('SELECT * FROM comments WHERE id = ?').get(result.lastInsertRowid);
        return comment;
      },
      {
        body: t.Object({
          task_id: t.Number(),
          content: t.String({ minLength: 1, maxLength: 2000 }),
          author: t.Optional(t.String({ maxLength: 100 })),
        }),
      },
    )
    .delete(
      '/api/comments/:id',
      ({ params }) => {
        const existing = db.query('SELECT * FROM comments WHERE id = ?').get(params.id);
        if (!existing) return new Response('Comment not found', { status: 404 });
        db.prepare('DELETE FROM comments WHERE id = ?').run(params.id);
        return { success: true };
      },
      { params: t.Object({ id: t.Numeric() }) },
    )
    .get('/assets/*', async ({ params }) => {
      const requestedPath = (params as any)['*'] as string;

      if (requestedPath.includes('..') || requestedPath.includes('\\')) {
        return new Response('Forbidden', { status: 403 });
      }

      const publicDir = join(import.meta.dir, '../public');
      const filePath = join(publicDir, 'assets', requestedPath);

      const file = Bun.file(filePath);
      const exists = await file.exists();
      if (!exists) {
        return new Response('Not found', { status: 404 });
      }

      const ext = filePath.split('.').pop();
      const mimeTypes: Record<string, string> = {
        js: 'application/javascript',
        css: 'text/css',
        map: 'application/json',
      };
      return new Response(file, {
        headers: { 'Content-Type': mimeTypes[ext || ''] || 'application/octet-stream' },
      });
    });
}
