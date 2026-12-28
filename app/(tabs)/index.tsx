import { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  type ListRenderItemInfo,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ThemedText } from '@/components/themed-text';

import { ChecklistCard } from '@/components/checklist/checklist-card';
import { useDatabase } from '@/contexts/database-context';
import { markAllItemsDone } from '@/repositories/item-repository';
import { ChecklistCardSkeleton } from '@/components/checklist/checklist-card-skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { FloatingActionButton } from '@/components/ui/fab';
import { SearchBar } from '@/components/ui/search-bar';
import { Colors, Shapes } from '@/constants/theme';
import { useThemeMode } from '@/contexts/theme-context';
import { useChecklists } from '@/hooks/use-checklists';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useResponsiveLayout } from '@/hooks/use-responsive-layout';
import type { ChecklistStatus, ChecklistSummary } from '@/types/checklist';

const HOME_FILTERS: { value: ChecklistStatus; label: string }[] = [
  { value: 'all', label: 'Todas' },
  { value: 'open', label: 'Em aberto' },
  { value: 'completed', label: 'Concluídas' },
];

function ListSeparator(): JSX.Element {
  return <View style={listSeparatorStyles.separator} />;
}

const listSeparatorStyles = StyleSheet.create({
  separator: {
    height: 8,
  },
});

function getEmptyCopy(status: ChecklistStatus): { title: string; description: string; showCreate: boolean } {
  switch (status) {
    case 'completed':
      return {
        title: 'Nenhuma lista concluída',
        description: 'Finalize todos os itens de uma checklist para vê-la aqui.',
        showCreate: false,
      };
    case 'open':
      return {
        title: 'Nenhuma checklist em aberto',
        description: 'Crie uma nova checklist ou conclua tarefas em listas existentes.',
        showCreate: true,
      };
    default:
      return {
        title: 'Nenhuma checklist',
        description: 'Comece criando uma nova checklist para acompanhar suas tarefas.',
        showCreate: true,
      };
  }
}

