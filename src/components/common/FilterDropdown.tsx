import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';

export interface FilterOption {
  label: string;
  value: string;
}

interface FilterDropdownProps {
  value: string;
  onValueChange: (value: string) => void;
  options: FilterOption[];
  placeholder?: string;
  className?: string;
}

export function FilterDropdown({
  value,
  onValueChange,
  options,
  placeholder = 'Filter',
  className,
}: FilterDropdownProps) {
  const selectedLabel = options.find((opt) => opt.value === value)?.label ?? placeholder;

  return (
    <Select value={value} onValueChange={(v) => v !== null && onValueChange(v)}>
      <SelectTrigger className={className ?? 'h-9 min-w-[150px] bg-white border-slate-200'}>
        <SelectValue placeholder={placeholder}>{selectedLabel}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
