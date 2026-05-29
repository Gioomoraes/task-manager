import { describe, it, expect, beforeAll, afterAll } from 'bun:test';
import { Database } from 'bun:sqlite';
import { Elysia } from 'elysia';
import {
  createTestDb,
  createTestApp,
  fixtures,
  get,
  post,
  postRaw,
  patch,
  put,
  del,
} from './fixtures';

/**
 * Security-focused tests for the Task Manager API.
 *
 * Covers:
 * - Path traversal attacks on static file serving
 * - Input validation (length limits, invalid data)
 * - Status enum enforcement
 * - XSS payload handling
 * - SQL injection attempts
 * - Non-existent resource handling
 * - Foreign key constraints
 * - HTTP method enforcement
 */

describe('Security Tests', () => {
  let app: Elysia;
  let db: Database;

  beforeAll(() => {
    db = createTestDb();
    app = createTestApp(db);
  });

  afterAll(() => {
    db.close();
  });

  describe('Path Traversal Protection', () => {
    it('should not serve files outside public/assets via ../ traversal', async () => {
      const response = await app.handle(get('/assets/../../../etc/passwd'));
      expect(response.status).not.toBe(200);
      expect([403, 404]).toContain(response.status);
    });

    it('should not serve files via backslash traversal', async () => {
      const response = await app.handle(get('/assets/..\\..\\etc\\passwd'));
      expect(response.status).not.toBe(200);
      expect([403, 404]).toContain(response.status);
    });

    it('should block traversal with encoded dots (%2e%2e)', async () => {
      const response = await app.handle(get('/assets/%2e%2e/%2e%2e/etc/passwd'));
      expect(response.status).not.toBe(200);
    });

    it('should return 404 without leaking paths for non-existent assets', async () => {
      const response = await app.handle(get('/assets/nonexistent.js'));
      expect(response.status).toBe(404);
      const body = await response.text();
      expect(body).not.toContain('\\Users\\');
      expect(body).not.toContain('/Users/');
      expect(body).not.toContain('ENOENT');
      expect(body).not.toContain('stack');
    });
  });

  describe('SQL Injection Prevention', () => {
    it('should handle SQL injection in task ID parameter', async () => {
      const response = await app.handle(get('/api/tasks/1; DROP TABLE tasks;--'));
      expect(response.status).not.toBe(200);
    });

    it('should safely handle SQL metacharacters in task title', async () => {
      const response = await app.handle(
        post('/api/tasks', {
          ...fixtures.validTask,
          title: fixtures.sqlInjectionTitle,
        }),
      );
      expect(response.status).toBe(200);

      const task = db.query('SELECT * FROM tasks WHERE title LIKE ?').get('%DROP TABLE%') as any;
      expect(task).not.toBeNull();
      expect(task.title).toBe(fixtures.sqlInjectionTitle);

      const count = db.query('SELECT COUNT(*) as count FROM tasks').get() as any;
      expect(count.count).toBeGreaterThan(0);
    });

    it('should safely handle SQL metacharacters in comment content', async () => {
      const response = await app.handle(
        post('/api/comments', {
          ...fixtures.validComment,
          content: fixtures.sqlInjectionComment,
          author: 'Attacker',
        }),
      );
      expect(response.status).toBe(200);

      const comments = db.query('SELECT * FROM comments').all();
      expect(comments.length).toBeGreaterThan(0);
    });
  });

  describe('Input Validation', () => {
    it('should reject task creation with empty title', async () => {
      const response = await app.handle(
        post('/api/tasks', { ...fixtures.validTask, title: '' }),
      );
      expect(response.status).toBe(422);
    });

    it('should reject task creation with excessively long title', async () => {
      const response = await app.handle(
        post('/api/tasks', { ...fixtures.validTask, title: 'A'.repeat(501) }),
      );
      expect(response.status).toBe(422);
    });

    it('should reject comment with empty content', async () => {
      const response = await app.handle(
        post('/api/comments', { ...fixtures.validComment, content: '' }),
      );
      expect(response.status).toBe(422);
    });

    it('should reject comment with excessively long content', async () => {
      const response = await app.handle(
        post('/api/comments', { ...fixtures.validComment, content: 'X'.repeat(2001) }),
      );
      expect(response.status).toBe(422);
    });

    it('should reject task creation with missing required fields', async () => {
      const response = await app.handle(
        post('/api/tasks', { title: 'No priority or category' }),
      );
      expect(response.status).toBe(422);
    });

    it('should reject task creation with invalid JSON body', async () => {
      const response = await app.handle(postRaw('/api/tasks', 'not valid json{{{'));
      expect(response.status).toBeGreaterThanOrEqual(400);
    });
  });

  describe('Status Enum Enforcement', () => {
    it('should reject invalid status values', async () => {
      const response = await app.handle(
        patch('/api/tasks/1/status', { status: 'invalid_status' }),
      );
      expect(response.status).toBe(400);
    });

    it('should reject status with XSS payload', async () => {
      const response = await app.handle(
        patch('/api/tasks/1/status', { status: fixtures.xssScript }),
      );
      expect(response.status).toBe(400);
    });

    it('should accept valid status "in_progress"', async () => {
      const response = await app.handle(
        patch('/api/tasks/1/status', { status: 'in_progress' }),
      );
      expect(response.status).toBe(200);
    });

    it('should accept valid status "done"', async () => {
      const response = await app.handle(
        patch('/api/tasks/1/status', { status: 'done' }),
      );
      expect(response.status).toBe(200);
    });
  });

  describe('XSS Prevention', () => {
    it('should store but not execute script tags in task title', async () => {
      const response = await app.handle(
        post('/api/tasks', { ...fixtures.validTask, title: fixtures.xssScript }),
      );
      expect(response.status).toBe(200);
      const data = (await response.json()) as any;
      expect(data.title).toBe(fixtures.xssScript);
      expect(response.headers.get('Content-Type')).toContain('application/json');
    });

    it('should store HTML entities safely in comments', async () => {
      const response = await app.handle(
        post('/api/comments', {
          ...fixtures.validComment,
          content: fixtures.xssImg,
          author: fixtures.xssScript,
        }),
      );
      expect(response.status).toBe(200);
      const data = (await response.json()) as any;
      expect(response.headers.get('Content-Type')).toContain('application/json');
      expect(data.content).toBe(fixtures.xssImg);
    });
  });

  describe('Non-Existent Resource Handling', () => {
    const ghost = fixtures.nonExistentId;

    it('should return 404 for non-existent task', async () => {
      const response = await app.handle(get(`/api/tasks/${ghost}`));
      expect(response.status).toBe(404);
    });

    it('should return 404 when deleting non-existent task', async () => {
      const response = await app.handle(del(`/api/tasks/${ghost}`));
      expect(response.status).toBe(404);
    });

    it('should return 404 when updating status of non-existent task', async () => {
      const response = await app.handle(
        patch(`/api/tasks/${ghost}/status`, { status: 'done' }),
      );
      expect(response.status).toBe(404);
    });

    it('should return 404 when deleting non-existent comment', async () => {
      const response = await app.handle(del(`/api/comments/${ghost}`));
      expect(response.status).toBe(404);
    });

    it('should return empty array for comments on non-existent task', async () => {
      const response = await app.handle(get(`/api/comments/task/${ghost}`));
      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data).toEqual([]);
    });

    it('should return 404 when creating comment for non-existent task', async () => {
      const response = await app.handle(
        post('/api/comments', { task_id: ghost, content: 'Orphan comment' }),
      );
      expect(response.status).toBe(404);
    });
  });

  describe('Foreign Key Constraint Enforcement', () => {
    it('should reject task with non-existent priority_id', async () => {
      const response = await app.handle(
        post('/api/tasks', { ...fixtures.validTask, priority_id: 999 }),
      );
      expect(response.status).toBeGreaterThanOrEqual(400);
    });

    it('should reject task with non-existent category_id', async () => {
      const response = await app.handle(
        post('/api/tasks', { ...fixtures.validTask, category_id: 999 }),
      );
      expect(response.status).toBeGreaterThanOrEqual(400);
    });
  });

  describe('HTTP Method Enforcement', () => {
    it('should reject PUT on comments endpoint', async () => {
      const response = await app.handle(put('/api/comments/1', { content: 'Modified' }));
      expect(response.status).not.toBe(200);
    });
  });
});
