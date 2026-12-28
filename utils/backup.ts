import type { ChecklistType, TaskPriority } from '@/types/checklist';

const BACKUP_APP = 'checkme';

/** Aumente ao mudar o formato e mantenha a leitura das versões anteriores. */
export const BACKUP_VERSION = 1;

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

export interface Backup {
  app: typeof BACKUP_APP;
  version: number;
  exportedAt: number;
  checklists: BackupChecklist[];
}

/** Erro com mensagem pronta para mostrar ao usuário. */
export class BackupFormatError extends Error {}

export function createBackup(checklists: BackupChecklist[], exportedAt: number): Backup {
  return { app: BACKUP_APP, version: BACKUP_VERSION, exportedAt, checklists };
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

  return createBackup(readArray(data.checklists).map(readChecklist), readTimestamp(data.exportedAt));
}

function readChecklist(value: unknown): BackupChecklist {
  if (!isRecord(value)) throw corrupted();
  if (value.type !== 'task' && value.type !== 'shopping') throw corrupted();
  if (typeof value.color !== 'string' || !/^#[0-9a-f]{6}$/i.test(value.color)) throw corrupted();

  return {
    title: readTitle(value.title),
    color: value.color,
    icon: readOptionalText(value.icon),
    type: value.type,
    createdAt: readTimestamp(value.createdAt),
    items: readArray(value.items).map(readItem),
  };
}

function readItem(value: unknown): BackupItem {
  if (!isRecord(value)) throw corrupted();
  const { priority, completed, quantity, price } = value;
  if (priority !== 'HIGH' && priority !== 'MEDIUM' && priority !== 'LOW') throw corrupted();
  if (typeof completed !== 'boolean' || !isPositiveInteger(quantity)) throw corrupted();
  if (price !== null && !(typeof price === 'number' && Number.isFinite(price) && price >= 0)) throw corrupted();

  return {
    title: readTitle(value.title),
    description: readOptionalText(value.description),
    priority,
    completed,
    createdAt: readTimestamp(value.createdAt),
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
