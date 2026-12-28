import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { ActivityIndicator, Pressable, SectionList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { EmptyState } from '@/components/ui/empty-state';
import { Colors, Shapes } from '@/constants/theme';
import { useThemeMode } from '@/contexts/theme-context';
import { usePurchases } from '@/hooks/use-purchases';
import { useResponsiveLayout } from '@/hooks/use-responsive-layout';
import type { PurchaseSummary } from '@/types/purchase';
import { formatCurrency, formatDayMonth } from '@/utils/format';
import { groupPurchasesByMonth } from '@/utils/purchases';

function formatItemCount(count: number): string {
  return count === 1 ? '1 item' : `${count} itens`;
}

export default function PurchasesScreen(): JSX.Element {
  const router = useRouter();
  const { resolved } = useThemeMode();
  const palette = Colors[resolved];
  const insets = useSafeAreaInsets();
  const { gutter, contentWidth, isNarrow } = useResponsiveLayout();
  const { data: purchases, loading, error, refresh } = usePurchases();
  const months = useMemo(() => groupPurchasesByMonth(purchases ?? []), [purchases]);

  if (loading && !purchases) {
    return (
      <View
        style={[styles.centered, { backgroundColor: palette.background }]}
        accessibilityLabel="Carregando histórico de compras">
        <ActivityIndicator />
      </View>
    );
  }

  if (error || months.length === 0) {
    return (
      <View style={[styles.centered, { backgroundColor: palette.background }]}>
        <EmptyState
          title={error ? 'Falha ao carregar' : 'Nenhuma compra ainda'}
          description={
            error
              ? 'Não foi possível abrir o histórico.'
              : 'Em uma lista de mercado, marque o que comprou e toque em "Finalizar compra".'
          }
          actionLabel={error ? 'Tentar de novo' : undefined}
          onPressAction={error ? refresh : undefined}
        />
      </View>
    );
  }

  const renderPurchase = ({ item }: { item: PurchaseSummary }) => (
    <Pressable
      onPress={() => router.push(`/purchases/${item.id}`)}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.purchase,
        { backgroundColor: palette.surfaceContainer, opacity: pressed ? 0.8 : 1 },
      ]}>
      <View style={[styles.purchaseText, isNarrow && styles.purchaseTextNarrow]}>
        <ThemedText type="defaultSemiBold" numberOfLines={2}>
          {[item.icon, item.title].filter(Boolean).join(' ')}
        </ThemedText>
        <ThemedText style={[styles.detail, { color: palette.textMuted }]}>
          {formatDayMonth(item.purchasedAt)} · {formatItemCount(item.itemCount)}
        </ThemedText>
      </View>
      <ThemedText type="defaultSemiBold">
        {item.unpricedCount === item.itemCount ? 'Sem preço' : formatCurrency(item.total)}
      </ThemedText>
      <Ionicons name="chevron-forward" size={18} color={palette.textMuted} />
    </Pressable>
  );

  return (
    <SectionList
      style={{ backgroundColor: palette.background }}
      contentContainerStyle={[
        styles.content,
        { maxWidth: contentWidth, paddingHorizontal: gutter, paddingBottom: insets.bottom + 24 },
      ]}
      sections={months}
      keyExtractor={(purchase) => purchase.id.toString()}
      stickySectionHeadersEnabled={false}
      renderSectionHeader={({ section }) => (
        <View style={styles.month} accessibilityRole="header">
          <ThemedText type="subtitle">{section.title}</ThemedText>
          <ThemedText type="defaultSemiBold" style={{ color: palette.success }}>
            {formatCurrency(section.total)}
          </ThemedText>
        </View>
      )}
      renderItem={renderPurchase}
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
    gap: 8,
  },
  month: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    columnGap: 12,
    paddingTop: 16,
  },
  purchase: {
    minHeight: 64,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'flex-end',
    columnGap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: Shapes.medium,
  },
  purchaseText: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 160,
  },
  purchaseTextNarrow: {
    width: '100%',
    flexBasis: 'auto',
    flexShrink: 0,
  },
  detail: {
    fontSize: 13,
    lineHeight: 18,
  },
});
