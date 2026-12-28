/** @jest-environment node */
import { listChecklistsForBackup, restoreBackup } from '@/repositories/backup-repository';
import { createChecklist, createChecklistWithItems } from '@/repositories/checklist-repository';
import { listTasksByChecklist, setItemDone } from '@/repositories/item-repository';
import { createMigratedTestDatabase, type TestDatabase } from '@/test-utils/test-database';
import { createBackup, parseBackup, serializeBackup, type Backup } from '@/utils/backup';

jest.mock('expo-sqlite', () => ({}));

async function createSampleDatabase(): Promise<TestDatabase> {
  const database = await createMigratedTestDatabase();
  const { db } = database;
  const id = await createChecklistWithItems(
    db,
    { title: 'Café & Pães "da vó"', color: '#16A34A', icon: '🛒', type: 'shopping' },
    [
      { title: "Pão d'água", description: 'Linha 1\nLinha 2', priority: 'HIGH', quantity: 6, price: 0.75 },
      { title: 'Leite', description: null, priority: 'LOW', quantity: 1, price: null },
    ],
  );
  const [bread] = await listTasksByChecklist(db, id);
  await setItemDone(db, bread.id, true);
  await createChecklist(db, { title: 'Vazia', color: '#2563EB' });
  return database;
}

/** Passa pelo mesmo caminho do app: banco, arquivo de texto e validação. */
async function exportBackup({ db }: TestDatabase): Promise<Backup> {
  return parseBackup(serializeBackup(createBackup(await listChecklistsForBackup(db), Date.now())));
}

describe('restoreBackup', () => {
  it('devolve os mesmos dados em outro aparelho', async () => {
    const source = await createSampleDatabase();
    const target = await createMigratedTestDatabase();
    await restoreBackup(target.db, await exportBackup(source), 'replace');

    const original = await listChecklistsForBackup(source.db);
    expect(original).toHaveLength(2);
    expect(await listChecklistsForBackup(target.db)).toEqual(original);
  });

  it('no modo "add", mantém as listas atuais', async () => {
    const source = await createSampleDatabase();
    const target = await createMigratedTestDatabase();
    await createChecklist(target.db, { title: 'Já estava aqui', color: '#2563EB' });
    await restoreBackup(target.db, await exportBackup(source), 'add');

    const titles = (await listChecklistsForBackup(target.db)).map((checklist) => checklist.title);
    expect(titles.sort()).toEqual(['Café & Pães "da vó"', 'Já estava aqui', 'Vazia'].sort());
  });

  it('no modo "replace", remove as listas atuais', async () => {
    const source = await createSampleDatabase();
    const target = await createSampleDatabase();
    await createChecklist(target.db, { title: 'Vai sair', color: '#2563EB' });
    await restoreBackup(target.db, await exportBackup(source), 'replace');

    expect(await listChecklistsForBackup(target.db)).toEqual(await listChecklistsForBackup(source.db));
  });

  it.each(['add', 'replace'] as const)('não altera o banco se falhar no meio (%s)', async (mode) => {
    const source = await createSampleDatabase();
    const target = await createSampleDatabase();
    const before = await listChecklistsForBackup(target.db);
    target.raw.exec(`
      CREATE TRIGGER falha BEFORE INSERT ON checklist_items WHEN NEW.name = 'Leite'
      BEGIN SELECT RAISE(ABORT, 'disco cheio'); END;
    `);

    await expect(restoreBackup(target.db, await exportBackup(source), mode)).rejects.toThrow('disco cheio');
    expect(await listChecklistsForBackup(target.db)).toEqual(before);
  });
});
