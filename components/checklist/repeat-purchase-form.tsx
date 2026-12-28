import { useCallback, useMemo, useState } from 'react';
import { FlatList, type ListRenderItemInfo, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PurchaseItemRow } from '@/components/checklist/purchase-item-row';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { Colors, Layout } from '@/constants/theme';
import { useThemeMode } from '@/contexts/theme-context';
import { useResponsiveLayout } from '@/hooks/use-responsive-layout';
import type { RepeatableItem, RepeatablePurchase } from '@/types/purchase';
import { formatCurrency, formatDayMonth } from '@/utils/format';

export interface RepeatPurchaseValues {
  title: string;
  items: RepeatableItem[];
}

interface RepeatPurchaseFormProps {
  purchase: RepeatablePurchase;
  onSubmit: (values: RepeatPurchaseValues) => void | Promise<void>;
  loading?: boolean;
}

type Choices = Record<number, { selected: boolean; quantity: number }>;

function ItemSeparator(): JSX.Element {
  return <View style={styles.separator} />;
}

export function RepeatPurchaseForm({
  purchase,
  onSubmit,
  loading = false,
}: RepeatPurchaseFormProps): JSX.Element {
  const { resolved } = useThemeMode();
  const palette = Colors[resolved];
  const insets = useSafeAreaInsets();
  const { gutter } = useResponsiveLayout();

  const [title, setTitle] = useState(() => `Compra de ${formatDayMonth(Date.now())}`);
  const [titleError, setTitleError] = useState<string | undefined>();
  // Só o que foi comprado da última vez começa selecionado.
  const [choices, setChoices] = useState<Choices>(() =>
    Object.fromEntries(
      purchase.items.map((item) => [item.id, { selected: item.completed, quantity: item.quantity }]),
    ),
  );

  const orderedItems = useMemo(
    () => [...purchase.items].sort((a, b) => Number(b.completed) - Number(a.completed)),
    [purchase.items],
  );

  const selectedItems = useMemo(
    () =>
      orderedItems
        .filter((item) => choices[item.id]?.selected)
        .map((item) => ({ ...item, quantity: choices[item.id].quantity })),
    [choices, orderedItems],
  );
  const estimatedTotal = selectedItems.reduce((sum, item) => sum + item.quantity * (item.price ?? 0), 0);

  const handleToggle = useCallback((itemId: number) => {
    setChoices((current) => ({
      ...current,
      [itemId]: { ...current[itemId], selected: !current[itemId].selected },
    }));
  }, []);

  const handleChangeQuantity = useCallback((itemId: number, quantity: number) => {
    setChoices((current) => ({
      ...current,
      [itemId]: { ...current[itemId], quantity: Math.max(1, quantity) },
    }));
  }, []);

  const handleSubmit = () => {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setTitleError('Informe um título para a checklist.');
      return;
    }

    void onSubmit({ title: trimmedTitle, items: selectedItems });
  };

  const renderItem = useCallback(
    ({ item }: ListRenderItemInfo<RepeatableItem>) => (
      <PurchaseItemRow
        itemId={item.id}
        title={item.title}
        price={item.price}
        quantity={choices[item.id].quantity}
        selected={choices[item.id].selected}
        disabled={loading}
        onToggle={handleToggle}
        onChangeQuantity={handleChangeQuantity}
      />
    ),
    [choices, handleChangeQuantity, handleToggle, loading],
  );

  return (
    <View style={styles.flex}>
      <FlatList
        style={styles.flex}
        contentContainerStyle={[styles.content, { paddingHorizontal: gutter }]}
        data={orderedItems}
        extraData={choices}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderItem}
        ItemSeparatorComponent={ItemSeparator}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        ListHeaderComponent={
          <View style={styles.header}>
            <TextField
              label="Título"
              value={title}
              onChangeText={(value) => {
                setTitle(value);
                if (value.trim()) setTitleError(undefined);
              }}
              errorMessage={titleError}
              editable={!loading}
            />
            <ThemedText style={{ color: palette.textMuted }}>
              {`Itens de "${purchase.title}".`}
              {purchase.items.some((item) => !item.completed) ? ' Os não comprados vêm desmarcados.' : ''}
            </ThemedText>
          </View>
        }
      />

      <View
        style={[
          styles.footer,
          {
            backgroundColor: palette.surfaceContainer,
            paddingHorizontal: gutter,
            paddingBottom: Math.max(16, insets.bottom + 8),
          },
        ]}>
        <View style={styles.footerContent}>
          <View style={styles.totalRow}>
            <ThemedText style={{ color: palette.textMuted }}>
              {selectedItems.length === 1 ? '1 item' : `${selectedItems.length} itens`}
            </ThemedText>
            {estimatedTotal > 0 ? (
              <ThemedText type="defaultSemiBold">Estimativa: {formatCurrency(estimatedTotal)}</ThemedText>
            ) : null}
          </View>
          <Button
            label="Criar lista"
            onPress={handleSubmit}
            loading={loading}
            disabled={selectedItems.length === 0}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    width: '100%',
    maxWidth: Layout.maxFormWidth,
    alignSelf: 'center',
    paddingVertical: 16,
  },
  header: {
    gap: 16,
    marginBottom: 16,
  },
  separator: {
    height: 8,
  },
  footer: {
    paddingTop: 12,
  },
  footerContent: {
    width: '100%',
    maxWidth: Layout.maxFormWidth,
    alignSelf: 'center',
    gap: 12,
  },
  totalRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    columnGap: 12,
  },
});
