import { AlertTriangle, XCircle } from 'lucide-react';
import { cn } from '@/src/lib/utils';
import type { ConflictSeverity } from '@/src/types';

interface ConflictAlertProps {
  severity: ConflictSeverity;
  title: string;
  description: string;
  suggestedFix?: string;
  action?: React.ReactNode;
  className?: string;
}

export function ConflictAlert({
  severity,
  title,
  description,
  suggestedFix,
  action,
  className,
}: ConflictAlertProps) {
  const isError = severity === 'ERROR';

  return (
    <div
      className={cn(
        'flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between rounded-lg border p-3.5 text-sm',
        isError
          ? 'border-red-200 bg-red-50/60 text-red-950'
          : 'border-amber-200 bg-amber-50/60 text-amber-950',
        className
      )}
    >
      <div className="flex items-start gap-2.5 min-w-0">
        {isError ? (
          <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
        ) : (
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-600"
            aria-hidden="true"
          />
        )}
        <div className="min-w-0 space-y-1">
          <p className="font-medium leading-snug">{title}</p>
          <p className="text-xs opacity-90">{description}</p>
          {suggestedFix && (
            <p className="text-xs font-medium opacity-85">
              Suggested fix: {suggestedFix}
            </p>
          )}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
