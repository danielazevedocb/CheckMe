import type { ChecklistType, Task } from '@/types/checklist';
import { formatCurrency } from '@/utils/format';

interface ShareableChecklist {
  title: string;
  icon?: string;
  type: ChecklistType;
  items: Pick<Task, 'title' | 'description' | 'completed' | 'quantity' | 'price'>[];
}

/** Monta o texto da lista: pendentes primeiro, na ordem recebida, e concluídos depois. */
export function buildChecklistShareText(checklist: ShareableChecklist): string {
  const isShopping = checklist.type === 'shopping';
  const orderedItems = [
    ...checklist.items.filter((item) => !item.completed),
    ...checklist.items.filter((item) => item.completed),
  ];

  const lines = orderedItems.map((item) => {
    const details = isShopping ? describePurchase(item) : item.description?.trim();
    return `${item.completed ? '☑' : '☐'} ${item.title}${details ? `: ${details}` : ''}`;
  });

  const total = isShopping
    ? checklist.items.reduce((sum, item) => sum + item.quantity * (item.price ?? 0), 0)
    : 0;

  return [
    [checklist.icon, checklist.title].filter(Boolean).join(' '),
    '',
    ...lines,
    ...(total > 0 ? ['', `Total estimado: ${formatCurrency(total)}`] : []),
  ].join('\n');
}

function describePurchase({ quantity, price }: Pick<Task, 'quantity' | 'price'>): string {
  if (price == null) {
    return quantity > 1 ? `${quantity}x` : '';
  }
  return quantity > 1
    ? `${quantity}x ${formatCurrency(price)} = ${formatCurrency(quantity * price)}`
    : formatCurrency(price);
}
