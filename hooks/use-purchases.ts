import { useCallback } from 'react';

import { useDatabase } from '@/contexts/database-context';
import { useFocusedQuery } from '@/hooks/use-focused-query';
import {
  getPurchase,
  getPurchaseByChecklist,
  listPurchases,
  listPurchaseSuggestions,
} from '@/repositories/purchase-repository';

export function usePurchases() {
  const db = useDatabase();
  return useFocusedQuery(useCallback(() => listPurchases(db), [db]));
}

export function usePurchase(purchaseId: number) {
  const db = useDatabase();
  return useFocusedQuery(useCallback(() => getPurchase(db, purchaseId), [db, purchaseId]));
}

/** Compra já registrada desta lista e sugestões do histórico. */
export function useChecklistPurchase(checklistId: number) {
  const db = useDatabase();
  return useFocusedQuery(
    useCallback(
      async () => ({
        purchase: await getPurchaseByChecklist(db, checklistId),
        suggestions: await listPurchaseSuggestions(db),
      }),
      [checklistId, db],
    ),
  );
}
