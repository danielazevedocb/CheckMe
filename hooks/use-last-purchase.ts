import { useCallback } from 'react';

import { useDatabase } from '@/contexts/database-context';
import { useFocusedQuery } from '@/hooks/use-focused-query';
import { getLastPurchase } from '@/repositories/purchase-repository';

export function useLastPurchase() {
  const db = useDatabase();
  return useFocusedQuery(useCallback(() => getLastPurchase(db), [db]));
}
