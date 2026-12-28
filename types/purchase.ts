import type { Task } from '@/types/checklist';

/** Cópia do item no momento da compra; não acompanha mudanças na lista. */
export type PurchaseItem = Pick<Task, 'id' | 'title' | 'description' | 'priority' | 'quantity' | 'price'>;

export interface PurchaseSummary {
  id: number;
  /** `null` quando a lista de origem foi removida. */
  checklistId: number | null;
  title: string;
  color: string;
  icon?: string;
  purchasedAt: number;
  itemCount: number;
  /** Soma dos itens com preço. */
  total: number;
  unpricedCount: number;
}

export interface Purchase extends PurchaseSummary {
  items: PurchaseItem[];
}

export interface PurchaseSuggestion extends PurchaseItem {
  purchaseCount: number;
}

export type RepeatableItem = PurchaseItem & Pick<Task, 'completed'>;

/** O que é preciso para montar uma lista nova a partir de uma compra anterior. */
export interface RepeatablePurchase extends Pick<PurchaseSummary, 'id' | 'title' | 'color' | 'icon'> {
  items: RepeatableItem[];
}
