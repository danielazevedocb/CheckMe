import { Ionicons } from '@expo/vector-icons';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Colors, Shapes } from '@/constants/theme';
import { useThemeMode } from '@/contexts/theme-context';
import { useResponsiveLayout } from '@/hooks/use-responsive-layout';
import { formatCurrency } from '@/utils/format';

interface PurchaseItemRowProps {
  itemId: number;
  title: string;
  price: number | null;
  quantity: number;
  selected: boolean;
  disabled?: boolean;
  onToggle: (itemId: number) => void;
  onChangeQuantity: (itemId: number, quantity: number) => void;
}

function PurchaseItemRowComponent({
  itemId,
  title,
  price,
  quantity,
  selected,
  disabled = false,
  onToggle,
  onChangeQuantity,
}: PurchaseItemRowProps): JSX.Element {
  const { resolved } = useThemeMode();
  const palette = Colors[resolved];
  const { isNarrow } = useResponsiveLayout();
  const decreaseDisabled = disabled || !selected || quantity <= 1;
  const increaseDisabled = disabled || !selected;

  return (
    <View
      style={[
        styles.container,
        isNarrow && styles.containerNarrow,
        { backgroundColor: palette.surfaceContainer },
      ]}>
      <Pressable
        onPress={() => onToggle(itemId)}
        disabled={disabled}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: selected, disabled }}
        accessibilityLabel={title}
        style={[styles.main, isNarrow && styles.mainNarrow]}>
        <Ionicons
          name={selected ? 'checkbox' : 'square-outline'}
          size={24}
          color={selected ? palette.primary : palette.textMuted}
        />
        <View style={styles.textGroup}>
          <ThemedText type="defaultSemiBold" style={{ color: selected ? palette.text : palette.textMuted }}>
            {title}
          </ThemedText>
          {price != null ? (
            <ThemedText style={[styles.price, { color: palette.textMuted }]}>
              {formatCurrency(price)} cada
            </ThemedText>
          ) : null}
        </View>
      </Pressable>

      <View style={styles.stepper}>
        <Pressable
          onPress={() => onChangeQuantity(itemId, quantity - 1)}
          disabled={decreaseDisabled}
          accessibilityRole="button"
          accessibilityState={{ disabled: decreaseDisabled }}
          accessibilityLabel={`Diminuir quantidade de ${title}`}
          style={[styles.stepperButton, decreaseDisabled && styles.dimmed]}>
          <Ionicons name="remove" size={20} color={palette.text} />
        </Pressable>
        <ThemedText
          type="defaultSemiBold"
          accessibilityLabel={`Quantidade: ${quantity}`}
          style={[styles.quantity, !selected && { color: palette.textMuted }]}>
          {quantity}
        </ThemedText>
        <Pressable
          onPress={() => onChangeQuantity(itemId, quantity + 1)}
          disabled={increaseDisabled}
          accessibilityRole="button"
          accessibilityState={{ disabled: increaseDisabled }}
          accessibilityLabel={`Aumentar quantidade de ${title}`}
          style={[styles.stepperButton, increaseDisabled && styles.dimmed]}>
          <Ionicons name="add" size={20} color={palette.text} />
        </Pressable>
      </View>
    </View>
  );
}

export const PurchaseItemRow = memo(PurchaseItemRowComponent);

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Shapes.medium,
    paddingLeft: 16,
    paddingRight: 4,
  },
  containerNarrow: {
    flexDirection: 'column',
    alignItems: 'stretch',
  },
  mainNarrow: {
    flex: 0,
    paddingRight: 12,
  },
  main: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 56,
    paddingVertical: 8,
  },
  textGroup: {
    flex: 1,
  },
  price: {
    fontSize: 13,
    lineHeight: 18,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  stepperButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quantity: {
    minWidth: 24,
    textAlign: 'center',
  },
  dimmed: {
    opacity: 0.38,
  },
});
