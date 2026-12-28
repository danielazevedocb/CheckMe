import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';

import { useDatabase } from '@/contexts/database-context';
import { getLastPurchase } from '@/repositories/checklist-repository';
import type { ChecklistWithItems } from '@/types/checklist';

export function useLastPurchase(): {
  data: ChecklistWithItems | null;
  loading: boolean;
  error: Error | null;
  refresh: () => Promise<void>;
} {
  const db = useDatabase();
  const [data, setData] = useState<ChecklistWithItems | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setData(await getLastPurchase(db));
      setError(null);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  return { data, loading, error, refresh: load };
}
