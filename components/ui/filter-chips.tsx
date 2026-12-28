import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Shapes } from '@/constants/theme';
import { useThemeMode } from '@/contexts/theme-context';

interface FilterChipsProps<T extends string> {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  accessibilityLabel: string;
  role?: 'tab' | 'radio';
  disabled?: boolean;
}

export function FilterChips<T extends string>({
  options,
  value,
  onChange,
  accessibilityLabel,
  role = 'tab',
  disabled = false,
}: FilterChipsProps<T>): JSX.Element {
  const { resolved } = useThemeMode();
  const palette = Colors[resolved];

  return (
    <View
      style={styles.row}
      accessibilityRole={role === 'tab' ? 'tablist' : 'radiogroup'}
      accessibilityLabel={accessibilityLabel}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            disabled={disabled}
            hitSlop={{ top: 4, bottom: 4 }}
            accessibilityRole={role}
            accessibilityState={{ selected, disabled }}
            style={({ pressed }) => [
              styles.chip,
              {
                backgroundColor: selected ? palette.primaryContainer : 'transparent',
                borderColor: selected ? palette.primaryContainer : palette.outline,
                opacity: disabled ? 0.38 : pressed ? 0.8 : 1,
              },
            ]}>
            <Text style={[styles.label, { color: selected ? palette.onPrimaryContainer : palette.textMuted }]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    minHeight: 40,
    borderRadius: Shapes.small,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 8,
    justifyContent: 'center',
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
  },
});
