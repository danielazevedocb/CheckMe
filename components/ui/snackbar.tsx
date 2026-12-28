import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Layout, Shapes } from '@/constants/theme';
import { useThemeMode } from '@/contexts/theme-context';
import { useResponsiveLayout } from '@/hooks/use-responsive-layout';

const DURATION_MS = 6000;

interface SnackbarProps {
  message: string;
  actionLabel: string;
  onAction: () => void;
  onDismiss: () => void;
}

/**
 * Aviso temporário com uma ação. Ocupa espaço no layout, sem cobrir o conteúdo.
 * Use uma `key` por aviso para reiniciar o tempo quando um novo substitui o anterior.
 */
export function Snackbar({ message, actionLabel, onAction, onDismiss }: SnackbarProps): JSX.Element {
  const { resolved } = useThemeMode();
  const palette = Colors[resolved];
  const { gutter } = useResponsiveLayout();
  const onDismissRef = useRef(onDismiss);

  useEffect(() => {
    onDismissRef.current = onDismiss;
  }, [onDismiss]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let mounted = true;

    AccessibilityInfo.announceForAccessibility(`${message}. ${actionLabel} disponível.`);
    // O Android permite pedir mais tempo para agir nas opções de acessibilidade.
    void AccessibilityInfo.getRecommendedTimeoutMillis(DURATION_MS)
      .catch(() => DURATION_MS)
      .then((duration) => {
        if (mounted) {
          timer = setTimeout(() => onDismissRef.current(), duration);
        }
      });

    return () => {
      mounted = false;
      clearTimeout(timer);
    };
  }, [actionLabel, message]);

  return (
    <View style={[styles.wrapper, { paddingHorizontal: gutter }]}>
      <View style={[styles.container, { backgroundColor: palette.text }]}>
        <Text style={[styles.message, { color: palette.background }]} numberOfLines={2}>
          {message}
        </Text>
        <Pressable
          onPress={onAction}
          accessibilityRole="button"
          style={({ pressed }) => [styles.action, { opacity: pressed ? 0.7 : 1 }]}>
          <Text style={[styles.actionLabel, { color: palette.background }]}>{actionLabel}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    maxWidth: Layout.maxFormWidth,
    alignSelf: 'center',
    paddingVertical: 8,
  },
  container: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: Shapes.small,
    paddingLeft: 16,
    paddingRight: 4,
  },
  message: {
    flexShrink: 1,
    paddingRight: 12,
    paddingVertical: 8,
    fontSize: 14,
    lineHeight: 20,
  },
  action: {
    minHeight: 48,
    justifyContent: 'center',
    marginLeft: 'auto',
    paddingHorizontal: 12,
  },
  actionLabel: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
});
