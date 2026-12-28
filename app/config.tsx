import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackupSection } from '@/components/settings/backup-section';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Colors, Layout, Shapes } from '@/constants/theme';
import { useThemeMode } from '@/contexts/theme-context';
import { resetDatabase } from '@/lib/database';
import { useResponsiveLayout } from '@/hooks/use-responsive-layout';

const OPTIONS: { mode: 'light' | 'dark' | 'system'; title: string; description?: string }[] = [
  { mode: 'light', title: 'Claro' },
  { mode: 'dark', title: 'Escuro' },
  { mode: 'system', title: 'Automático', description: 'Segue o tema do sistema.' },
];

const appVersion = Constants.expoConfig?.version;

export default function ConfigScreen(): JSX.Element {
  const { mode, setMode, resolved } = useThemeMode();
  const palette = Colors[resolved];
  const { gutter } = useResponsiveLayout();
  const insets = useSafeAreaInsets();

  const handleResetDatabase = () => {
    Alert.alert(
      'Apagar todas as listas?',
      'As listas e o histórico de compras deste aparelho serão apagados. Esta ação não pode ser desfeita.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Apagar tudo',
          style: 'destructive',
          onPress: async () => {
            try {
              await resetDatabase();
              Alert.alert('Listas apagadas', 'O CheckMe está vazio e pronto para usar.');
            } catch (error) {
              Alert.alert('Erro', 'Não foi possível apagar as listas. Tente novamente.');
              console.error(error);
            }
          },
        },
      ],
    );
  };

  return (
    <ScrollView
      style={{ backgroundColor: palette.background }}
      contentContainerStyle={[styles.container, { paddingHorizontal: gutter, paddingBottom: insets.bottom + 32 }]}
      contentInsetAdjustmentBehavior="automatic"
      accessibilityLabel="Configurações">
      <View style={styles.content}>
      <ThemedText type="subtitle">Tema</ThemedText>

      <View style={styles.list}>
        {OPTIONS.map((option) => {
          const selected = option.mode === mode;
          return (
            <Pressable
              key={option.mode}
              onPress={() => setMode(option.mode)}
              style={[
                styles.item,
                {
                  backgroundColor: palette.surface,
                  borderColor: selected ? palette.primary : palette.border,
                },
              ]}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              accessibilityLabel={option.title}>
              <View style={styles.itemText}>
                <ThemedText type="defaultSemiBold">{option.title}</ThemedText>
                {option.description ? (
                  <ThemedText style={{ color: palette.textMuted }}>{option.description}</ThemedText>
                ) : null}
              </View>
              {selected ? <Ionicons name="checkmark-circle" size={24} color={palette.primary} /> : null}
            </Pressable>
          );
        })}
      </View>

      <BackupSection />

      <View style={styles.dangerZone}>
        <ThemedText type="subtitle">Apagar dados</ThemedText>
        <ThemedText style={{ color: palette.textMuted, fontSize: 13 }}>
          Faça um backup antes. Não é possível recuperar as listas e o histórico de compras.
        </ThemedText>
        <Button label="Apagar todas as listas" variant="danger" onPress={handleResetDatabase} />
      </View>

      {appVersion ? (
        <ThemedText style={[styles.version, { color: palette.textMuted }]}>CheckMe versão {appVersion}</ThemedText>
      ) : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    width: '100%',
    maxWidth: Layout.maxFormWidth,
    alignSelf: 'center',
    paddingTop: 24,
  },
  content: {
    flex: 1,
    gap: 16,
  },
  list: {
    gap: 8,
  },
  item: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    minHeight: 56,
    borderRadius: Shapes.medium,
    borderWidth: StyleSheet.hairlineWidth,
  },
  itemText: {
    flex: 1,
    paddingRight: 12,
  },
  version: {
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 8,
  },
  dangerZone: {
    marginTop: 'auto',
    paddingTop: 32,
    gap: 8,
  },
});
