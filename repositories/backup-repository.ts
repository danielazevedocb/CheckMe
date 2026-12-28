import type { Database } from '@/lib/database';
import { getPurchase, listPurchases } from '@/repositories/purchase-repository';
import { mapChecklistRow, mapTaskFromRow, type ChecklistItemRow, type ChecklistRow } from '@/types/checklist';
import type { Backup, BackupChecklist, BackupItem, BackupPurchase } from '@/utils/backup';

export type RestoreMode = 'add' | 'replace';

/** Tudo o que vai para o arquivo de backup. */
export async function getBackupData(db: Database): Promise<Pick<Backup, 'checklists' | 'purchases'>> {
  const checklistIds = (
    await db.getAllAsync<{ id: number }>('SELECT id FROM checklists ORDER BY created_at ASC, id ASC;')
  ).map((row) => row.id);

  const purchases: BackupPurchase[] = [];
  for (const summary of (await listPurchases(db)).reverse()) {
    const purchase = await getPurchase(db, summary.id);
    if (!purchase) continue;
    const checklistIndex = purchase.checklistId === null ? -1 : checklistIds.indexOf(purchase.checklistId);
    purchases.push({
      title: purchase.title,
      color: purchase.color,
      icon: purchase.icon ?? null,
      purchasedAt: purchase.purchasedAt,
      checklistIndex: checklistIndex < 0 ? null : checklistIndex,
      items: purchase.items.map(({ title, description, priority, quantity, price }) => ({
        title,
        description: description ?? null,
        priority,
        quantity,
        price,
      })),
    });
  }

  return { checklists: await listChecklistsForBackup(db), purchases };
}

async function listChecklistsForBackup(db: Database): Promise<BackupChecklist[]> {
  const checklistRows = await db.getAllAsync<ChecklistRow>(
    'SELECT id, title, created_at, color, icon, type FROM checklists ORDER BY created_at ASC, id ASC;',
  );
  const itemRows = await db.getAllAsync<ChecklistItemRow>(
    `SELECT id, checklist_id, name, position, done, priority, description, created_at, quantity, price
     FROM checklist_items
     ORDER BY checklist_id ASC, position ASC, id ASC;`,
  );

  const itemsByChecklist = new Map<number, BackupItem[]>();
  for (const row of itemRows) {
    const task = mapTaskFromRow(row, 0);
    const items = itemsByChecklist.get(task.checklistId) ?? [];
    items.push({
      title: task.title,
      description: task.description ?? null,
      priority: task.priority,
      completed: task.completed,
      createdAt: task.createdAt,
      quantity: task.quantity,
      price: task.price,
    });
    itemsByChecklist.set(task.checklistId, items);
  }

  return checklistRows.map((row) => {
    const checklist = mapChecklistRow(row);
    return {
      title: checklist.title,
      color: checklist.color,
      icon: checklist.icon ?? null,
      type: checklist.type,
      createdAt: checklist.createdAt,
      items: itemsByChecklist.get(checklist.id) ?? [],
    };
  });
}

/** Restaura tudo em uma transação: se algo falhar, os dados atuais permanecem. */
export async function restoreBackup(db: Database, backup: Backup, mode: RestoreMode): Promise<void> {
  await db.withTransactionAsync(async () => {
    if (mode === 'replace') {
      await db.runAsync('DELETE FROM checklist_items;');
      await db.runAsync('DELETE FROM checklists;');
      // Um backup sem histórico não apaga o histórico do aparelho.
      if (backup.purchases) {
        await db.runAsync('DELETE FROM purchase_items;');
        await db.runAsync('DELETE FROM purchases;');
      }
    }

    const checklistIds: number[] = [];

    for (const checklist of backup.checklists) {
      const result = await db.runAsync(
        'INSERT INTO checklists (title, created_at, color, icon, type) VALUES (?, ?, ?, ?, ?);',
        [checklist.title, checklist.createdAt, checklist.color, checklist.icon, checklist.type],
      );

      checklistIds.push(Number(result.lastInsertRowId));

      for (const [index, item] of checklist.items.entries()) {
        await db.runAsync(
          `INSERT INTO checklist_items (
             checklist_id, name, position, done, priority, description, created_at, quantity, price
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);`,
          [
            result.lastInsertRowId,
            item.title,
            index + 1,
            item.completed ? 1 : 0,
            item.priority,
            item.description,
            item.createdAt,
            item.quantity,
            item.price,
          ],
        );
      }
    }

    for (const purchase of backup.purchases ?? []) {
      await restorePurchase(db, purchase, checklistIds);
    }
  });
}

async function restorePurchase(db: Database, purchase: BackupPurchase, checklistIds: number[]): Promise<void> {
  // Restaurar o mesmo arquivo duas vezes não pode dobrar os gastos do mês.
  const existing = await db.getFirstAsync<{ id: number }>(
    'SELECT id FROM purchases WHERE purchased_at = ? AND title = ?;',
    [purchase.purchasedAt, purchase.title],
  );
  if (existing) return;

  const checklistId = purchase.checklistIndex === null ? null : checklistIds[purchase.checklistIndex];
  const result = await db.runAsync(
    'INSERT INTO purchases (checklist_id, title, color, icon, purchased_at) VALUES (?, ?, ?, ?, ?);',
    [checklistId, purchase.title, purchase.color, purchase.icon, purchase.purchasedAt],
  );

  for (const [index, item] of purchase.items.entries()) {
    await db.runAsync(
      `INSERT INTO purchase_items (purchase_id, name, position, priority, description, quantity, price)
       VALUES (?, ?, ?, ?, ?, ?, ?);`,
      [result.lastInsertRowId, item.title, index + 1, item.priority, item.description, item.quantity, item.price],
    );
  }
}
