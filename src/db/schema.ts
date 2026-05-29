import { Database } from 'bun:sqlite';
import { join } from 'path';

const dbPath = join(import.meta.dir, '../../data/tasks.db');

export const db = new Database(dbPath, { create: true });

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      color TEXT NOT NULL DEFAULT '#6366f1'
    );

    CREATE TABLE IF NOT EXISTS priorities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      level INTEGER NOT NULL,
      color TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS tasks (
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

    CREATE TABLE IF NOT EXISTS comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      task_id INTEGER NOT NULL,
      content TEXT NOT NULL,
      author TEXT NOT NULL DEFAULT 'Usuário',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE
    );
  `);

  // Seed priorities
  const priorityCount = db.query('SELECT COUNT(*) as count FROM priorities').get() as {
    count: number;
  };
  if (priorityCount.count === 0) {
    const insertPriority = db.prepare(
      'INSERT INTO priorities (name, level, color) VALUES (?, ?, ?)',
    );
    insertPriority.run('Baixa', 1, '#22c55e');
    insertPriority.run('Média', 2, '#f59e0b');
    insertPriority.run('Alta', 3, '#ef4444');
  }

  // Seed categories
  const categoryCount = db.query('SELECT COUNT(*) as count FROM categories').get() as {
    count: number;
  };
  if (categoryCount.count === 0) {
    const insertCategory = db.prepare('INSERT INTO categories (name, color) VALUES (?, ?)');
    insertCategory.run('Trabalho', '#6366f1');
    insertCategory.run('Pessoal', '#ec4899');
    insertCategory.run('Estudo', '#14b8a6');
    insertCategory.run('Saúde', '#f97316');
  }

  // Seed tasks
  const taskCount = db.query('SELECT COUNT(*) as count FROM tasks').get() as { count: number };
  if (taskCount.count === 0) {
    const insertTask = db.prepare(
      'INSERT INTO tasks (title, description, status, priority_id, category_id, due_date) VALUES (?, ?, ?, ?, ?, ?)',
    );
    insertTask.run(
      'Preparar apresentação do projeto',
      'Criar slides e revisar conteúdo para a reunião de segunda-feira com o time de produto.',
      'todo',
      3,
      1,
      '2026-06-02',
    );
    insertTask.run(
      'Estudar TypeScript avançado',
      'Revisar generics, utility types e decorators. Completar exercícios do módulo 5.',
      'in_progress',
      2,
      3,
      '2026-06-10',
    );
    insertTask.run(
      'Fazer check-up médico',
      'Agendar consulta de rotina e levar exames anteriores.',
      'todo',
      2,
      4,
      '2026-06-15',
    );
    insertTask.run(
      'Organizar fotos da viagem',
      'Selecionar as melhores fotos e criar álbum digital para compartilhar com a família.',
      'done',
      1,
      2,
      '2026-05-20',
    );
    insertTask.run(
      'Implementar autenticação JWT',
      'Adicionar login/logout com tokens JWT e refresh tokens no backend da aplicação.',
      'in_progress',
      3,
      1,
      '2026-06-05',
    );

    // Seed comments
    const insertComment = db.prepare(
      'INSERT INTO comments (task_id, content, author) VALUES (?, ?, ?)',
    );
    insertComment.run(1, 'Lembrar de incluir métricas do último trimestre.', 'Giovanna');
    insertComment.run(1, 'Pedir feedback do designer sobre os slides.', 'Carlos');
    insertComment.run(2, 'Capítulo sobre mapped types é excelente!', 'Giovanna');
    insertComment.run(5, 'Usar biblioteca jose para manipulação de tokens.', 'Giovanna');
    insertComment.run(5, 'Não esquecer de implementar rate limiting.', 'Ana');
  }
}
