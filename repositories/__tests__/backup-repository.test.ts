/** @jest-environment node */
import { getBackupData, restoreBackup } from '@/repositories/backup-repository';
import { createChecklist, createChecklistWithItems } from '@/repositories/checklist-repository';
import { listTasksByChecklist, setItemDone } from '@/repositories/item-repository';
import { finalizePurchase, getPurchaseByChecklist, listPurchases } from '@/repositories/purchase-repository';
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
  await finalizePurchase(db, id);
  await createChecklist(db, { title: 'Vazia', color: '#2563EB' });
  return database;
}

/** Passa pelo mesmo caminho do app: banco, arquivo de texto e validação. */
async function exportBackup({ db }: TestDatabase): Promise<Backup> {
  return parseBackup(serializeBackup(createBackup(await getBackupData(db), Date.now())));
}

describe('restoreBackup', () => {
  it('devolve os mesmos dados em outro aparelho', async () => {
    const source = await createSampleDatabase();
    const target = await createMigratedTestDatabase();
    await restoreBackup(target.db, await exportBackup(source), 'replace');

    const original = await getBackupData(source.db);
    expect(original.checklists).toHaveLength(2);
    expect(original.purchases).toMatchObject([{ checklistIndex: 0, items: [{ title: "Pão d'água" }] }]);
    expect(await getBackupData(target.db)).toEqual(original);
  });

  it('no modo "add", mantém as listas atuais', async () => {
    const source = await createSampleDatabase();
    const target = await createMigratedTestDatabase();
    await createChecklist(target.db, { title: 'Já estava aqui', color: '#2563EB' });
    await restoreBackup(target.db, await exportBackup(source), 'add');

    const titles = (await getBackupData(target.db)).checklists.map((checklist) => checklist.title);
    expect(titles.sort()).toEqual(['Café & Pães "da vó"', 'Já estava aqui', 'Vazia'].sort());
  });

  it('no modo "replace", remove as listas atuais', async () => {
    const source = await createSampleDatabase();
    const target = await createSampleDatabase();
    await createChecklist(target.db, { title: 'Vai sair', color: '#2563EB' });
    await restoreBackup(target.db, await exportBackup(source), 'replace');

    expect(await getBackupData(target.db)).toEqual(await getBackupData(source.db));
  });

  it.each(['add', 'replace'] as const)('não altera o banco se falhar no meio (%s)', async (mode) => {
    const source = await createSampleDatabase();
    const target = await createSampleDatabase();
    const before = await getBackupData(target.db);
    target.raw.exec(`
      CREATE TRIGGER falha BEFORE INSERT ON checklist_items WHEN NEW.name = 'Leite'
      BEGIN SELECT RAISE(ABORT, 'disco cheio'); END;
    `);

    await expect(restoreBackup(target.db, await exportBackup(source), mode)).rejects.toThrow('disco cheio');
    expect(await getBackupData(target.db)).toEqual(before);
  });

  it('restaurar o mesmo arquivo duas vezes não dobra as compras', async () => {
    const source = await createSampleDatabase();
    const target = await createMigratedTestDatabase();
    const backup = await exportBackup(source);
    await restoreBackup(target.db, backup, 'add');
    await restoreBackup(target.db, backup, 'add');

    expect(await listPurchases(target.db)).toHaveLength(1);
  });

  it('mantém o vínculo entre a compra e a lista restaurada', async () => {
    const source = await createSampleDatabase();
    const target = await createMigratedTestDatabase();
    await createChecklist(target.db, { title: 'Desloca os ids', color: '#2563EB' });
    await restoreBackup(target.db, await exportBackup(source), 'add');

    const [purchase] = await listPurchases(target.db);
    const link = target.raw.prepare('SELECT title FROM checklists WHERE id = ?;').get(purchase.checklistId);
    expect(link).toEqual({ title: 'Café & Pães "da vó"' });
    expect(await getPurchaseByChecklist(target.db, purchase.checklistId!)).not.toBeNull();
  });

  it('um backup da versão 1 substitui as listas e preserva o histórico', async () => {
    const target = await createSampleDatabase();
    const { checklists } = await getBackupData(target.db);
    const oldFile = JSON.stringify({ app: 'checkme', version: 1, exportedAt: 1, checklists: [checklists[1]] });
    await restoreBackup(target.db, parseBackup(oldFile), 'replace');

    const after = await getBackupData(target.db);
    expect(after.checklists.map((checklist) => checklist.title)).toEqual(['Vazia']);
    expect(after.purchases).toMatchObject([{ title: 'Café & Pães "da vó"', checklistIndex: null }]);
  });
});
