import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, type TextLayoutLine, View } from 'react-native';
import Swipeable, { type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, {
  cancelAnimation,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { PriorityBadge } from '@/components/checklist/priority-badge';
import { Colors, Shapes } from '@/constants/theme';
import { useThemeMode } from '@/contexts/theme-context';
import type { ChecklistItem, ChecklistMode, Task } from '@/types/checklist';
import { blendWithSurface, getReadableTextColor } from '@/utils/color';
import { formatCurrency } from '@/utils/format';

export interface TaskItemProps {
  item: ChecklistItem | Task;
  onToggle: (itemId: number, currentCompleted: boolean) => void;
  onOpenMenu: (itemId: number) => void;
  onSwipeDelete: (itemId: number) => void;
  accentColor?: string;
  mode?: ChecklistMode;
  swipeEnabled?: boolean;
  onSwipeableWillOpen?: (itemId: number) => void;
  onSwipeableRef?: (itemId: number, ref: SwipeableMethods | null) => void;
  shoppingMode?: boolean;
}

function getTaskTitle(item: ChecklistItem | Task): string {
  return item.title ?? ('name' in item ? item.name : '');
}

function isTaskCompleted(item: ChecklistItem | Task): boolean {
  return item.completed ?? ('done' in item ? Boolean(item.done) : false);
}

const STRIKE_ANIMATION_MS = 280;
const STRIKE_HEIGHT = 1.5;
const TITLE_MAX_LINES = 2;

interface AnimatedTaskTitleProps {
  title: string;
  completed: boolean;
  activeColor: string;
  completedColor: string;
}

function AnimatedTaskTitle({
  title,
  completed,
  activeColor,
  completedColor,
}: AnimatedTaskTitleProps): JSX.Element {
  const strikeProgress = useSharedValue(completed ? 1 : 0);
  const [lines, setLines] = useState<TextLayoutLine[]>([]);
  // Sem medidas de linha (web), usa o tachado nativo do texto.
  const showNativeStrike = completed && lines.length === 0;

  useEffect(() => {
    strikeProgress.value = withTiming(completed ? 1 : 0, { duration: STRIKE_ANIMATION_MS });
    return () => {
      cancelAnimation(strikeProgress);
    };
  }, [completed, strikeProgress]);

  const titleAnimatedStyle = useAnimatedStyle(() => ({
    color: interpolateColor(strikeProgress.value, [0, 1], [activeColor, completedColor]),
  }));

  const lineAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: strikeProgress.value }],
    opacity: strikeProgress.value,
  }));

  return (
    <View>
      <Animated.Text
        style={[styles.title, titleAnimatedStyle, showNativeStrike && styles.titleStruck]}
        numberOfLines={TITLE_MAX_LINES}
        onTextLayout={(event) => setLines(event.nativeEvent.lines.slice(0, TITLE_MAX_LINES))}>
        {title}
      </Animated.Text>
      {lines.map((line, index) => (
        <Animated.View
          key={index}
          pointerEvents="none"
          style={[
            styles.strikeLine,
            {
              backgroundColor: completedColor,
              left: line.x,
              top: line.y + (line.height - STRIKE_HEIGHT) / 2,
              width: line.width,
            },
            lineAnimatedStyle,
          ]}
        />
      ))}
    </View>
  );
}

