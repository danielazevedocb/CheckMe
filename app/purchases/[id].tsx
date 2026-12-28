import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Alert, FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Colors } from '@/constants/theme';
import { useDatabase } from '@/contexts/database-context';
import { useThemeMode } from '@/contexts/theme-context';
import { usePurchase } from '@/hooks/use-purchases';
import { useResponsiveLayout } from '@/hooks/use-responsive-layout';
import { deletePurchase } from '@/repositories/purchase-repository';
import type { PurchaseItem } from '@/types/purchase';
import { formatCurrency, formatFullDate } from '@/utils/format';

function formatItemPrice({ quantity, price }: PurchaseItem): string {
  if (price == null) return 'Sem preço';
  return quantity > 1 ? `${quantity}x ${formatCurrency(price)}` : formatCurrency(price);
}

export default function PurchaseDetailsScreen(): JSX.Element {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const db = useDatabase();
  const { resolved } = useThemeMode();
  const palette = Colors[resolved];
  const insets = useSafeAreaInsets();
  const { gutter, contentWidth } = useResponsiveLayout();
  const { data: purchase, loading } = usePurchase(Number(id));

  const handleDelete = () => {
    if (!purchase) return;

    Alert.alert(
      'Remover do histórico?',
      `A compra "${purchase.title}" deixa de contar nos gastos e nas sugestões. A lista não é apagada.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Remover',
          style: 'destructive',
          onPress: async () => {
            try {
              await deletePurchase(db, purchase.id);
              router.back();
            } catch (error) {
              Alert.alert('Erro', 'Não foi possível remover a compra. Tente novamente.');
              console.error(error);
            }
          },
        },
      ],
    );
  };

  if (!purchase) {
    return (
      <View style={[styles.centered, { backgroundColor: palette.background }]}>
        {loading ? (
          <ActivityIndicator accessibilityLabel="Carregando compra" />
        ) : (
          <EmptyState
            title="Compra não encontrada"
            description="Ela pode ter sido removida."
            actionLabel="Voltar"
            onPressAction={() => router.back()}
          />
        )}
      </View>
    );
  }

  return (
    <FlatList
      style={{ backgroundColor: palette.background }}
      contentContainerStyle={[
        styles.content,
        { maxWidth: contentWidth, paddingHorizontal: gutter, paddingBottom: insets.bottom + 24 },
      ]}
      data={purchase.items}
      keyExtractor={(item) => item.id.toString()}
      ListHeaderComponent={
        <View style={styles.header}>
          <ThemedText type="subtitle">{[purchase.icon, purchase.title].filter(Boolean).join(' ')}</ThemedText>
          <ThemedText style={{ color: palette.textMuted }}>{formatFullDate(purchase.purchasedAt)}</ThemedText>
          <View style={styles.totalRow}>
            <ThemedText type="defaultSemiBold">Total</ThemedText>
            <ThemedText type="defaultSemiBold" style={{ color: palette.success }}>
              {formatCurrency(purchase.total)}
            </ThemedText>
          </View>
          {purchase.unpricedCount > 0 ? (
            <ThemedText style={[styles.note, { color: palette.textMuted }]}>
              {purchase.unpricedCount === 1
                ? '1 item sem preço não entra no total.'
                : `${purchase.unpricedCount} itens sem preço não entram no total.`}
            </ThemedText>
          ) : null}
        </View>
      }
      renderItem={({ item }) => (
        <View style={[styles.item, { borderBottomColor: palette.border }]}>
          <ThemedText style={styles.itemTitle}>{item.title}</ThemedText>
          <ThemedText style={{ color: palette.textMuted }}>{formatItemPrice(item)}</ThemedText>
        </View>
      )}
      ListFooterComponent={
        <Button label="Remover do histórico" variant="danger" onPress={handleDelete} style={styles.deleteButton} />
      }
    />
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    width: '100%',
    alignSelf: 'center',
    paddingTop: 16,
  },
  header: {
    gap: 4,
    marginBottom: 8,
  },
  totalRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    columnGap: 12,
    marginTop: 8,
  },
  note: {
    fontSize: 13,
    lineHeight: 18,
  },
  item: {
    minHeight: 48,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: 12,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  itemTitle: {
    flexShrink: 1,
  },
  deleteButton: {
    marginTop: 24,
  },
});
