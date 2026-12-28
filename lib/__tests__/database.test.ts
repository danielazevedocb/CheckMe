/** @jest-environment node */
import type { DatabaseSync } from 'node:sqlite';

import { DATABASE_SCHEMA_VERSION, migrateDatabase } from '@/lib/database';
import { createTestDatabase } from '@/test-utils/test-database';

jest.mock('expo-sqlite', () => ({}));

/** Schemas publicados, copiados do histórico do repositório. */
const PUBLISHED_SCHEMAS = {
  'v1.0 (2025-09)': `
    CREATE TABLE checklists (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, created_at INTEGER NOT NULL);
    CREATE TABLE checklist_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      checklist_id INTEGER NOT NULL REFERENCES checklists(id) ON DELETE CASCADE,
      name TEXT NOT NULL, price REAL NULL, done INTEGER NOT NULL DEFAULT 0
    );`,
  'v1.x com cor, modo e planner (2026-05)': `
    CREATE TABLE checklists (
      id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, created_at INTEGER NOT NULL,
      mode TEXT NOT NULL DEFAULT 'list', color TEXT NOT NULL DEFAULT '#2563EB', scheduled_for INTEGER NULL
    );
    CREATE TABLE checklist_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      checklist_id INTEGER NOT NULL REFERENCES checklists(id) ON DELETE CASCADE,
      name TEXT NOT NULL, price REAL NULL, quantity INTEGER NOT NULL DEFAULT 1,
      position INTEGER NOT NULL DEFAULT 0, color TEXT NOT NULL DEFAULT '#2563EB', done INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE daily_planners (id INTEGER PRIMARY KEY AUTOINCREMENT, date INTEGER NOT NULL UNIQUE);
    CREATE TABLE planner_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      planner_id INTEGER NOT NULL REFERENCES daily_planners(id) ON DELETE CASCADE, name TEXT NOT NULL
    );
    PRAGMA user_version = 2;`,
  'v5': `
    CREATE TABLE checklists (
      id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, created_at INTEGER NOT NULL,
      color TEXT NOT NULL DEFAULT '#2563EB', icon TEXT NULL
    );
    CREATE TABLE checklist_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      checklist_id INTEGER NOT NULL REFERENCES checklists(id) ON DELETE CASCADE,
      name TEXT NOT NULL, position INTEGER NOT NULL DEFAULT 0, done INTEGER NOT NULL DEFAULT 0,
      priority TEXT NOT NULL DEFAULT 'MEDIUM', description TEXT NULL, created_at INTEGER NULL
    );
    PRAGMA user_version = 5;`,
  'v6': `
    CREATE TABLE checklists (
      id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, created_at INTEGER NOT NULL,
      color TEXT NOT NULL DEFAULT '#2563EB', icon TEXT NULL, type TEXT NOT NULL DEFAULT 'task'
    );
    CREATE TABLE checklist_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      checklist_id INTEGER NOT NULL REFERENCES checklists(id) ON DELETE CASCADE,
      name TEXT NOT NULL, position INTEGER NOT NULL DEFAULT 0, done INTEGER NOT NULL DEFAULT 0,
      priority TEXT NOT NULL DEFAULT 'MEDIUM', description TEXT NULL, created_at INTEGER NULL,
      quantity INTEGER NOT NULL DEFAULT 1, price REAL NULL
    );
    PRAGMA user_version = 6;`,
};

const SAMPLE_DATA = `
  INSERT INTO checklists (id, title, created_at) VALUES (1, 'Mercado', 1000), (7, 'Estudos', 2000);
  INSERT INTO checklist_items (id, checklist_id, name, done) VALUES
    (1, 1, 'Arroz', 1), (2, 1, 'Café', 0), (9, 7, 'Ler', 0);
`;

function readSchema(raw: DatabaseSync) {
  const tables = raw
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name;")
    .all()
    .map((row) => String(row.name));

  return Object.fromEntries(
    tables.map((table) => [
      table,
      {
        // A ordem das colunas depende do caminho de upgrade e não importa para o app.
        columns: raw
          .prepare(`SELECT name, type, "notnull", dflt_value, pk FROM pragma_table_info('${table}') ORDER BY name;`)
          .all(),
        foreignKeys: raw
          .prepare(`SELECT "table", "from", "to", on_delete FROM pragma_foreign_key_list('${table}') ORDER BY "from";`)
          .all(),
        indexes: raw
          .prepare("SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = ? AND sql IS NOT NULL ORDER BY name;")
          .all(table),
      },
    ]),
  );
}

async function migrateFrom(setupSql: string): Promise<DatabaseSync> {
  const { db, raw } = createTestDatabase();
  raw.exec(setupSql);
  await migrateDatabase(db);
  return raw;
}

describe('migrateDatabase', () => {
  it('cria o schema atual em uma instalação nova', async () => {
    const raw = await migrateFrom('');

    expect(raw.prepare('PRAGMA user_version;').get()).toEqual({ user_version: DATABASE_SCHEMA_VERSION });
    expect(raw.prepare('PRAGMA foreign_keys;').get()).toEqual({ foreign_keys: 1 });
  });

  describe.each(Object.entries(PUBLISHED_SCHEMAS))('a partir da %s', (_name, schema) => {
    it('chega ao mesmo schema da instalação nova', async () => {
      const fresh = await migrateFrom('');
      const upgraded = await migrateFrom(schema);

      expect(readSchema(upgraded)).toEqual(readSchema(fresh));
      expect(upgraded.prepare('PRAGMA user_version;').get()).toEqual({ user_version: DATABASE_SCHEMA_VERSION });
    });

    it('preserva listas e itens', async () => {
      const raw = await migrateFrom(schema + SAMPLE_DATA);

      expect(raw.prepare('SELECT id, title, created_at FROM checklists ORDER BY id;').all()).toEqual([
        { id: 1, title: 'Mercado', created_at: 1000 },
        { id: 7, title: 'Estudos', created_at: 2000 },
      ]);
      expect(raw.prepare('SELECT id, checklist_id, name, done FROM checklist_items ORDER BY id;').all()).toEqual([
        { id: 1, checklist_id: 1, name: 'Arroz', done: 1 },
        { id: 2, checklist_id: 1, name: 'Café', done: 0 },
        { id: 9, checklist_id: 7, name: 'Ler', done: 0 },
      ]);
    });

    it('mantém a exclusão em cascata e pode rodar de novo sem mudar nada', async () => {
      const { db, raw } = createTestDatabase();
      raw.exec(schema + SAMPLE_DATA);
      await migrateDatabase(db);
      await migrateDatabase(db);

      raw.exec('DELETE FROM checklists WHERE id = 1;');
      expect(raw.prepare('SELECT id FROM checklist_items;').all()).toEqual([{ id: 9 }]);
    });
  });

  it('mantém todas as colunas de uma v6 em uso', async () => {
    const { db, raw } = createTestDatabase();
    raw.exec(PUBLISHED_SCHEMAS.v6);
    raw.exec(`
      INSERT INTO checklists VALUES (3, 'Feira', 1000, '#16A34A', '🛒', 'shopping');
      INSERT INTO checklist_items VALUES (5, 3, 'Arroz', 2, 1, 'HIGH', 'Tipo 1', 1500, 4, 25.9);
    `);
    const read = () => [
      raw.prepare('SELECT * FROM checklists;').all(),
      raw.prepare('SELECT * FROM checklist_items;').all(),
    ];
    const before = read();
    await migrateDatabase(db);

    expect(read()).toEqual(before);
    expect(raw.prepare('SELECT COUNT(*) AS total FROM purchases;').get()).toEqual({ total: 0 });
  });
});