export default function HomeScreen(): JSX.Element {
  const router = useRouter();
  const db = useDatabase();
  const { resolved } = useThemeMode();
  const palette = Colors[resolved];
  const { width, gutter, contentWidth, isNarrow } = useResponsiveLayout();
  const [statusFilter, setStatusFilter] = useState<ChecklistStatus>('open');
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebouncedValue(searchInput, 300);
  const { data, loading, refresh, error } = useChecklists(statusFilter, debouncedSearch);

  const emptyCopy = useMemo(() => {
    if (error) {
      return { title: 'Falha ao carregar', description: 'Toque para tentar novamente.', showCreate: false, isError: true };
    }
    return { ...getEmptyCopy(statusFilter), isError: false };
  }, [statusFilter, error]);

  const openChecklist = useCallback(
    (checklistId: number) => {
      router.push(`/checklist/${checklistId}`);
    },
    [router],
  );

  const insets = useSafeAreaInsets();
  const [typeModalVisible, setTypeModalVisible] = useState(false);

  const goToNewChecklist = useCallback((type?: 'task' | 'shopping') => {
    setTypeModalVisible(false);
    if (type) {
      router.push(`/(tabs)/nova?type=${type}`);
    } else {
      router.push('/(tabs)/nova');
    }
  }, [router]);

  const handleToggleComplete = useCallback(
    async (checklistId: number, currentlyCompleted: boolean) => {
      try {
        await markAllItemsDone(db, checklistId, !currentlyCompleted);
        await refresh();
      } catch (err) {
        console.error(err);
      }
    },
    [db, refresh],
  );

  const renderItem = useCallback(
    ({ item }: ListRenderItemInfo<ChecklistSummary>) => (
      <ChecklistCard summary={item} onPress={openChecklist} onToggleComplete={handleToggleComplete} />
    ),
    [openChecklist, handleToggleComplete],
  );

  const keyExtractor = useCallback((item: ChecklistSummary) => item.id.toString(), []);

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]} accessibilityLabel="Checklists">
      <View style={[styles.headerContent, { maxWidth: contentWidth, paddingHorizontal: gutter }]}>
        <View style={styles.searchRow}>
          <View style={styles.searchField}>
            <SearchBar value={searchInput} onChangeText={setSearchInput} placeholder="Buscar listas" />
          </View>
          {isNarrow ? (
            <FloatingActionButton
              onPress={() => setTypeModalVisible(true)}
              accessibilityLabel="Criar nova checklist"
              style={styles.inlineCreateButton}
            />
          ) : null}
        </View>

        <View style={styles.filterRow} accessibilityRole="tablist">
        {HOME_FILTERS.map((filter) => {
          const selected = statusFilter === filter.value;
          return (
            <Pressable
              key={filter.value}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              accessibilityLabel={filter.label}
              onPress={() => setStatusFilter(filter.value)}
              style={[
                styles.filterChip,
                {
                  backgroundColor: selected ? palette.primary : palette.surface,
                  borderColor: selected ? palette.primary : palette.border,
                },
              ]}>
              <Text
                style={[
                  styles.filterLabel,
                  { color: selected ? palette.primaryForeground : palette.text },
                ]}>
                {filter.label}
              </Text>
            </Pressable>
          );
        })}
        </View>
      </View>

      {loading && data.length === 0 ? (
        <View style={[styles.skeletonList, { maxWidth: contentWidth, paddingHorizontal: gutter }]}>
          <ChecklistCardSkeleton />
          <ChecklistCardSkeleton />
          <ChecklistCardSkeleton />
        </View>
      ) : data.length === 0 ? (
        <View style={[styles.emptyContent, { maxWidth: contentWidth, paddingHorizontal: gutter }]}>
          <EmptyState
            title={emptyCopy.title}
            description={emptyCopy.description}
            actionLabel={emptyCopy.isError ? 'Tentar de novo' : emptyCopy.showCreate ? 'Nova checklist' : undefined}
            onPressAction={emptyCopy.isError ? refresh : emptyCopy.showCreate ? () => setTypeModalVisible(true) : undefined}
          />
        </View>
      ) : (
        <FlatList
          data={data}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={[
            styles.listContent,
            { maxWidth: contentWidth, paddingHorizontal: gutter },
          ]}
          ItemSeparatorComponent={ListSeparator}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={refresh} tintColor={palette.text} />}
          ListFooterComponent={<View style={{ height: 80 }} />}
        />
      )}

      {/* Em telas estreitas ou com fonte ampliada, o botão fica ao lado da busca para não cobrir os cartões. */}
      {!isNarrow ? (
        <FloatingActionButton
          onPress={() => setTypeModalVisible(true)}
          accessibilityLabel="Criar nova checklist"
          style={{ right: Math.max(gutter, (width - contentWidth) / 2 + gutter) }}
        />
      ) : null}

      <Modal
        transparent
        visible={typeModalVisible}
        animationType="slide"
        onRequestClose={() => setTypeModalVisible(false)}>
        <Pressable style={[styles.modalBackdrop, { backgroundColor: palette.overlay }]} onPress={() => setTypeModalVisible(false)}>
          <Pressable style={[styles.typeSheet, { backgroundColor: palette.surfaceContainer }]}>
            <ScrollView
              contentContainerStyle={[styles.typeSheetContent, { paddingBottom: Math.max(24, insets.bottom + 16) }]}>
              <ThemedText type="subtitle" style={styles.sheetTitle}>Nova checklist</ThemedText>
              <Pressable
                onPress={() => goToNewChecklist('task')}
                style={[styles.typeOption, { borderColor: palette.border }]}>
                <Text style={styles.typeOptionIcon}>✅</Text>
                <View style={styles.typeOptionText}>
                  <ThemedText type="defaultSemiBold">Dia a dia</ThemedText>
                  <ThemedText style={{ color: palette.textMuted, fontSize: 13 }}>Tarefas com prioridade</ThemedText>
                </View>
              </Pressable>
              <Pressable
                onPress={() => goToNewChecklist('shopping')}
                style={[styles.typeOption, { borderColor: palette.border }]}>
                <Text style={styles.typeOptionIcon}>🛒</Text>
                <View style={styles.typeOptionText}>
                  <ThemedText type="defaultSemiBold">Lista de mercado</ThemedText>
                  <ThemedText style={{ color: palette.textMuted, fontSize: 13 }}>Itens com quantidade, preço e total</ThemedText>
                </View>
              </Pressable>
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerContent: {
    width: '100%',
    alignSelf: 'center',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchField: {
    flex: 1,
  },
  inlineCreateButton: {
    position: 'relative',
    right: 0,
    bottom: 0,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  filterChip: {
    minHeight: 48,
    borderRadius: Shapes.small,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    justifyContent: 'center',
  },
  filterLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  listContent: {
    width: '100%',
    alignSelf: 'center',
    paddingTop: 12,
    paddingBottom: 24,
  },
  skeletonList: {
    width: '100%',
    alignSelf: 'center',
    flex: 1,
    paddingTop: 12,
    gap: 8,
  },
  emptyContent: {
    flex: 1,
    width: '100%',
    alignSelf: 'center',
    justifyContent: 'center',
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  typeSheet: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    borderTopLeftRadius: Shapes.extraLarge,
    borderTopRightRadius: Shapes.extraLarge,
    maxHeight: '92%',
  },
  typeSheetContent: {
    padding: 24,
    gap: 12,
  },
  sheetTitle: {
    marginBottom: 4,
  },
  typeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    padding: 16,
    minHeight: 72,
    borderRadius: Shapes.medium,
    borderWidth: StyleSheet.hairlineWidth,
  },
  typeOptionIcon: {
    fontSize: 28,
  },
  typeOptionText: {
    flex: 1,
    gap: 2,
  },
});
