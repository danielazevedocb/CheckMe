import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

/** Carrega dados sempre que a tela ganha foco. `query` precisa ser estável (`useCallback`). */
export function useFocusedQuery<T>(query: () => Promise<T>): {
  data: T | null;
  loading: boolean;
  error: Error | null;
  refresh: () => Promise<void>;
} {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setData(await query());
      setError(null);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }, [query]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  return { data, loading, error, refresh: load };
}
