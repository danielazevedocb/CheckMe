import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  type ListRenderItemInfo,
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  View,
} from 'react-native';
import type { SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ProgressBar } from '@/components/checklist/progress-bar';
import { QuickAddBar } from '@/components/checklist/quick-add-bar';
import { TaskForm, type TaskFormValues } from '@/components/checklist/task-form';
import { TaskItem } from '@/components/checklist/task-item';
import { SuggestionChips } from '@/components/purchases/suggestion-chips';
import { ThemedText } from '@/components/themed-text';
import { ActionSheet } from '@/components/ui/action-sheet';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { FilterChips } from '@/components/ui/filter-chips';
import { SearchBar } from '@/components/ui/search-bar';
import { Snackbar } from '@/components/ui/snackbar';
import { Colors, Layout, Shapes } from '@/constants/theme';
import { useDatabase } from '@/contexts/database-context';
import { useThemeMode } from '@/contexts/theme-context';
import { useChecklist } from '@/hooks/use-checklist';
import { useChecklistPurchase } from '@/hooks/use-purchases';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { useResponsiveLayout } from '@/hooks/use-responsive-layout';
import { deleteChecklist, getChecklistWithItems } from '@/repositories/checklist-repository';
import { createItem, deleteItem, restoreItem, setItemDone, updateItem } from '@/repositories/item-repository';
import { finalizePurchase } from '@/repositories/purchase-repository';
import { DEFAULT_TASK_PRIORITY, type ChecklistItem, type TaskPriority } from '@/types/checklist';
import type { PurchaseSuggestion } from '@/types/purchase';
import { formatCurrency, formatDayMonth } from '@/utils/format';
import { buildChecklistShareText } from '@/utils/share-checklist';
import { normalizeSearchText } from '@/utils/text';

type PriorityFilter = 'ALL' | TaskPriority;

const PRIORITY_FILTERS: { value: PriorityFilter; label: string }[] = [
  { value: 'ALL', label: 'Todas' },
  { value: 'HIGH', label: 'Alta' },
  { value: 'MEDIUM', label: 'Média' },
  { value: 'LOW', label: 'Baixa' },
];

const SCROLL_TO_ADDED_DELAY_MS = 120;
const MAX_SUGGESTIONS = 8;

type TaskModalState =
  | { mode: 'create'; title: string }
  | { mode: 'edit'; item: ChecklistItem };

