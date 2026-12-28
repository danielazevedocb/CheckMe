import type { Database } from '@/lib/database';
import { mapChecklistRow, mapTaskFromRow, type ChecklistItemRow, type ChecklistRow } from '@/types/checklist';
import type { Backup, BackupChecklist, BackupItem } from '@/utils/backup';

export type RestoreMode = 'add' | 'replace';

export async function listChecklistsForBackup(db: Database): Promise<BackupChecklist[]> {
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
    }

    for (const checklist of backup.checklists) {
      const result = await db.runAsync(
        'INSERT INTO checklists (title, created_at, color, icon, type) VALUES (?, ?, ?, ?, ?);',
        [checklist.title, checklist.createdAt, checklist.color, checklist.icon, checklist.type],
      );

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
  });
}
