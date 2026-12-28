import { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  type ListRenderItemInfo,
  RefreshControl,
  StyleSheet,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';

import { ChecklistCard } from '@/components/checklist/checklist-card';
import { useDatabase } from '@/contexts/database-context';
import { markAllItemsDone } from '@/repositories/item-repository';
import { ChecklistCardSkeleton } from '@/components/checklist/checklist-card-skeleton';
import { ActionSheet } from '@/components/ui/action-sheet';
import { EmptyState } from '@/components/ui/empty-state';
import { FloatingActionButton } from '@/components/ui/fab';
import { FilterChips } from '@/components/ui/filter-chips';
import { SearchBar } from '@/components/ui/search-bar';
import { Colors } from '@/constants/theme';
import { useThemeMode } from '@/contexts/theme-context';
import { useChecklists } from '@/hooks/use-checklists';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useResponsiveLayout } from '@/hooks/use-responsive-layout';
import type { ChecklistStatus, ChecklistSummary, ChecklistType } from '@/types/checklist';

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

  const [typeModalVisible, setTypeModalVisible] = useState(false);

  const goToNewChecklist = (type: ChecklistType) => {
    router.push({ pathname: '/(tabs)/nova', params: { type } });
  };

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

        <View style={styles.filters}>
          <FilterChips
            options={HOME_FILTERS}
            value={statusFilter}
            onChange={setStatusFilter}
            accessibilityLabel="Filtrar checklists"
          />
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

      <ActionSheet
        visible={typeModalVisible}
        title="Nova checklist"
        onClose={() => setTypeModalVisible(false)}
        actions={[
          {
            label: 'Dia a dia',
            description: 'Tarefas com prioridade',
            icon: 'checkbox-outline',
            onPress: () => goToNewChecklist('task'),
          },
          {
            label: 'Mercado',
            description: 'Itens com quantidade, preço e total',
            icon: 'cart-outline',
            onPress: () => goToNewChecklist('shopping'),
          },
        ]}
      />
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
  filters: {
    marginTop: 12,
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
});
