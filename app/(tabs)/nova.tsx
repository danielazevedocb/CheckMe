import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ChecklistForm, type ChecklistFormValues } from '@/components/checklist/checklist-form';
import { Button } from '@/components/ui/button';
import { DEFAULT_CHECKLIST_COLOR } from '@/constants/checklist-colors';
import { Colors, Layout, Shapes } from '@/constants/theme';
import { useDatabase } from '@/contexts/database-context';
import { useThemeMode } from '@/contexts/theme-context';
import { useLastPurchase } from '@/hooks/use-last-purchase';
import { useResponsiveLayout } from '@/hooks/use-responsive-layout';
import { createChecklist } from '@/repositories/checklist-repository';
import type { ChecklistType } from '@/types/checklist';

const TYPE_OPTIONS: { type: ChecklistType; icon: string; label: string; description: string }[] = [
  { type: 'task', icon: '✅', label: 'Dia a dia', description: 'Tarefas com prioridade' },
  { type: 'shopping', icon: '🛒', label: 'Mercado', description: 'Itens com qtd. e valor' },
];

export default function NovaChecklistScreen(): JSX.Element {
  const router = useRouter();
  const db = useDatabase();
  const { resolved } = useThemeMode();
  const palette = Colors[resolved];
  const { gutter, isNarrow } = useResponsiveLayout();
  const [saving, setSaving] = useState(false);
  const { data: lastPurchase } = useLastPurchase();

  // O tipo vem do parâmetro da rota para acompanhar a escolha feita na tela inicial.
  const { type: typeParam } = useLocalSearchParams<{ type?: string }>();
  const checklistType: ChecklistType = typeParam === 'shopping' ? 'shopping' : 'task';
  const [formKey, setFormKey] = useState(0);

  const initialValues: ChecklistFormValues = {
    title: '',
    color: DEFAULT_CHECKLIST_COLOR,
    icon: null,
  };

  const handleSubmit = async (values: ChecklistFormValues) => {
    if (saving) return;
    setSaving(true);
    try {
      const checklistId = await createChecklist(db, {
        title: values.title,
        color: values.color,
        icon: values.icon,
        type: checklistType,
      });
      setFormKey((current) => current + 1);
      router.push(`/checklist/${checklistId}`);
    } catch (error) {
      Alert.alert('Erro ao salvar', 'Não foi possível criar a checklist. Tente novamente.');
      console.error(error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: palette.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={[styles.container, { paddingHorizontal: gutter }]}
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic">
        <View style={[styles.typeRow, isNarrow && styles.typeColumn]}>
          {TYPE_OPTIONS.map((opt) => {
            const selected = checklistType === opt.type;
            return (
              <Pressable
                key={opt.type}
                onPress={() => router.setParams({ type: opt.type })}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                accessibilityLabel={opt.label}
                style={[
                  styles.typeCard,
                  isNarrow && styles.typeCardNarrow,
                  {
                    backgroundColor: selected ? palette.primaryContainer : palette.surface,
                    borderColor: selected ? palette.primary : palette.border,
                  },
                ]}>
                <Text style={styles.typeIcon}>{opt.icon}</Text>
                <View style={isNarrow ? styles.typeTextNarrow : styles.typeText}>
                  <Text style={[styles.typeLabel, { color: selected ? palette.onPrimaryContainer : palette.text }]}>
                    {opt.label}
                  </Text>
                  <Text
                    style={[
                      styles.typeDesc,
                      isNarrow && styles.typeDescNarrow,
                      { color: selected ? palette.onPrimaryContainer : palette.textMuted },
                    ]}>
                    {opt.description}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>

        {checklistType === 'shopping' && lastPurchase ? (
          <Button
            label="Repetir última compra"
            variant="secondary"
            icon={<Ionicons name="repeat" size={20} color={palette.primary} />}
            onPress={() => router.push('/checklist/repeat')}
            disabled={saving}
          />
        ) : null}

        <ChecklistForm
          key={formKey}
          initialValues={initialValues}
          submitLabel="Criar checklist"
          onSubmit={handleSubmit}
          loading={saving}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  container: {
    width: '100%',
    maxWidth: Layout.maxFormWidth,
    alignSelf: 'center',
    paddingTop: 16,
    paddingBottom: 48,
    gap: 16,
  },
  typeRow: {
    flexDirection: 'row',
    gap: 12,
  },
  typeColumn: {
    flexDirection: 'column',
  },
  typeCard: {
    flex: 1,
    minHeight: 88,
    borderRadius: Shapes.medium,
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 12,
    alignItems: 'center',
    gap: 4,
  },
  typeCardNarrow: {
    flex: 0,
    minHeight: 64,
    flexDirection: 'row',
    gap: 12,
  },
  typeText: {
    alignItems: 'center',
    gap: 4,
  },
  typeTextNarrow: {
    flex: 1,
  },
  typeDescNarrow: {
    textAlign: 'left',
  },
  typeIcon: {
    fontSize: 24,
  },
  typeLabel: {
    fontSize: 15,
    fontWeight: '700',
  },
  typeDesc: {
    fontSize: 12,
    textAlign: 'center',
  },
});