function TaskItemComponent({
  item,
  onToggle,
  onOpenMenu,
  onSwipeDelete,
  accentColor,
  mode = 'list',
  swipeEnabled = true,
  onSwipeableWillOpen,
  onSwipeableRef,
  shoppingMode = false,
}: TaskItemProps): JSX.Element {
  const { resolved } = useThemeMode();
  const palette = Colors[resolved];
  const swipeableRef = useRef<SwipeableMethods | null>(null);
  const completed = isTaskCompleted(item);
  const title = getTaskTitle(item);
  const description = item.description?.trim();
  const iconName = completed ? 'checkmark-circle' : 'ellipse-outline';
  const accent = accentColor ?? palette.primary;
  const backgroundTint = blendWithSurface(accent, resolved === 'dark' ? 0.28 : 0.12);
  const iconColor = completed ? palette.success : palette.textMuted;
  const primaryTextColor =
    resolved === 'dark' ? getReadableTextColor(accent, palette.text, '#FFFFFF') : palette.text;
  const showActions = mode === 'list';
  const quantity = 'quantity' in item ? (item as ChecklistItem).quantity ?? 1 : 1;
  const price = 'price' in item ? (item as ChecklistItem).price ?? null : null;

  const handleTogglePress = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    onToggle(item.id, completed);
  }, [item.id, onToggle, completed]);

  const handleSwipeDeletePress = useCallback(() => {
    swipeableRef.current?.close();
    onSwipeDelete(item.id);
  }, [item.id, onSwipeDelete]);

  useEffect(() => {
    return () => {
      onSwipeableRef?.(item.id, null);
    };
  }, [item.id, onSwipeableRef]);

  const handleSwipeableWillOpen = useCallback(() => {
    if (swipeableRef.current) {
      onSwipeableRef?.(item.id, swipeableRef.current);
    }
    onSwipeableWillOpen?.(item.id);
  }, [item.id, onSwipeableRef, onSwipeableWillOpen]);

  const renderRightActions = useCallback(() => {
    return (
      <Pressable
        onPress={handleSwipeDeletePress}
        style={[styles.deleteAction, { backgroundColor: palette.destructive }]}
        accessibilityRole="button"
        accessibilityLabel="Excluir tarefa"
      >
        <Text style={[styles.deleteActionLabel, { color: palette.primaryForeground }]}>Excluir</Text>
      </Pressable>
    );
  }, [handleSwipeDeletePress, palette.destructive, palette.primaryForeground]);

  const rowContent = (
    <View
      style={[
        styles.container,
        { backgroundColor: backgroundTint, borderColor: accent },
      ]}
      accessibilityLabel={`Tarefa ${title}`}
    >
      <Pressable
        style={styles.mainRow}
        onPress={handleTogglePress}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: completed }}>
        <Ionicons name={iconName} size={26} color={iconColor} />
        <View style={styles.textGroup}>
          <AnimatedTaskTitle
            title={title}
            completed={completed}
            activeColor={primaryTextColor}
            completedColor={palette.textMuted}
          />
          {description && !shoppingMode ? (
            <Text style={[styles.description, { color: palette.textMuted }]} numberOfLines={2}>
              {description}
            </Text>
          ) : null}
          <View style={styles.metaRow}>
            <PriorityBadge priority={item.priority} size="sm" />
            {shoppingMode ? (
              <Text style={[styles.shoppingQty, { color: palette.textMuted }]}>{quantity}x</Text>
            ) : null}
            {shoppingMode && price != null ? (
              <Text style={[styles.shoppingPrice, { color: palette.textMuted }]}>
                {formatCurrency(price)}
                {quantity > 1 ? ` = ${formatCurrency(quantity * price)}` : ''}
              </Text>
            ) : null}
          </View>
        </View>
      </Pressable>
      {showActions ? (
        <Pressable
          onPress={() => onOpenMenu(item.id)}
          style={styles.menuButton}
          accessibilityRole="button"
          accessibilityLabel={`Mais opções de ${title}`}>
          <Ionicons name="ellipsis-vertical" size={20} color={palette.textMuted} />
        </Pressable>
      ) : null}
    </View>
  );

  if (!swipeEnabled || mode !== 'list') {
    return rowContent;
  }

  return (
    <Swipeable
      ref={swipeableRef}
      enabled={swipeEnabled}
      overshootRight={false}
      friction={2}
      rightThreshold={40}
      onSwipeableWillOpen={handleSwipeableWillOpen}
      renderRightActions={renderRightActions}
      containerStyle={styles.swipeContainer}
    >
      {rowContent}
    </Swipeable>
  );
}

export const TaskItem = memo(TaskItemComponent);

const styles = StyleSheet.create({
  swipeContainer: {},
  container: {
    borderRadius: Shapes.medium,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    overflow: 'hidden',
  },
  mainRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingLeft: 16,
    paddingVertical: 12,
  },
  textGroup: {
    flex: 1,
    gap: 6,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
  },
  titleStruck: {
    textDecorationLine: 'line-through',
  },
  strikeLine: {
    position: 'absolute',
    height: STRIKE_HEIGHT,
    transformOrigin: 'left',
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: 8,
    rowGap: 4,
  },
  shoppingQty: {
    fontSize: 13,
    fontWeight: '600',
  },
  shoppingPrice: {
    fontSize: 13,
  },
  menuButton: {
    width: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteAction: {
    justifyContent: 'center',
    alignItems: 'center',
    width: 96,
    borderRadius: Shapes.medium,
    marginLeft: 8,
  },
  deleteActionLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
});
