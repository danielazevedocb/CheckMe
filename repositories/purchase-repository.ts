import { DEFAULT_CHECKLIST_COLOR } from '@/constants/checklist-colors';
import type { Database } from '@/lib/database';
import { getLastShoppingChecklist } from '@/repositories/checklist-repository';
import { parseTaskPriority } from '@/types/checklist';
import type { Purchase, PurchaseItem, PurchaseSuggestion, PurchaseSummary, RepeatablePurchase } from '@/types/purchase';
import { normalizeSearchText } from '@/utils/text';

/** Compras do mesmo item necessárias para ele virar sugestão. */
export const MIN_PURCHASES_FOR_SUGGESTION = 3;

const PURCHASE_SUMMARY_COLUMNS = `
  p.id AS id,
  p.checklist_id AS checklist_id,
  p.title AS title,
  p.color AS color,
  p.icon AS icon,
  p.purchased_at AS purchased_at,
  COUNT(i.id) AS item_count,
  COALESCE(SUM(i.quantity * i.price), 0) AS total,
  SUM(CASE WHEN i.id IS NOT NULL AND i.price IS NULL THEN 1 ELSE 0 END) AS unpriced_count
`;

interface PurchaseSummaryRow {
  id: number;
  checklist_id: number | null;
  title: string;
  color: string;
  icon: string | null;
  purchased_at: number;
  item_count: number;
  total: number;
  unpriced_count: number;
}

interface PurchaseItemRow {
  id: number;
  name: string;
  description: string | null;
  priority: string;
  quantity: number;
  price: number | null;
}

/**
 * Copia os itens marcados da lista para o histórico e retorna o id da compra.
 * Cada lista gera uma única compra: se já foi finalizada, retorna a existente.
 */
export async function finalizePurchase(db: Database, checklistId: number): Promise<number> {
  let purchaseId = 0;

  await db.withTransactionAsync(async () => {
    const result = await db.runAsync(
      `INSERT INTO purchases (checklist_id, title, color, icon, purchased_at)
       SELECT c.id, c.title, c.color, c.icon, ?
       FROM checklists c
       WHERE c.id = ? AND c.type = 'shopping'
         AND EXISTS (SELECT 1 FROM checklist_items i WHERE i.checklist_id = c.id AND i.done = 1)
       ON CONFLICT(checklist_id) DO NOTHING;`,
      [Date.now(), checklistId],
    );

    if (result.changes === 0) {
      const existing = await getPurchaseByChecklist(db, checklistId);
      if (!existing) {
        throw new Error(`Checklist ${checklistId} has no purchased items`);
      }
      purchaseId = existing.id;
      return;
    }

    purchaseId = Number(result.lastInsertRowId);
    await db.runAsync(
      `INSERT INTO purchase_items (purchase_id, name, position, priority, description, quantity, price)
       SELECT ?, name, position, priority, description, quantity, price
       FROM checklist_items
       WHERE checklist_id = ? AND done = 1;`,
      [purchaseId, checklistId],
    );
  });

  return purchaseId;
}

export async function getPurchaseByChecklist(
  db: Database,
  checklistId: number,
): Promise<Pick<PurchaseSummary, 'id' | 'purchasedAt'> | null> {
  const row = await db.getFirstAsync<{ id: number; purchased_at: number }>(
    'SELECT id, purchased_at FROM purchases WHERE checklist_id = ?;',
    [checklistId],
  );

  return row ? { id: row.id, purchasedAt: row.purchased_at } : null;
}

/** Mais recentes primeiro. */
export async function listPurchases(db: Database): Promise<PurchaseSummary[]> {
  const rows = await db.getAllAsync<PurchaseSummaryRow>(
    `SELECT ${PURCHASE_SUMMARY_COLUMNS}
     FROM purchases p
     LEFT JOIN purchase_items i ON i.purchase_id = p.id
     GROUP BY p.id
     ORDER BY p.purchased_at DESC, p.id DESC;`,
  );

  return rows.map(mapPurchaseSummary);
}

