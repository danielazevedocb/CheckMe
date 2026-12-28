import { DatabaseSync, type SQLInputValue } from 'node:sqlite';

import { migrateDatabase, type Database } from '@/lib/database';

export interface TestDatabase {
  /** O mesmo banco, com a interface que o app usa do expo-sqlite. */
  db: Database;
  /** Acesso direto, para preparar dados e conferir resultados. */
  raw: DatabaseSync;
}

/** SQLite real, em memória, atrás da parte da API do expo-sqlite usada pelo app. */
export function createTestDatabase(): TestDatabase {
  // O SQLite do aparelho começa com chaves estrangeiras desligadas; o do Node, ligadas.
  const raw = new DatabaseSync(':memory:', { enableForeignKeyConstraints: false });

  const adapter = {
    execAsync: async (sql: string) => raw.exec(sql),
    runAsync: async (sql: string, params: SQLInputValue[] = []) => {
      const result = raw.prepare(sql).run(...params);
      return { lastInsertRowId: Number(result.lastInsertRowid), changes: Number(result.changes) };
    },
    getAllAsync: async (sql: string, params: SQLInputValue[] = []) => raw.prepare(sql).all(...params),
    getFirstAsync: async (sql: string, params: SQLInputValue[] = []) => raw.prepare(sql).get(...params) ?? null,
    withTransactionAsync: async (task: () => Promise<void>) => {
      raw.exec('BEGIN;');
      try {
        await task();
        raw.exec('COMMIT;');
      } catch (error) {
        raw.exec('ROLLBACK;');
        throw error;
      }
    },
  };

  return { db: adapter as unknown as Database, raw };
}

/** Banco já no schema atual. */
export async function createMigratedTestDatabase(): Promise<TestDatabase> {
  const database = createTestDatabase();
  await migrateDatabase(database.db);
  return database;
}
