/** @jest-environment node */
import {
  createChecklist,
  createChecklistWithItems,
  deleteChecklist,
  getChecklistWithItems,
  listChecklists,
} from '@/repositories/checklist-repository';
import {
  createItem,
  deleteItem,
  listTasksByChecklist,
  markAllItemsDone,
  restoreItem,
  setItemDone,
  updateItem,
} from '@/repositories/item-repository';
import { createMigratedTestDatabase, type TestDatabase } from '@/test-utils/test-database';

jest.mock('expo-sqlite', () => ({}));

let database: TestDatabase;
let checklistId: number;

beforeEach(async () => {
  database = await createMigratedTestDatabase();
  checklistId = await createChecklist(database.db, { title: ' Mercado ', color: '#2563EB', type: 'shopping' });
});

const titles = async (id = checklistId) => (await listTasksByChecklist(database.db, id)).map((item) => item.title);

describe('itens', () => {
  it('aplica os valores padrão do item rápido', async () => {
    await createItem(database.db, { checklistId, title: ' Arroz ' });

    expect(await listTasksByChecklist(database.db, checklistId)).toMatchObject([
      { title: 'Arroz', priority: 'MEDIUM', quantity: 1, price: null, completed: false, position: 1 },
    ]);
  });

  it('ordena por pendentes, prioridade e ordem de criação', async () => {
    const { db } = database;
    const done = await createItem(db, { checklistId, title: 'Feito', priority: 'HIGH' });
    await createItem(db, { checklistId, title: 'Baixa', priority: 'LOW' });
    await createItem(db, { checklistId, title: 'Média 1' });
    await createItem(db, { checklistId, title: 'Média 2' });
    await createItem(db, { checklistId, title: 'Alta', priority: 'HIGH' });
    await setItemDone(db, done, true);

    expect(await titles()).toEqual(['Alta', 'Média 1', 'Média 2', 'Baixa', 'Feito']);
  });

  it('atualiza só os campos informados', async () => {
    const { db } = database;
    const id = await createItem(db, { checklistId, title: 'Leite', quantity: 3, price: 4.5 });
    await updateItem(db, id, { title: 'Leite integral' });

    expect(await listTasksByChecklist(db, checklistId)).toMatchObject([
      { title: 'Leite integral', quantity: 3, price: 4.5 },
    ]);
  });

  it('desfaz a remoção com o mesmo id, estado e posição', async () => {
    const { db } = database;
    await createItem(db, { checklistId, title: 'Primeiro' });
    const id = await createItem(db, {
      checklistId,
      title: 'Segundo',
      description: 'Marca azul',
      priority: 'MEDIUM',
      quantity: 2,
      price: 9.9,
    });
    await createItem(db, { checklistId, title: 'Terceiro' });
    await setItemDone(db, id, true);
    const before = await listTasksByChecklist(db, checklistId);

    await deleteItem(db, id);
    expect(await titles()).toEqual(['Primeiro', 'Terceiro']);

    await restoreItem(db, before.find((item) => item.id === id)!);
    expect(await listTasksByChecklist(db, checklistId)).toEqual(before);
  });
});

describe('checklists', () => {
  it('filtra por estado e busca sem diferenciar acentos', async () => {
    const { db } = database;
    const other = await createChecklist(db, { title: 'Café da manhã', color: '#2563EB' });
    await createItem(db, { checklistId: other, title: 'Pão' });
    await markAllItemsDone(db, other, true);

    const find = async (...args: [Parameters<typeof listChecklists>[1], string?]) =>
      (await listChecklists(db, ...args)).map((checklist) => checklist.title);

    expect(await find('completed')).toEqual(['Café da manhã']);
    // Uma lista vazia não conta como concluída.
    expect(await find('open')).toEqual(['Mercado']);
    expect(await find('all', 'CAFE')).toEqual(['Café da manhã']);
  });

  it('remove os itens junto com a lista, sem tocar nas outras', async () => {
    const { db } = database;
    await createItem(db, { checklistId, title: 'Arroz' });
    const other = await createChecklistWithItems(db, { title: 'Outra', color: '#2563EB' }, [
      { title: 'Fica', priority: 'LOW', quantity: 1, price: null },
    ]);
    await deleteChecklist(db, checklistId);

    expect(await getChecklistWithItems(db, checklistId)).toBeNull();
    expect(await titles(other)).toEqual(['Fica']);
    expect(database.raw.prepare('SELECT COUNT(*) AS total FROM checklist_items;').get()).toEqual({ total: 1 });
  });

  it('não cria a lista pela metade quando um item falha', async () => {
    const { db } = database;
    const invalid = { title: 'Quebra', priority: null as never, quantity: Number.NaN, price: null };
    await expect(createChecklistWithItems(db, { title: 'Nova', color: '#2563EB' }, [invalid])).rejects.toThrow();

    expect(await listChecklists(db, 'all')).toHaveLength(1);
  });
});
