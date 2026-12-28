import { Ionicons } from '@expo/vector-icons';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Colors, Shapes } from '@/constants/theme';
import { useThemeMode } from '@/contexts/theme-context';
import type { PurchaseSuggestion } from '@/types/purchase';

interface SuggestionChipsProps {
  suggestions: PurchaseSuggestion[];
  onAdd: (suggestion: PurchaseSuggestion) => void;
}

export function SuggestionChips({ suggestions, onAdd }: SuggestionChipsProps): JSX.Element {
  const { resolved } = useThemeMode();
  const palette = Colors[resolved];

  return (
    <View style={styles.container}>
      <ThemedText style={[styles.title, { color: palette.textMuted }]}>Você costuma comprar</ThemedText>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.row}>
        {suggestions.map((suggestion) => (
          <Pressable
            key={suggestion.id}
            onPress={() => onAdd(suggestion)}
            accessibilityRole="button"
            accessibilityLabel={`Adicionar ${suggestion.title}`}
            accessibilityHint={`Comprado ${suggestion.purchaseCount} vezes`}
            style={({ pressed }) => [styles.chip, { borderColor: palette.outline, opacity: pressed ? 0.7 : 1 }]}>
            <Ionicons name="add" size={18} color={palette.primary} />
            <Text style={[styles.label, { color: palette.text }]} numberOfLines={1}>
              {suggestion.title}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 4,
  },
  title: {
    fontSize: 13,
    lineHeight: 18,
  },
  row: {
    gap: 8,
  },
  chip: {
    minHeight: 48,
    maxWidth: 240,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingLeft: 8,
    paddingRight: 12,
    borderWidth: 1,
    borderRadius: Shapes.small,
  },
  label: {
    flexShrink: 1,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
});
