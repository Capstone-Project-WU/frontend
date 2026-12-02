import type { LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '@/src/lib/utils';

interface StatCardProps {
  label: string;
  value: number | string;
  subtext?: string;
  icon: LucideIcon;
  tone?: 'default' | 'primary' | 'warning' | 'danger' | 'success';
  to?: string;
  className?: string;
}

const TONE_ICON_BG: Record<NonNullable<StatCardProps['tone']>, string> = {
  default: 'bg-slate-100 text-slate-700',
  primary: 'bg-[#2E3192]/10 text-[#2E3192]',
  warning: 'bg-amber-50 text-amber-700',
  danger: 'bg-red-50 text-red-700',
  success: 'bg-emerald-50 text-emerald-700',
};

export function StatCard({
  label,
  value,
  subtext,
  icon: Icon,
  tone = 'default',
  to,
  className,
}: StatCardProps) {
  const content = (
    <div
      className={cn(
        'flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 transition-colors',
        to && 'hover:border-[#2E3192]/40 hover:bg-slate-50/60',
        className
      )}
    >
      <div className="min-w-0 space-y-1">
        <p className="text-xs font-medium text-slate-500 truncate">{label}</p>
        <p className="text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
          {value}
        </p>
        {subtext && <p className="text-xs text-slate-500 truncate">{subtext}</p>}
      </div>
      <div
        className={cn(
          'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg',
          TONE_ICON_BG[tone]
        )}
      >
        <Icon className="h-4.5 w-4.5" aria-hidden="true" />
      </div>
    </div>
  );

  if (to) {
    return (
      <Link to={to} className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E3192] rounded-xl">
        {content}
      </Link>
    );
  }

  return content;
}
