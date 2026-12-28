import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import { Keyboard, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors, Shapes } from '@/constants/theme';
import { useThemeMode } from '@/contexts/theme-context';
import { useResponsiveLayout } from '@/hooks/use-responsive-layout';

interface QuickAddBarProps {
  value: string;
  onChangeText: React.Dispatch<React.SetStateAction<string>>;
  /** Salva o item. Retorna `false` quando não foi salvo, para o texto ser mantido. */
  onAdd: (title: string) => Promise<boolean>;
  onOpenDetails: () => void;
  shoppingMode: boolean;
}

export function QuickAddBar({
  value,
  onChangeText,
  onAdd,
  onOpenDetails,
  shoppingMode,
}: QuickAddBarProps): JSX.Element {
  const { resolved } = useThemeMode();
  const palette = Colors[resolved];
  const insets = useSafeAreaInsets();
  const { gutter, contentWidth, isNarrow } = useResponsiveLayout();
  const keyboardVisible = useKeyboardVisible();
  const savingRef = useRef(false);

  const canAdd = value.trim().length > 0;
  const placeholder = shoppingMode ? 'Adicionar item' : 'Adicionar tarefa';

  const handleAdd = async () => {
    const submitted = value;
    if (!submitted.trim() || savingRef.current) {
      return;
    }

    savingRef.current = true;
    try {
      if (await onAdd(submitted.trim())) {
        // Preserva o que foi digitado enquanto o item era salvo.
        onChangeText((current) => (current.startsWith(submitted) ? current.slice(submitted.length) : current));
      }
    } finally {
      savingRef.current = false;
    }
  };

  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: palette.surfaceContainer,
          borderTopColor: palette.border,
          paddingBottom: keyboardVisible ? 8 : Math.max(8, insets.bottom),
        },
      ]}>
      <View style={[styles.content, { maxWidth: contentWidth, paddingHorizontal: gutter }]}>
        <Pressable
          onPress={onOpenDetails}
          accessibilityRole="button"
          accessibilityLabel={shoppingMode ? 'Adicionar item com detalhes' : 'Adicionar tarefa com detalhes'}
          style={({ pressed }) => [styles.iconButton, { opacity: pressed ? 0.7 : 1 }]}>
          <Ionicons name="options-outline" size={24} color={palette.textMuted} />
        </Pressable>
        <TextInput
          style={[
            styles.input,
            { backgroundColor: palette.surface, borderColor: palette.outline, color: palette.text },
          ]}
          accessibilityLabel={placeholder}
          placeholder={isNarrow ? 'Adicionar' : placeholder}
          placeholderTextColor={palette.textMuted}
          value={value}
          onChangeText={onChangeText}
          onSubmitEditing={() => void handleAdd()}
          submitBehavior="submit"
          returnKeyType="done"
          autoCapitalize="sentences"
        />
        <Pressable
          onPress={() => void handleAdd()}
          disabled={!canAdd}
          accessibilityRole="button"
          accessibilityLabel="Adicionar à lista"
          accessibilityState={{ disabled: !canAdd }}
          style={({ pressed }) => [
            styles.iconButton,
            { backgroundColor: palette.primary, opacity: !canAdd ? 0.38 : pressed ? 0.85 : 1 },
          ]}>
          <Ionicons name="add" size={26} color={palette.primaryForeground} />
        </Pressable>
      </View>
    </View>
  );
}

/** Com o teclado aberto, a barra encosta nele e dispensa a área segura inferior. */
function useKeyboardVisible(): boolean {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const isIos = Platform.OS === 'ios';
    const show = Keyboard.addListener(isIos ? 'keyboardWillShow' : 'keyboardDidShow', () => setVisible(true));
    const hide = Keyboard.addListener(isIos ? 'keyboardWillHide' : 'keyboardDidHide', () => setVisible(false));

    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  return visible;
}

const styles = StyleSheet.create({
  bar: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 8,
  },
  content: {
    width: '100%',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconButton: {
    width: 48,
    height: 48,
    borderRadius: Shapes.medium,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 48,
    borderRadius: Shapes.small,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 16,
  },
});
