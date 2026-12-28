/** @jest-environment node */
import { createChecklist, deleteChecklist } from '@/repositories/checklist-repository';
import { createItem, listTasksByChecklist, setItemDone, updateItem } from '@/repositories/item-repository';
import {
  deletePurchase,
  finalizePurchase,
  getLastPurchase,
  getPurchase,
  getPurchaseByChecklist,
  listPurchases,
  listPurchaseSuggestions,
} from '@/repositories/purchase-repository';
import { createMigratedTestDatabase, type TestDatabase } from '@/test-utils/test-database';
import { groupPurchasesByMonth } from '@/utils/purchases';

jest.mock('expo-sqlite', () => ({}));

type SampleItem = { title: string; done?: boolean; quantity?: number; price?: number | null };

let database: TestDatabase;

beforeEach(async () => {
  database = await createMigratedTestDatabase();
});

afterEach(() => {
  jest.restoreAllMocks();
});

async function createShoppingList(title: string, items: SampleItem[]): Promise<number> {
  const { db } = database;
  const checklistId = await createChecklist(db, { title, color: '#2563EB', icon: '🛒', type: 'shopping' });
  for (const { done = true, ...item } of items) {
    const itemId = await createItem(db, { checklistId, ...item });
    await setItemDone(db, itemId, done);
  }
  return checklistId;
}

async function buy(date: Date, items: SampleItem[]): Promise<number> {
  const checklistId = await createShoppingList('Compra', items);
  jest.spyOn(Date, 'now').mockReturnValue(date.getTime());
  return finalizePurchase(database.db, checklistId);
}

describe('finalizePurchase', () => {
  it('copia só os itens comprados e soma os que têm preço', async () => {
    const checklistId = await createShoppingList('Feira', [
      { title: 'Arroz', quantity: 2, price: 25 },
      { title: 'Leite' },
      { title: 'Ficou para depois', done: false, price: 99 },
    ]);
    const purchase = await getPurchase(database.db, await finalizePurchase(database.db, checklistId));

    expect(purchase).toMatchObject({ title: 'Feira', icon: '🛒', checklistId, itemCount: 2, total: 50, unpricedCount: 1 });
    expect(purchase?.items.map((item) => item.title)).toEqual(['Arroz', 'Leite']);
  });

  it('registra a compra uma única vez', async () => {
    const checklistId = await createShoppingList('Feira', [{ title: 'Arroz' }]);
    const first = await finalizePurchase(database.db, checklistId);
    const second = await finalizePurchase(database.db, checklistId);

    expect(second).toBe(first);
    expect(await listPurchases(database.db)).toHaveLength(1);
    expect(database.raw.prepare('SELECT COUNT(*) AS total FROM purchase_items;').get()).toEqual({ total: 1 });
  });

  it('recusa lista sem itens comprados e lista do dia a dia', async () => {
    const { db } = database;
    const pending = await createShoppingList('Feira', [{ title: 'Arroz', done: false }]);
    const task = await createChecklist(db, { title: 'Estudos', color: '#2563EB' });
    await setItemDone(db, await createItem(db, { checklistId: task, title: 'Ler' }), true);

    await expect(finalizePurchase(db, pending)).rejects.toThrow();
    await expect(finalizePurchase(db, task)).rejects.toThrow();
    expect(await listPurchases(db)).toEqual([]);
  });

  it('não muda quando a lista é editada ou removida', async () => {
    const { db } = database;
    const checklistId = await createShoppingList('Feira', [{ title: 'Arroz', price: 25 }]);
    const purchaseId = await finalizePurchase(db, checklistId);
    const [item] = await listTasksByChecklist(db, checklistId);
    await updateItem(db, item.id, { title: 'Feijão', price: 1 });
    await deleteChecklist(db, checklistId);

    expect(await getPurchase(db, purchaseId)).toMatchObject({
      checklistId: null,
      total: 25,
      items: [{ title: 'Arroz' }],
    });
  });

  it('pode ser refeita depois de removida do histórico', async () => {
    const { db } = database;
    const checklistId = await createShoppingList('Feira', [{ title: 'Arroz' }]);
    await deletePurchase(db, await finalizePurchase(db, checklistId));

    expect(await getPurchaseByChecklist(db, checklistId)).toBeNull();
    expect(database.raw.prepare('SELECT COUNT(*) AS total FROM purchase_items;').get()).toEqual({ total: 0 });
    await finalizePurchase(db, checklistId);
    expect(await listPurchases(db)).toHaveLength(1);
  });
});

it('o gasto mensal confere com a soma das compras', async () => {
  await buy(new Date(2026, 10, 30, 23, 59), [{ title: 'Arroz', price: 10.5 }]);
  await buy(new Date(2026, 11, 1, 0, 1), [{ title: 'Leite', quantity: 3, price: 4.25 }]);
  await buy(new Date(2026, 11, 20), [{ title: 'Café', price: 20 }, { title: 'Pão' }]);

  const months = groupPurchasesByMonth(await listPurchases(database.db));
  expect(months.map(({ title, total, data }) => [title, total, data.length])).toEqual([
    ['Dezembro de 2026', 32.75, 2],
    ['Novembro de 2026', 10.5, 1],
  ]);
});

describe('listPurchaseSuggestions', () => {
  it('sugere a partir de três compras, ignorando acentos e maiúsculas', async () => {
    await buy(new Date(2026, 0, 1), [{ title: 'Café', price: 10 }, { title: 'Sal' }]);
    await buy(new Date(2026, 1, 1), [{ title: 'cafe', price: 12 }, { title: 'Sal' }]);
    expect(await listPurchaseSuggestions(database.db)).toEqual([]);

    await buy(new Date(2026, 2, 1), [{ title: 'CAFÉ', quantity: 2, price: 15 }]);
    expect(await listPurchaseSuggestions(database.db)).toMatchObject([
      { title: 'CAFÉ', quantity: 2, price: 15, purchaseCount: 3 },
    ]);
  });

  it('conta uma vez o item repetido na mesma compra', async () => {
    await buy(new Date(2026, 0, 1), [{ title: 'Leite' }, { title: 'leite' }, { title: 'Leite' }]);
    expect(await listPurchaseSuggestions(database.db)).toEqual([]);
  });
});

describe('getLastPurchase', () => {
  it('sem histórico, usa a última lista com itens comprados', async () => {
    await createShoppingList('Antiga', [{ title: 'Arroz' }, { title: 'Sal', done: false }]);
    await createShoppingList('Nem começou', [{ title: 'Leite', done: false }]);

    const last = await getLastPurchase(database.db);
    expect(last?.title).toBe('Antiga');
    expect(last?.items.map((item) => [item.title, item.completed])).toEqual([['Sal', false], ['Arroz', true]]);
  });

  it('com histórico, usa a compra finalizada mais recente', async () => {
    await buy(new Date(2026, 0, 1), [{ title: 'Velho' }]);
    await buy(new Date(2026, 5, 1), [{ title: 'Novo' }]);
    await createShoppingList('Sem finalizar', [{ title: 'Outro' }]);

    expect((await getLastPurchase(database.db))?.items).toMatchObject([{ title: 'Novo', completed: true }]);
  });

  it('sem nenhuma compra, retorna nulo', async () => {
    expect(await getLastPurchase(database.db)).toBeNull();
  });
});
