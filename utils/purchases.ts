import type { PurchaseSummary } from '@/types/purchase';

export interface PurchaseMonth {
  key: string;
  title: string;
  total: number;
  data: PurchaseSummary[];
}

const monthFormatter = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' });

/** Agrupa por mês, no horário local, mantendo a ordem recebida. */
export function groupPurchasesByMonth(purchases: PurchaseSummary[]): PurchaseMonth[] {
  const months = new Map<string, PurchaseMonth>();

  for (const purchase of purchases) {
    const date = new Date(purchase.purchasedAt);
    const key = `${date.getFullYear()}-${date.getMonth()}`;
    const label = monthFormatter.format(date);
    const month = months.get(key) ?? {
      key,
      title: label.charAt(0).toUpperCase() + label.slice(1),
      total: 0,
      data: [],
    };
    month.data.push(purchase);
    month.total += purchase.total;
    months.set(key, month);
  }

  return [...months.values()];
}
