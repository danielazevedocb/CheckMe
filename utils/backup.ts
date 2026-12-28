import type { ChecklistType, TaskPriority } from '@/types/checklist';

const BACKUP_APP = 'checkme';

/** Aumente ao mudar o formato e mantenha a leitura das versões anteriores. */
export const BACKUP_VERSION = 2;

export interface BackupItem {
  title: string;
  description: string | null;
  priority: TaskPriority;
  completed: boolean;
  createdAt: number;
  quantity: number;
  price: number | null;
}

export interface BackupChecklist {
  title: string;
  color: string;
  icon: string | null;
  type: ChecklistType;
  createdAt: number;
  /** Na ordem de exibição definida pelo usuário. */
  items: BackupItem[];
}

export type BackupPurchaseItem = Pick<BackupItem, 'title' | 'description' | 'priority' | 'quantity' | 'price'>;

export interface BackupPurchase {
  title: string;
  color: string;
  icon: string | null;
  purchasedAt: number;
  /** Posição da lista de origem em `checklists`, ou `null` se ela foi removida. */
  checklistIndex: number | null;
  items: BackupPurchaseItem[];
}

export interface Backup {
  app: typeof BACKUP_APP;
  version: number;
  exportedAt: number;
  checklists: BackupChecklist[];
  /** `null` em arquivos da versão 1, anteriores ao histórico de compras. */
  purchases: BackupPurchase[] | null;
}

/** Erro com mensagem pronta para mostrar ao usuário. */
export class BackupFormatError extends Error {}

export function createBackup(
  data: Pick<Backup, 'checklists' | 'purchases'>,
  exportedAt: number,
): Backup {
  return { app: BACKUP_APP, version: BACKUP_VERSION, exportedAt, ...data };
}

export function serializeBackup(backup: Backup): string {
  return JSON.stringify(backup, null, 2);
}

/** Usa a data local, para o nome bater com o dia em que a pessoa fez o backup. */
export function getBackupFileName(backup: Backup): string {
  const date = new Date(backup.exportedAt);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `checkme-backup-${date.getFullYear()}-${month}-${day}.json`;
}

export function countBackupItems(backup: Backup): number {
  return backup.checklists.reduce((total, checklist) => total + checklist.items.length, 0);
}

/** Valida o arquivo inteiro antes de qualquer escrita no banco. */
export function parseBackup(content: string): Backup {
  let data: unknown;
  try {
    data = JSON.parse(content);
  } catch {
    throw new BackupFormatError('O arquivo escolhido não é um backup do CheckMe.');
  }

  if (!isRecord(data) || data.app !== BACKUP_APP || !isPositiveInteger(data.version)) {
    throw new BackupFormatError('O arquivo escolhido não é um backup do CheckMe.');
  }
  if (data.version > BACKUP_VERSION) {
    throw new BackupFormatError('Este backup foi criado em uma versão mais nova do CheckMe. Atualize o app e tente de novo.');
  }

  const checklists = readArray(data.checklists).map(readChecklist);
  const purchases =
    data.version >= 2 ? readArray(data.purchases).map((value) => readPurchase(value, checklists.length)) : null;
  // O banco aceita uma única compra por lista.
  const links = (purchases ?? []).flatMap(({ checklistIndex }) => (checklistIndex === null ? [] : [checklistIndex]));
  if (new Set(links).size !== links.length) throw corrupted();

  return createBackup({ checklists, purchases }, readTimestamp(data.exportedAt));
}

function readPurchase(value: unknown, checklistCount: number): BackupPurchase {
  if (!isRecord(value)) throw corrupted();
  const { checklistIndex } = value;
  const validIndex =
    checklistIndex === null ||
    (Number.isSafeInteger(checklistIndex) &&
      (checklistIndex as number) >= 0 &&
      (checklistIndex as number) < checklistCount);
  if (!validIndex) throw corrupted();

  return {
    title: readTitle(value.title),
    color: readColor(value.color),
    icon: readOptionalText(value.icon),
    purchasedAt: readTimestamp(value.purchasedAt),
    checklistIndex: checklistIndex as number | null,
    items: readArray(value.items).map(readItemDetails),
  };
}

function readChecklist(value: unknown): BackupChecklist {
  if (!isRecord(value)) throw corrupted();
  if (value.type !== 'task' && value.type !== 'shopping') throw corrupted();

  return {
    title: readTitle(value.title),
    color: readColor(value.color),
    icon: readOptionalText(value.icon),
    type: value.type,
    createdAt: readTimestamp(value.createdAt),
    items: readArray(value.items).map(readItem),
  };
}

function readItem(value: unknown): BackupItem {
  if (!isRecord(value) || typeof value.completed !== 'boolean') throw corrupted();

  return {
    ...readItemDetails(value),
    completed: value.completed,
    createdAt: readTimestamp(value.createdAt),
  };
}

function readItemDetails(value: unknown): BackupPurchaseItem {
  if (!isRecord(value)) throw corrupted();
  const { priority, quantity, price } = value;
  if (priority !== 'HIGH' && priority !== 'MEDIUM' && priority !== 'LOW') throw corrupted();
  if (!isPositiveInteger(quantity)) throw corrupted();
  if (price !== null && !(typeof price === 'number' && Number.isFinite(price) && price >= 0)) throw corrupted();

  return {
    title: readTitle(value.title),
    description: readOptionalText(value.description),
    priority,
    quantity,
    price,
  };
}

function corrupted(): BackupFormatError {
  return new BackupFormatError('O backup está incompleto ou foi alterado, e não pode ser restaurado.');
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isPositiveInteger(value: unknown): value is number {
  return Number.isSafeInteger(value) && (value as number) >= 1;
}

function readArray(value: unknown): unknown[] {
  if (!Array.isArray(value)) throw corrupted();
  return value;
}

function readColor(value: unknown): string {
  if (typeof value !== 'string' || !/^#[0-9a-f]{6}$/i.test(value)) throw corrupted();
  return value;
}

function readTitle(value: unknown): string {
  if (typeof value !== 'string' || !value.trim()) throw corrupted();
  return value;
}

function readOptionalText(value: unknown): string | null {
  if (value === null) return null;
  if (typeof value !== 'string') throw corrupted();
  return value;
}

function readTimestamp(value: unknown): number {
  if (!Number.isSafeInteger(value) || (value as number) < 0) throw corrupted();
  return value as number;
}
