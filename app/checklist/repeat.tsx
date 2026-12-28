import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';

import { RepeatPurchaseForm, type RepeatPurchaseValues } from '@/components/checklist/repeat-purchase-form';
import { EmptyState } from '@/components/ui/empty-state';
import { DEFAULT_CHECKLIST_COLOR } from '@/constants/checklist-colors';
import { Colors } from '@/constants/theme';
import { useDatabase } from '@/contexts/database-context';
import { useThemeMode } from '@/contexts/theme-context';
import { useLastPurchase } from '@/hooks/use-last-purchase';
import { createChecklistWithItems } from '@/repositories/checklist-repository';

export default function RepeatPurchaseScreen(): JSX.Element {
  const router = useRouter();
  const db = useDatabase();
  const { resolved } = useThemeMode();
  const palette = Colors[resolved];
  const { data: purchase, loading, error, refresh } = useLastPurchase();
  const [saving, setSaving] = useState(false);

  const handleSubmit = async ({ title, items }: RepeatPurchaseValues) => {
    if (saving || !purchase) return;

    setSaving(true);
    try {
      const checklistId = await createChecklistWithItems(
        db,
        {
          title,
          color: purchase.color ?? DEFAULT_CHECKLIST_COLOR,
          icon: purchase.icon,
          type: 'shopping',
        },
        items,
      );
      router.replace(`/checklist/${checklistId}`);
    } catch (err) {
      Alert.alert('Erro ao salvar', 'Não foi possível criar a lista. Tente novamente.');
      console.error(err);
      setSaving(false);
    }
  };

  if (loading && !purchase) {
    return (
      <View
        style={[styles.centered, { backgroundColor: palette.background }]}
        accessibilityLabel="Carregando última compra">
        <ActivityIndicator />
      </View>
    );
  }

  if (error || !purchase) {
    return (
      <View style={[styles.centered, { backgroundColor: palette.background }]}>
        <EmptyState
          title={error ? 'Falha ao carregar' : 'Nenhuma compra anterior'}
          description={
            error
              ? 'Não foi possível abrir a última compra.'
              : 'Marque os itens comprados em uma lista de mercado para poder repeti-la.'
          }
          actionLabel={error ? 'Tentar de novo' : 'Voltar'}
          onPressAction={error ? refresh : () => router.back()}
        />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: palette.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <RepeatPurchaseForm key={purchase.id} purchase={purchase} onSubmit={handleSubmit} loading={saving} />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
