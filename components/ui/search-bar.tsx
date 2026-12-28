import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Colors, Shapes } from '@/constants/theme';
import { useThemeMode } from '@/contexts/theme-context';
import { useResponsiveLayout } from '@/hooks/use-responsive-layout';

interface SearchBarProps {
  value: string;
  placeholder?: string;
  onChangeText: (value: string) => void;
}

export function SearchBar({ value, placeholder = 'Buscar', onChangeText }: SearchBarProps): JSX.Element {
  const { resolved } = useThemeMode();
  const palette = Colors[resolved];
  const { isNarrow } = useResponsiveLayout();

  return (
    <View style={[styles.container, { backgroundColor: palette.surfaceContainerHigh }]} accessibilityRole="search">
      <Ionicons name="search" size={20} color={palette.textMuted} />
      <TextInput
        style={[styles.input, { color: palette.text }]}
        accessibilityLabel={placeholder}
        placeholder={isNarrow ? 'Buscar' : placeholder}
        placeholderTextColor={palette.textMuted}
        value={value}
        onChangeText={onChangeText}
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="search"
      />
      {value.length > 0 ? (
        <Pressable
          onPress={() => onChangeText('')}
          accessibilityRole="button"
          accessibilityLabel="Limpar busca"
          style={styles.clearButton}>
          <Ionicons name="close" size={20} color={palette.textMuted} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    minHeight: 56,
    borderRadius: Shapes.extraLarge,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  input: {
    flex: 1,
    minHeight: 56,
    fontSize: 16,
    lineHeight: 24,
    paddingVertical: 0,
  },
  clearButton: {
    width: 48,
    height: 48,
    marginRight: -12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
