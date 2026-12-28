import { Ionicons } from '@expo/vector-icons';
import { useRef } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Colors, Layout, Shapes } from '@/constants/theme';
import { useThemeMode } from '@/contexts/theme-context';
import { useReducedMotion } from '@/hooks/use-reduced-motion';

export interface SheetAction {
  label: string;
  description?: string;
  icon: keyof typeof Ionicons.glyphMap;
  destructive?: boolean;
  onPress: () => void;
}

interface ActionSheetProps {
  visible: boolean;
  title: string;
  actions: SheetAction[];
  onClose: () => void;
}

export function ActionSheet({ visible, title, actions, onClose }: ActionSheetProps): JSX.Element {
  const { resolved } = useThemeMode();
  const palette = Colors[resolved];
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const pendingAction = useRef<(() => void) | null>(null);

  const handleSelect = (action: SheetAction) => {
    onClose();
    if (Platform.OS === 'ios') {
      // O iOS não apresenta outra janela enquanto esta ainda está fechando.
      pendingAction.current = action.onPress;
    } else {
      action.onPress();
    }
  };

  const handleDismiss = () => {
    pendingAction.current?.();
    pendingAction.current = null;
  };

  return (
    <Modal
      transparent
      visible={visible}
      animationType={reduceMotion ? 'none' : 'slide'}
      onRequestClose={onClose}
      onDismiss={handleDismiss}>
      <View style={styles.container}>
        <Pressable
          style={[StyleSheet.absoluteFill, { backgroundColor: palette.overlay }]}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Fechar menu"
        />
        <View style={[styles.sheet, { backgroundColor: palette.surfaceContainerHigh }]} accessibilityViewIsModal>
          <ScrollView contentContainerStyle={{ paddingBottom: Math.max(16, insets.bottom + 8) }}>
            <ThemedText type="defaultSemiBold" accessibilityRole="header" numberOfLines={2} style={styles.title}>
              {title}
            </ThemedText>
            {actions.map((action) => {
              const color = action.destructive ? palette.destructive : palette.text;
              return (
                <Pressable
                  key={action.label}
                  onPress={() => handleSelect(action)}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.action,
                    pressed && { backgroundColor: palette.surfaceMuted },
                  ]}>
                  <Ionicons name={action.icon} size={24} color={action.destructive ? color : palette.textMuted} />
                  <View style={styles.actionText}>
                    <ThemedText style={{ color }}>{action.label}</ThemedText>
                    {action.description ? (
                      <ThemedText style={[styles.description, { color: palette.textMuted }]}>
                        {action.description}
                      </ThemedText>
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    width: '100%',
    maxWidth: Layout.maxFormWidth,
    maxHeight: '92%',
    alignSelf: 'center',
    borderTopLeftRadius: Shapes.extraLarge,
    borderTopRightRadius: Shapes.extraLarge,
    overflow: 'hidden',
  },
  title: {
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 8,
  },
  action: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingHorizontal: 24,
    paddingVertical: 8,
  },
  actionText: {
    flex: 1,
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
  },
});