export default function ChecklistDetailsScreen(): JSX.Element {
  const { id: idParam } = useLocalSearchParams<{ id: string | string[] }>();
  const checklistId = useMemo(() => {
    const raw = Array.isArray(idParam) ? idParam[0] : idParam;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : NaN;
  }, [idParam]);
  const router = useRouter();
  const navigation = useNavigation();
  const headerHeight = useHeaderHeight();
  const db = useDatabase();
  const { resolved } = useThemeMode();
  const palette = Colors[resolved];
  const insets = useSafeAreaInsets();
  const { gutter, contentWidth } = useResponsiveLayout();
  const reduceMotion = useReducedMotion();

  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>('ALL');
  const priorityOption = priorityFilter === 'ALL' ? undefined : priorityFilter;

  const { data: checklist, loading, error, refresh } = useChecklist(checklistId, {
    priority: priorityOption,
  });

  const itemsOrder = useMemo(() => checklist?.items ?? [], [checklist?.items]);
  const [taskModal, setTaskModal] = useState<TaskModalState | null>(null);
  const [savingTask, setSavingTask] = useState(false);
  const [quickAddText, setQuickAddText] = useState('');
  const [listMenuVisible, setListMenuVisible] = useState(false);
  const [deletedItem, setDeletedItem] = useState<ChecklistItem | null>(null);
  const [menuItem, setMenuItem] = useState<ChecklistItem | null>(null);

  const itemsOrderRef = useRef(itemsOrder);
  const listRef = useRef<FlatList<ChecklistItem>>(null);
  const addedItemIdRef = useRef<number | null>(null);
  const swipeableRefs = useRef<Record<number, SwipeableMethods | null>>({});

  const accentColor = checklist?.color ?? palette.primary;

  useEffect(() => {
    itemsOrderRef.current = itemsOrder;
  }, [itemsOrder]);

  const headerTitle = checklist
    ? [checklist.icon, checklist.title].filter(Boolean).join(' ')
    : 'Checklist';

  useEffect(() => {
    navigation.setOptions({
      title: headerTitle,
      headerRight: () => (
        <Pressable
          onPress={() => setListMenuVisible(true)}
          accessibilityRole="button"
          accessibilityLabel="Opções da checklist"
          style={styles.headerAction}>
          <Ionicons name="ellipsis-vertical" size={22} color={palette.text} />
        </Pressable>
      ),
    });
  }, [headerTitle, navigation, palette.text]);

  const isShoppingMode = checklist?.type === 'shopping';

  const { data: purchaseData, refresh: refreshPurchase } = useChecklistPurchase(checklistId);
  const purchase = purchaseData?.purchase ?? null;
  const [finalizing, setFinalizing] = useState(false);

  const suggestions = useMemo(() => {
    const currentTitles = new Set(itemsOrder.map((item) => normalizeSearchText(item.title)));
    return (purchaseData?.suggestions ?? [])
      .filter((suggestion) => !currentTitles.has(normalizeSearchText(suggestion.title)))
      .slice(0, MAX_SUGGESTIONS);
  }, [itemsOrder, purchaseData?.suggestions]);

  const [searchInput, setSearchInput] = useState('');
  const searchTerm = normalizeSearchText(searchInput);
  const isSearching = searchTerm.length > 0;

  const visibleItems = useMemo(() => {
    if (!searchTerm) {
      return itemsOrder;
    }

    return itemsOrder.filter((item) => {
      // No modo mercado a descrição não é exibida, então não entra na busca.
      const searchable = isShoppingMode ? item.title : `${item.title}\n${item.description ?? ''}`;
      return normalizeSearchText(searchable).includes(searchTerm);
    });
  }, [isShoppingMode, itemsOrder, searchTerm]);

  // A lista mede o item novo só depois de desenhá-lo; por isso a rolagem espera um instante.
  useEffect(() => {
    if (!visibleItems.some((item) => item.id === addedItemIdRef.current)) {
      return;
    }
    const timer = setTimeout(() => {
      const index = visibleItems.findIndex((item) => item.id === addedItemIdRef.current);
      addedItemIdRef.current = null;
      if (index >= 0) {
        listRef.current?.scrollToIndex({ index, viewPosition: 0.5, animated: !reduceMotion });
      }
    }, SCROLL_TO_ADDED_DELAY_MS);
    return () => clearTimeout(timer);
  }, [reduceMotion, visibleItems]);

  const taskFormInitial = useMemo((): Partial<TaskFormValues> | undefined => {
    if (!taskModal) {
      return undefined;
    }
    if (taskModal.mode === 'create') {
      return { title: taskModal.title };
    }

    return {
      title: taskModal.item.title,
      description: taskModal.item.description ?? '',
      priority: taskModal.item.priority,
      quantity: taskModal.item.quantity ?? 1,
      price: taskModal.item.price ?? null,
    };
  }, [taskModal]);

  const handleToggleItem = useCallback(
    async (itemId: number, currentCompleted: boolean) => {
      const items = itemsOrderRef.current;
      const totalItems = items.length;
      const completedItems = items.filter((entry) => entry.completed).length;
      const markingDone = !currentCompleted;
      const willCompleteAll =
        markingDone && totalItems > 0 && completedItems + 1 === totalItems;

      try {
        await setItemDone(db, itemId, !currentCompleted);
        await refresh();
        if (willCompleteAll) {
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        }
      } catch (err) {
        Alert.alert('Erro', 'Não foi possível atualizar a tarefa.');
        console.error(err);
      }
    },
    [db, refresh],
  );

  const handleDeleteItem = useCallback(
    async (itemId: number) => {
      const item = itemsOrderRef.current.find((entry) => entry.id === itemId);
      if (!item) {
        return;
      }

      try {
        await deleteItem(db, itemId);
        delete swipeableRefs.current[itemId];
        setDeletedItem(item);
        await refresh();
      } catch (err) {
        Alert.alert('Erro', 'Não foi possível remover. Tente novamente.');
        console.error(err);
      }
    },
    [db, refresh],
  );

  const handleUndoDelete = async (item: ChecklistItem) => {
    setDeletedItem(null);
    try {
      await restoreItem(db, item);
      await refresh();
    } catch (err) {
      setDeletedItem(item);
      Alert.alert('Erro', 'Não foi possível desfazer. Tente novamente.');
      console.error(err);
    }
  };

  const closeOtherSwipeables = useCallback((activeItemId: number) => {
    Object.entries(swipeableRefs.current).forEach(([itemId, ref]) => {
      if (Number(itemId) !== activeItemId) {
        ref?.close();
      }
    });
  }, []);

  const handleSwipeableRef = useCallback((itemId: number, ref: SwipeableMethods | null) => {
    if (ref) {
      swipeableRefs.current[itemId] = ref;
      return;
    }
    delete swipeableRefs.current[itemId];
  }, []);

  const handleShare = async () => {
    try {
      // Lê de novo sem filtro: a lista inteira é enviada, não só o que está na tela.
      const fullChecklist = await getChecklistWithItems(db, checklistId);
      if (fullChecklist) {
        await Share.share({ message: buildChecklistShareText(fullChecklist) });
      }
    } catch (err) {
      Alert.alert('Erro', 'Não foi possível compartilhar a lista.');
      console.error(err);
    }
  };

  const handleDeleteChecklist = () => {
    if (!checklist) {
      return;
    }

    Alert.alert(`Remover "${checklist.title}"?`, 'A lista e todos os seus itens serão apagados. Esta ação não pode ser desfeita.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Remover',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteChecklist(db, checklist.id);
            router.back();
          } catch (err) {
            Alert.alert('Erro', 'Não foi possível remover a checklist.');
            console.error(err);
          }
        },
      },
    ]);
  };

  const openItemMenu = useCallback((itemId: number) => {
    setMenuItem(itemsOrderRef.current.find((entry) => entry.id === itemId) ?? null);
  }, []);

  const addItem = useCallback(
    async (values: Omit<Parameters<typeof createItem>[1], 'checklistId'>) => {
      addedItemIdRef.current = await createItem(db, { ...values, checklistId });
      AccessibilityInfo.announceForAccessibility(`${values.title} adicionado`);
      setSearchInput('');

      // Um filtro que esconderia o item novo é desfeito; a troca já recarrega a lista.
      if (priorityOption && priorityOption !== (values.priority ?? DEFAULT_TASK_PRIORITY)) {
        setPriorityFilter('ALL');
        return;
      }
      await refresh();
    },
    [checklistId, db, priorityOption, refresh],
  );

  const handleQuickAdd = useCallback(
    async (title: string) => {
      try {
        await addItem({ title });
        return true;
      } catch (err) {
        Alert.alert('Erro', 'Não foi possível adicionar. O texto foi mantido para você tentar de novo.');
        console.error(err);
        return false;
      }
    },
    [addItem],
  );

  const handleAddSuggestion = async ({ title, description, priority, quantity, price }: PurchaseSuggestion) => {
    try {
      await addItem({ title, description, priority, quantity, price });
    } catch (err) {
      Alert.alert('Erro', 'Não foi possível adicionar. Tente novamente.');
      console.error(err);
    }
  };

  const savePurchase = async () => {
    setFinalizing(true);
    try {
      await finalizePurchase(db, checklistId);
      await refreshPurchase();
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } catch (err) {
      Alert.alert('Erro', 'Não foi possível finalizar a compra. Tente novamente.');
      console.error(err);
    } finally {
      setFinalizing(false);
    }
  };

  const handleFinalize = () => {
    const pendingCount = itemsOrder.filter((item) => !item.completed).length;
    if (pendingCount === 0) {
      void savePurchase();
      return;
    }

    Alert.alert(
      'Finalizar compra?',
      pendingCount === 1
        ? '1 item não foi marcado e fica fora do histórico.'
        : `${pendingCount} itens não foram marcados e ficam fora do histórico.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Finalizar', onPress: () => void savePurchase() },
      ],
    );
  };

  const handleTaskSubmit = useCallback(
    async (values: TaskFormValues) => {
      setSavingTask(true);
      try {
        if (taskModal?.mode === 'edit') {
          await updateItem(db, taskModal.item.id, {
            title: values.title,
            description: values.description || null,
            priority: values.priority,
            quantity: values.quantity,
            price: values.price,
          });
          await refresh();
        } else {
          await addItem({
            title: values.title,
            description: values.description || null,
            priority: values.priority,
            quantity: values.quantity,
            price: values.price,
          });
          setQuickAddText('');
        }

        setTaskModal(null);
      } catch (err) {
        Alert.alert(
          'Erro',
          taskModal?.mode === 'edit'
            ? 'Não foi possível atualizar a tarefa.'
            : 'Não foi possível adicionar a tarefa.',
        );
        console.error(err);
      } finally {
        setSavingTask(false);
      }
    },
    [addItem, db, refresh, taskModal],
  );

  const renderItem = useCallback(
    ({ item }: ListRenderItemInfo<ChecklistItem>) => (
      <TaskItem
        item={item}
        accentColor={accentColor}
        onToggle={handleToggleItem}
        onOpenMenu={openItemMenu}
        onSwipeDelete={handleDeleteItem}
        swipeEnabled
        onSwipeableWillOpen={closeOtherSwipeables}
        onSwipeableRef={handleSwipeableRef}
        shoppingMode={isShoppingMode}
      />
    ),
    [
      accentColor,
      closeOtherSwipeables,
      handleDeleteItem,
      handleSwipeableRef,
      handleToggleItem,
      isShoppingMode,
      openItemMenu,
    ],
  );

  const keyExtractor = useCallback((item: ChecklistItem) => item.id.toString(), []);

  if (!Number.isFinite(checklistId)) {
    return (
      <EmptyState
        title="Checklist inválida"
        description="Não foi possível abrir esta checklist."
        actionLabel="Voltar"
        onPressAction={() => router.back()}
      />
    );
  }

  if (loading && !checklist) {
    return (
      <View
        style={[styles.centered, { backgroundColor: palette.background }]}
        accessibilityLabel="Carregando checklist">
        <ActivityIndicator />
      </View>
    );
  }

  if (error || !checklist) {
    return (
      <EmptyState
        title="Checklist não encontrada"
        description="Ela pode ter sido removida."
        actionLabel="Voltar"
        onPressAction={() => router.back()}
      />
    );
  }

  const renderHeader = () => (
    <View style={styles.header}>
      {!isSearching ? (
        <View
          style={[styles.progressCard, { backgroundColor: palette.surface, borderColor: palette.border }]}
          accessibilityRole="summary">
          <ProgressBar completed={checklist.completedItems} total={checklist.totalItems} showPercent />
          {isShoppingMode ? (() => {
            const grandTotal = itemsOrder.reduce((sum, item) => {
              const qty = item.quantity ?? 1;
              const p = item.price ?? null;
              return p != null ? sum + qty * p : sum;
            }, 0);
            const completedTotal = itemsOrder.reduce((sum, item) => {
              if (!item.completed) return sum;
              const qty = item.quantity ?? 1;
              const p = item.price ?? null;
              return p != null ? sum + qty * p : sum;
            }, 0);
            return (
              <View style={styles.totals}>
                {grandTotal > 0 ? (
                  <View style={styles.totalRow}>
                    <ThemedText style={[styles.totalLabel, { color: palette.textMuted }]}>Estimado</ThemedText>
                    <ThemedText type="defaultSemiBold" style={{ color: palette.text }}>
                      {formatCurrency(grandTotal)}
                    </ThemedText>
                  </View>
                ) : null}
                {completedTotal > 0 ? (
                  <View style={styles.totalRow}>
                    <ThemedText style={[styles.totalLabel, { color: palette.textMuted }]}>Concluído</ThemedText>
                    <ThemedText type="defaultSemiBold" style={{ color: palette.success }}>
                      {formatCurrency(completedTotal)}
                    </ThemedText>
                  </View>
                ) : null}
              </View>
            );
          })() : null}
        </View>
      ) : null}

      {!isShoppingMode ? (
        <FilterChips
          options={PRIORITY_FILTERS}
          value={priorityFilter}
          onChange={setPriorityFilter}
          accessibilityLabel="Filtrar por prioridade"
        />
      ) : null}

      {isShoppingMode && !purchase && !isSearching && suggestions.length > 0 ? (
        <SuggestionChips suggestions={suggestions} onAdd={(suggestion) => void handleAddSuggestion(suggestion)} />
      ) : null}
    </View>
  );

  const renderFooter = () => {
    if (!isShoppingMode || isSearching || !purchaseData) {
      return null;
    }
    if (purchase) {
      return (
        <View style={styles.footer}>
          <ThemedText style={[styles.finalizedText, { color: palette.textMuted }]}>
            Compra finalizada em {formatDayMonth(purchase.purchasedAt)}. Mudanças na lista não alteram o histórico.
          </ThemedText>
          <Button label="Ver compra" variant="secondary" onPress={() => router.push(`/purchases/${purchase.id}`)} />
        </View>
      );
    }
    if (checklist.completedItems === 0) {
      return null;
    }
    return (
      <View style={styles.footer}>
        <Button
          label="Finalizar compra"
          variant={checklist.completedItems === checklist.totalItems ? 'primary' : 'secondary'}
          onPress={handleFinalize}
          loading={finalizing}
        />
      </View>
    );
  };

  const renderEmpty = () => {
    if (isSearching) {
      return (
        <EmptyState
          title={isShoppingMode ? 'Nenhum item encontrado' : 'Nenhuma tarefa encontrada'}
          description={
            priorityFilter === 'ALL'
              ? `Nada corresponde a "${searchInput.trim()}". Tente outro termo.`
              : `Nada corresponde a "${searchInput.trim()}" nesta prioridade. Tente outro termo ou filtro.`
          }
        />
      );
    }
    if (isShoppingMode) {
      return (
        <EmptyState
          title="Nenhum item ainda"
          description="Adicione o primeiro item à sua lista de mercado."
        />
      );
    }
    return priorityFilter === 'ALL' ? (
      <EmptyState
        title="Nenhuma tarefa ainda"
        description="Adicione a primeira tarefa para começar."
      />
    ) : (
      <EmptyState
        title="Nenhuma tarefa neste filtro"
        description='Altere o filtro para "Todas" ou crie uma tarefa com esta prioridade.'
      />
    );
  };

  return (
    <View style={[styles.screen, { backgroundColor: palette.background }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior="padding"
        keyboardVerticalOffset={headerHeight}>
        {checklist.totalItems > 0 || searchInput.length > 0 ? (
          <View style={[styles.searchContainer, { maxWidth: contentWidth, paddingHorizontal: gutter }]}>
            <SearchBar
              value={searchInput}
              onChangeText={setSearchInput}
              placeholder={isShoppingMode ? 'Buscar itens' : 'Buscar tarefas'}
            />
          </View>
        ) : null}
        <FlatList
          ref={listRef}
          style={styles.flex}
          contentContainerStyle={[
            styles.listContent,
            {
              maxWidth: contentWidth,
              paddingHorizontal: gutter,
            },
          ]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          ListHeaderComponent={renderHeader}
          ListFooterComponent={renderFooter}
          ListEmptyComponent={renderEmpty}
          accessibilityLabel={`Checklist ${checklist.title}`}
          showsVerticalScrollIndicator={false}
          data={visibleItems}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          onScrollToIndexFailed={({ index, averageItemLength }) => {
            // Item longe da área desenhada: aproxima e termina a rolagem quando ele existir.
            listRef.current?.scrollToOffset({ offset: index * averageItemLength, animated: false });
            setTimeout(() => {
              if (index < itemsOrderRef.current.length) {
                listRef.current?.scrollToIndex({ index, viewPosition: 0.5, animated: !reduceMotion });
              }
            }, SCROLL_TO_ADDED_DELAY_MS);
          }}
        />
        {deletedItem ? (
          <Snackbar
            key={deletedItem.id}
            message={`Removido: ${deletedItem.title}`}
            actionLabel="Desfazer"
            onAction={() => void handleUndoDelete(deletedItem)}
            onDismiss={() => setDeletedItem(null)}
          />
        ) : null}
        <QuickAddBar
          value={quickAddText}
          onChangeText={setQuickAddText}
          onAdd={handleQuickAdd}
          onOpenDetails={() => setTaskModal({ mode: 'create', title: quickAddText.trim() })}
          shoppingMode={isShoppingMode}
        />
      </KeyboardAvoidingView>

      <ActionSheet
        visible={listMenuVisible}
        title={checklist.title}
        onClose={() => setListMenuVisible(false)}
        actions={[
          {
            label: 'Editar lista',
            icon: 'pencil-outline',
            onPress: () => router.push(`/checklist/edit/${checklistId}`),
          },
          ...(checklist.totalItems > 0
            ? [{ label: 'Compartilhar', icon: 'share-social-outline' as const, onPress: () => void handleShare() }]
            : []),
          { label: 'Remover lista', icon: 'trash-outline', destructive: true, onPress: handleDeleteChecklist },
        ]}
      />

      <ActionSheet
        visible={menuItem !== null}
        title={menuItem?.title ?? ''}
        onClose={() => setMenuItem(null)}
        actions={
          menuItem
            ? [
                {
                  label: 'Editar',
                  icon: 'pencil-outline',
                  onPress: () => setTaskModal({ mode: 'edit', item: menuItem }),
                },
                {
                  label: 'Remover',
                  icon: 'trash-outline',
                  destructive: true,
                  onPress: () => void handleDeleteItem(menuItem.id),
                },
              ]
            : []
        }
      />

      <Modal
        transparent
        visible={taskModal !== null}
        animationType="slide"
        onRequestClose={() => setTaskModal(null)}>
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior="padding">
          <Pressable style={styles.modalBackdrop} onPress={() => setTaskModal(null)} />
          <View
            style={[
              styles.modalSheet,
              {
                backgroundColor: palette.surfaceContainer,
                paddingBottom: Math.max(24, insets.bottom + 16),
              },
            ]}
            accessibilityLabel={taskModal?.mode === 'edit' ? 'Editar tarefa' : 'Nova tarefa'}>
            <View style={styles.sheetHandle} />
            <View style={[styles.sheetHeader, { borderBottomColor: palette.border }]}>
              <ThemedText type="subtitle" style={styles.sheetTitle}>
                {taskModal?.mode === 'edit'
                  ? isShoppingMode
                    ? 'Editar item'
                    : 'Editar tarefa'
                  : isShoppingMode
                    ? 'Novo item'
                    : 'Nova tarefa'}
              </ThemedText>
            </View>
            <ScrollView
              style={styles.sheetScroll}
              contentContainerStyle={styles.sheetScrollContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}>
              <TaskForm
                key={taskModal?.mode === 'edit' ? taskModal.item.id : 'create'}
                initialValues={taskFormInitial}
                submitLabel={taskModal?.mode === 'edit' ? 'Salvar alterações' : isShoppingMode ? 'Adicionar item' : 'Adicionar tarefa'}
                onSubmit={handleTaskSubmit}
                onCancel={() => setTaskModal(null)}
                loading={savingTask}
                shoppingMode={isShoppingMode}
              />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  searchContainer: {
    width: '100%',
    alignSelf: 'center',
    paddingTop: 8,
  },
  listContent: {
    width: '100%',
    alignSelf: 'center',
    paddingVertical: 12,
    gap: 12,
    flexGrow: 1,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    gap: 12,
  },
  progressCard: {
    borderRadius: Shapes.medium,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 4,
  },
  totals: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    columnGap: 16,
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  totalLabel: {
    fontSize: 13,
  },
  footer: {
    gap: 8,
  },
  finalizedText: {
    fontSize: 13,
    lineHeight: 18,
  },
  headerAction: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(2, 6, 23, 0.6)',
  },
  modalSheet: {
    width: '100%',
    maxWidth: Layout.maxFormWidth,
    alignSelf: 'center',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '92%',
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(148, 163, 184, 0.4)',
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 4,
  },
  sheetHeader: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sheetTitle: {
    fontSize: 18,
  },
  sheetScroll: {
    flexShrink: 1,
  },
  sheetScrollContent: {
    padding: 20,
  },
});
