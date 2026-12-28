import { FilterChips } from '@/components/ui/filter-chips';
import type { TaskPriority } from '@/types/checklist';

const PRIORITY_OPTIONS: { value: TaskPriority; label: string }[] = [
  { value: 'HIGH', label: 'Alta' },
  { value: 'MEDIUM', label: 'Média' },
  { value: 'LOW', label: 'Baixa' },
];

interface PrioritySelectorProps {
  value: TaskPriority;
  onChange: (priority: TaskPriority) => void;
  disabled?: boolean;
}

export function PrioritySelector({ value, onChange, disabled }: PrioritySelectorProps): JSX.Element {
  return (
    <FilterChips
      options={PRIORITY_OPTIONS}
      value={value}
      onChange={onChange}
      accessibilityLabel="Prioridade"
      role="radio"
      disabled={disabled}
    />
  );
}
