import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { BackupFormatError, getBackupFileName, parseBackup, serializeBackup, type Backup } from '@/utils/backup';

const BACKUP_MIME_TYPE = 'application/json';
const MAX_BACKUP_BYTES = 10 * 1024 * 1024;

/** Grava o backup na pasta escolhida. Retorna `false` quando a pessoa cancela. */
export async function saveBackupToFolder(backup: Backup): Promise<boolean> {
  let folder: Directory;
  try {
    folder = await Directory.pickDirectoryAsync();
  } catch (error) {
    if (isPickerCancellation(error)) return false;
    throw error;
  }

  const file = folder.createFile(getBackupFileName(backup), BACKUP_MIME_TYPE);
  await file.write(serializeBackup(backup));
  return true;
}

/** Grava o backup em um arquivo temporário e abre o compartilhamento do sistema. */
export async function shareBackupFile(backup: Backup): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('Sharing is not available on this device');
  }

  const file = new File(Paths.cache, getBackupFileName(backup));
  file.create({ overwrite: true });
  await file.write(serializeBackup(backup));

  await Sharing.shareAsync(file.uri, {
    mimeType: BACKUP_MIME_TYPE,
    UTI: 'public.json',
    dialogTitle: 'Salvar backup do CheckMe',
  });
}

/** Retorna `null` quando a pessoa cancela a escolha. */
export async function pickBackupFile(): Promise<Backup | null> {
  // Alguns apps devolvem JSON com outro tipo MIME; o conteúdo é validado depois.
  const picked = await File.pickFileAsync({ mimeTypes: '*/*' });
  if (picked.canceled) return null;

  if ((picked.result.size ?? 0) > MAX_BACKUP_BYTES) {
    throw new BackupFormatError('O arquivo é grande demais para ser um backup do CheckMe.');
  }

  return parseBackup(await picked.result.text());
}

/** O seletor de pastas não devolve um resultado ao ser cancelado; ele lança um erro. */
function isPickerCancellation(error: unknown): boolean {
  return error instanceof Error && /cancel/i.test(error.message);
}
