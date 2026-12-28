import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Skeleton } from '@/components/ui/skeleton';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { useThemeColor } from '@/hooks/use-theme-color';

function ChecklistCardSkeletonComponent(): JSX.Element {
  const borderColor = useThemeColor({}, 'border');
  const backgroundColor = useThemeColor({}, 'surface');
  const reduceMotion = useReducedMotion();
  const animated = !reduceMotion;

  return (
    <View style={[styles.container, { borderColor, backgroundColor }]}>
      <View style={styles.header}>
        <Skeleton animated={animated} height={20} borderRadius={6} style={styles.title} />
        <Skeleton animated={animated} width={20} height={20} borderRadius={10} />
      </View>

      <View style={styles.progress}>
        <Skeleton animated={animated} height={6} borderRadius={3} style={styles.title} />
        <Skeleton animated={animated} width={56} height={14} borderRadius={6} />
      </View>
    </View>
  );
}

export const ChecklistCardSkeleton = memo(ChecklistCardSkeletonComponent);

const styles = StyleSheet.create({
  container: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 10,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  title: {
    flex: 1,
  },
  progress: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
});
