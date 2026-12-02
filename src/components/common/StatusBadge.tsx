import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  FileEdit,
  Eye,
  Send,
} from 'lucide-react';
import { cn } from '@/src/lib/utils';

export type StatusVariant =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'CHECKED'
  | 'RETURNED'
  | 'APPROVED'
  | 'PUBLISHED'
  | 'ACTIVE'
  | 'INACTIVE'
  | 'UPCOMING'
  | 'COMPLETED'
  | 'ARCHIVED'
  | 'ERROR'
  | 'WARNING'
  | 'RESOLVED';

const STATUS_STYLES: Record<
  StatusVariant,
  { label: string; classes: string; Icon: typeof CheckCircle2 }
> = {
  DRAFT: {
    label: 'Draft',
    classes: 'bg-slate-100 text-slate-700 border-slate-200',
    Icon: FileEdit,
  },
  SUBMITTED: {
    label: 'Pending Review',
    classes: 'bg-sky-50 text-sky-800 border-sky-200',
    Icon: Send,
  },
  CHECKED: {
    label: 'Checked',
    classes: 'bg-indigo-50 text-[#2E3192] border-indigo-200',
    Icon: Eye,
  },
  RETURNED: {
    label: 'Returned',
    classes: 'bg-amber-50 text-amber-800 border-amber-200',
    Icon: AlertTriangle,
  },
  APPROVED: {
    label: 'Approved',
    classes: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    Icon: CheckCircle2,
  },
  PUBLISHED: {
    label: 'Published',
    classes: 'bg-[#2E3192]/10 text-[#2E3192] border-[#2E3192]/20',
    Icon: CheckCircle2,
  },
  ACTIVE: {
    label: 'Active',
    classes: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    Icon: CheckCircle2,
  },
  INACTIVE: {
    label: 'Inactive',
    classes: 'bg-slate-100 text-slate-600 border-slate-200',
    Icon: XCircle,
  },
  UPCOMING: {
    label: 'Upcoming',
    classes: 'bg-sky-50 text-sky-800 border-sky-200',
    Icon: Clock,
  },
  COMPLETED: {
    label: 'Completed',
    classes: 'bg-slate-100 text-slate-700 border-slate-200',
    Icon: CheckCircle2,
  },
  ARCHIVED: {
    label: 'Archived',
    classes: 'bg-slate-100 text-slate-500 border-slate-200',
    Icon: Clock,
  },
  ERROR: {
    label: 'Error',
    classes: 'bg-red-50 text-red-700 border-red-200',
    Icon: XCircle,
  },
  WARNING: {
    label: 'Warning',
    classes: 'bg-amber-50 text-amber-800 border-amber-200',
    Icon: AlertTriangle,
  },
  RESOLVED: {
    label: 'Resolved',
    classes: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    Icon: CheckCircle2,
  },
};

interface StatusBadgeProps {
  status: StatusVariant;
  customLabel?: string;
  className?: string;
}

export function StatusBadge({ status, customLabel, className }: StatusBadgeProps) {
  const config = STATUS_STYLES[status] ?? STATUS_STYLES.DRAFT;
  const Icon = config.Icon;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap shrink-0',
        config.classes,
        className
      )}
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{customLabel ?? config.label}</span>
    </span>
  );
}
