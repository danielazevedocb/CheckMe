import { useState } from 'react';
import { Alert, Platform, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ActionSheet } from '@/components/ui/action-sheet';
import { Button } from '@/components/ui/button';
import { Colors } from '@/constants/theme';
import { useDatabase } from '@/contexts/database-context';
import { useThemeMode } from '@/contexts/theme-context';
import { pickBackupFile, saveBackupToFolder, shareBackupFile } from '@/lib/backup-file';
import { getBackupData, restoreBackup, type RestoreMode } from '@/repositories/backup-repository';
import { BackupFormatError, countBackupItems, createBackup, type Backup } from '@/utils/backup';
import { formatFullDate } from '@/utils/format';

type BusyAction = 'export' | 'restore';

function pluralize(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

function isEmptyBackup({ checklists, purchases }: Pick<Backup, 'checklists' | 'purchases'>): boolean {
  return checklists.length === 0 && !purchases?.length;
}

export function BackupSection(): JSX.Element {
  const db = useDatabase();
  const { resolved } = useThemeMode();
  const palette = Colors[resolved];
  const [busy, setBusy] = useState<BusyAction | null>(null);
  const [exportMenuVisible, setExportMenuVisible] = useState(false);

  const runExport = async (destination: 'folder' | 'share') => {
    setBusy('export');
    try {
      const data = await getBackupData(db);
      if (isEmptyBackup(data)) {
        Alert.alert('Nada para salvar', 'Crie uma checklist antes de fazer o backup.');
        return;
      }

      const backup = createBackup(data, Date.now());
      if (destination === 'share') {
        await shareBackupFile(backup);
      } else if (await saveBackupToFolder(backup)) {
        Alert.alert('Backup salvo', 'O arquivo está na pasta que você escolheu.');
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Erro no backup', 'Não foi possível criar o arquivo. Tente novamente.');
    } finally {
      setBusy(null);
    }
  };

  const handleExport = () => {
    // No iOS, o menu de compartilhamento já inclui "Salvar em Arquivos".
    if (Platform.OS === 'android') {
      setExportMenuVisible(true);
    } else {
      void runExport('share');
    }
  };

  const runRestore = async (backup: Backup, mode: RestoreMode) => {
    setBusy('restore');
    try {
      await restoreBackup(db, backup, mode);
      Alert.alert('Backup restaurado', 'Suas listas já estão na tela inicial.');
    } catch (error) {
      console.error(error);
      Alert.alert('Erro ao restaurar', 'Nada foi alterado. Tente novamente.');
    } finally {
      setBusy(null);
    }
  };

  const confirmReplace = (backup: Backup) => {
    Alert.alert(
      'Substituir todas as listas?',
      backup.purchases
        ? 'As listas e o histórico de compras atuais serão apagados e trocados pelos do backup. Esta ação não pode ser desfeita.'
        : 'As listas atuais serão apagadas e trocadas pelas do backup. O histórico de compras não muda. Esta ação não pode ser desfeita.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Substituir', style: 'destructive', onPress: () => void runRestore(backup, 'replace') },
      ],
    );
  };

  const handleRestore = async () => {
    setBusy('restore');
    try {
      const backup = await pickBackupFile();
      if (!backup) return;

      if (isEmptyBackup(backup)) {
        Alert.alert('Backup vazio', 'Este arquivo não tem listas nem compras.');
        return;
      }

      const lists = pluralize(backup.checklists.length, 'lista', 'listas');
      const items = pluralize(countBackupItems(backup), 'item', 'itens');
      const purchases = backup.purchases?.length
        ? ` Inclui ${pluralize(backup.purchases.length, 'compra', 'compras')} no histórico.`
        : '';
      Alert.alert(
        'Restaurar backup',
        `Backup de ${formatFullDate(backup.exportedAt)}, com ${lists} e ${items}.${purchases} O que fazer com as listas atuais?`,
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Substituir', style: 'destructive', onPress: () => confirmReplace(backup) },
          { text: 'Manter e adicionar', onPress: () => void runRestore(backup, 'add') },
        ],
      );
    } catch (error) {
      if (error instanceof BackupFormatError) {
        Alert.alert('Não foi possível restaurar', error.message);
      } else {
        console.error(error);
        Alert.alert('Erro ao abrir o arquivo', 'Não foi possível ler o arquivo escolhido. Tente novamente.');
      }
    } finally {
      setBusy(null);
    }
  };

  return (
    <View style={styles.container}>
      <ThemedText type="subtitle">Backup</ThemedText>
      <ThemedText style={{ color: palette.textMuted }}>
        Suas listas e compras ficam só neste aparelho. Salve uma cópia para não perdê-las. O arquivo não é protegido por senha.
      </ThemedText>
      <Button label="Fazer backup" onPress={handleExport} loading={busy === 'export'} disabled={busy !== null} />
      <Button
        label="Restaurar backup"
        variant="secondary"
        onPress={handleRestore}
        loading={busy === 'restore'}
        disabled={busy !== null}
      />
      <ActionSheet
        visible={exportMenuVisible}
        title="Onde guardar o backup?"
        onClose={() => setExportMenuVisible(false)}
        actions={[
          { label: 'Salvar no aparelho', icon: 'folder-outline', onPress: () => void runExport('folder') },
          { label: 'Compartilhar', icon: 'share-social-outline', onPress: () => void runExport('share') },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 16,
    gap: 12,
  },
});
