import type React from 'react';
import { Lock, Unlock, Users, MapPin, User, AlertTriangle, GripVertical } from 'lucide-react';
import { cn } from '@/src/lib/utils';

export interface TimetableCardProps {
  courseCode: string;
  courseTitle: string;
  lecturerName: string;
  roomCode: string;
  classLabel: string;
  isLocked?: boolean;
  isCombined?: boolean;
  hasConflict?: boolean;
  conflictSummary?: string;
  draggable?: boolean;
  onDragStart?: (e: React.DragEvent<HTMLDivElement>) => void;
  onDragEnd?: (e: React.DragEvent<HTMLDivElement>) => void;
  onToggleLock?: () => void;
  onClick?: () => void;
}

export function TimetableCard({
  courseCode,
  courseTitle,
  lecturerName,
  roomCode,
  classLabel,
  isLocked = false,
  isCombined = false,
  hasConflict = false,
  conflictSummary,
  draggable = false,
  onDragStart,
  onDragEnd,
  onToggleLock,
  onClick,
}: TimetableCardProps) {
  const canDrag = draggable && !isLocked;

  return (
    <div
      draggable={canDrag}
      onDragStart={canDrag ? onDragStart : undefined}
      onDragEnd={canDrag ? onDragEnd : undefined}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      title={conflictSummary}
      className={cn(
        'group w-full text-left rounded-lg border p-2.5 transition-colors space-y-1.5 select-none',
        onClick && 'cursor-pointer',
        canDrag && 'cursor-grab active:cursor-grabbing',
        hasConflict
          ? 'border-red-300 bg-red-50/80 hover:bg-red-50'
          : isCombined
          ? 'border-[#8FD3EA] bg-[#8FD3EA]/15 hover:bg-[#8FD3EA]/25'
          : 'border-slate-200 bg-white hover:border-[#2E3192]/40 hover:bg-slate-50/80'
      )}
    >
      <div className="flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-1 min-w-0">
          {draggable && (
            <GripVertical
              className={cn(
                'h-3 w-3 shrink-0',
                isLocked ? 'text-slate-300' : 'text-slate-400'
              )}
              aria-hidden="true"
            />
          )}
          <span className="font-mono text-xs font-semibold text-[#2E3192] truncate">
            {courseCode}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {hasConflict && (
            <AlertTriangle
              className="h-3.5 w-3.5 text-red-600"
              aria-label="Schedule conflict"
            />
          )}
          {isCombined && (
            <Users
              className="h-3.5 w-3.5 text-[#2E3192]"
              aria-label="Combined class"
            />
          )}
          {onToggleLock ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleLock();
              }}
              aria-label={isLocked ? 'Unlock placement' : 'Lock placement'}
              title={isLocked ? 'Locked (click to unlock)' : 'Unlocked (click to lock)'}
              className={cn(
                'rounded p-0.5 transition-colors',
                isLocked
                  ? 'text-slate-700 bg-slate-200/70 hover:bg-slate-200'
                  : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
              )}
            >
              {isLocked ? (
                <Lock className="h-3 w-3" />
              ) : (
                <Unlock className="h-3 w-3" />
              )}
            </button>
          ) : (
            isLocked && (
              <Lock className="h-3 w-3 text-slate-500" aria-label="Locked placement" />
            )
          )}
        </div>
      </div>

      <p className="text-xs font-medium text-slate-900 line-clamp-1">{courseTitle}</p>

      <div className="space-y-0.5 text-[11px] text-slate-600">
        <div className="flex items-center gap-1 truncate">
          <User className="h-3 w-3 shrink-0 text-slate-400" />
          <span className="truncate">{lecturerName}</span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 truncate">
            <MapPin className="h-3 w-3 shrink-0 text-slate-400" />
            <span className="font-mono">{roomCode}</span>
          </span>
          <span className="text-slate-500 truncate">{classLabel}</span>
        </div>
      </div>

      {hasConflict && conflictSummary && (
        <p className="text-[10px] font-medium text-red-700 line-clamp-1 border-t border-red-200/70 pt-1">
          {conflictSummary}
        </p>
      )}
    </div>
  );
}