export async function getPurchase(db: Database, purchaseId: number): Promise<Purchase | null> {
  const row = await db.getFirstAsync<PurchaseSummaryRow>(
    `SELECT ${PURCHASE_SUMMARY_COLUMNS}
     FROM purchases p
     LEFT JOIN purchase_items i ON i.purchase_id = p.id
     WHERE p.id = ?
     GROUP BY p.id;`,
    [purchaseId],
  );
  if (!row) {
    return null;
  }

  const items = await db.getAllAsync<PurchaseItemRow>(
    `SELECT id, name, description, priority, quantity, price
     FROM purchase_items
     WHERE purchase_id = ?
     ORDER BY position ASC, id ASC;`,
    [purchaseId],
  );

  return { ...mapPurchaseSummary(row), items: items.map(mapPurchaseItem) };
}

/** Remove só o registro do histórico; a lista continua e pode ser finalizada de novo. */
export async function deletePurchase(db: Database, purchaseId: number): Promise<void> {
  await db.runAsync('DELETE FROM purchases WHERE id = ?;', [purchaseId]);
}

/** Itens comprados com frequência, dos mais para os menos comprados, com os dados da última compra. */
export async function listPurchaseSuggestions(db: Database): Promise<PurchaseSuggestion[]> {
  const rows = await db.getAllAsync<PurchaseItemRow & { purchase_id: number }>(
    `SELECT i.id, i.purchase_id, i.name, i.description, i.priority, i.quantity, i.price
     FROM purchase_items i
     JOIN purchases p ON p.id = i.purchase_id
     ORDER BY p.purchased_at DESC, p.id DESC, i.position ASC;`,
  );

  // O SQLite não ignora acentos, então os nomes são agrupados aqui.
  const groups = new Map<string, { latest: PurchaseItem; purchaseIds: Set<number> }>();
  for (const row of rows) {
    const key = normalizeSearchText(row.name);
    const group = groups.get(key) ?? { latest: mapPurchaseItem(row), purchaseIds: new Set<number>() };
    group.purchaseIds.add(row.purchase_id);
    groups.set(key, group);
  }

  return [...groups.values()]
    .filter((group) => group.purchaseIds.size >= MIN_PURCHASES_FOR_SUGGESTION)
    .map((group) => ({ ...group.latest, purchaseCount: group.purchaseIds.size }))
    .sort((a, b) => b.purchaseCount - a.purchaseCount);
}

/** Última compra finalizada ou, para quem ainda não tem histórico, a última lista com itens comprados. */
export async function getLastPurchase(db: Database): Promise<RepeatablePurchase | null> {
  const row = await db.getFirstAsync<{ id: number }>(
    'SELECT id FROM purchases ORDER BY purchased_at DESC, id DESC LIMIT 1;',
  );
  const purchase = row ? await getPurchase(db, row.id) : null;
  if (purchase) {
    return { ...purchase, items: purchase.items.map((item) => ({ ...item, completed: true })) };
  }

  const checklist = await getLastShoppingChecklist(db);
  return checklist ? { ...checklist, color: checklist.color ?? DEFAULT_CHECKLIST_COLOR } : null;
}

function mapPurchaseSummary(row: PurchaseSummaryRow): PurchaseSummary {
  return {
    id: row.id,
    checklistId: row.checklist_id,
    title: row.title,
    color: row.color,
    icon: row.icon ?? undefined,
    purchasedAt: row.purchased_at,
    itemCount: row.item_count,
    total: row.total,
    unpricedCount: row.unpriced_count,
  };
}

function mapPurchaseItem(row: PurchaseItemRow): PurchaseItem {
  return {
    id: row.id,
    title: row.name,
    description: row.description,
    priority: parseTaskPriority(row.priority),
    quantity: row.quantity,
    price: row.price,
  };
}
