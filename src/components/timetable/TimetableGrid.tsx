import { useState } from 'react';
import { Plus } from 'lucide-react';
import type { DayOfWeek, TimeSlot } from '@/src/types';
import { TimetableCard, type TimetableCardProps } from './TimetableCard';

const WEEK_DAYS: { key: DayOfWeek; label: string }[] = [
  { key: 'MON', label: 'Monday' },
  { key: 'TUE', label: 'Tuesday' },
  { key: 'WED', label: 'Wednesday' },
  { key: 'THU', label: 'Thursday' },
  { key: 'FRI', label: 'Friday' },
  { key: 'SAT', label: 'Saturday' },
  { key: 'SUN', label: 'Sunday' },
];

export interface TimetableGridItem extends TimetableCardProps {
  id: string;
  day: DayOfWeek;
  timeSlotId: string;
}

export type CellDragHighlight = 'SUGGESTED' | 'WARNING' | 'BLOCKED' | null;

interface TimetableGridProps {
  timeSlots: TimeSlot[];
  items: TimetableGridItem[];
  includeSunday?: boolean;
  draggable?: boolean;
  getCellHighlight?: (day: DayOfWeek, timeSlotId: string) => CellDragHighlight;
  onCardDragStart?: (placementId: string) => void;
  onCardDragEnd?: () => void;
  onCellClick?: (day: DayOfWeek, timeSlotId: string) => void;
  onCardClick?: (item: TimetableGridItem) => void;
  onCardDrop?: (placementId: string, day: DayOfWeek, timeSlotId: string) => void;
  onToggleLock?: (placementId: string) => void;
}

export function TimetableGrid({
  timeSlots,
  items,
  includeSunday = false,
  draggable = false,
  getCellHighlight,
  onCardDragStart,
  onCardDragEnd,
  onCellClick,
  onCardClick,
  onCardDrop,
  onToggleLock,
}: TimetableGridProps) {
  const [dragOverCell, setDragOverCell] = useState<string | null>(null);

  const visibleDays = includeSunday
    ? WEEK_DAYS
    : WEEK_DAYS.filter((d) => d.key !== 'SUN');

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
      <table className="w-full min-w-[860px] border-collapse">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50/90">
            <th className="w-36 px-3 py-2.5 text-left text-xs font-semibold text-slate-600 border-r border-slate-200">
              Time Slot
            </th>
            {visibleDays.map((d) => (
              <th
                key={d.key}
                className="px-3 py-2.5 text-left text-xs font-semibold text-slate-700 border-r last:border-r-0 border-slate-200"
              >
                {d.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          {timeSlots.length === 0 ? (
            <tr>
              <td
                colSpan={visibleDays.length + 1}
                className="px-4 py-12 text-center text-sm text-slate-500"
              >
                No time slots configured for the selected shift.
              </td>
            </tr>
          ) : (
            timeSlots.map((slot) => (
              <tr key={slot.id}>
                <td className="align-top px-3 py-3 border-r border-slate-200 bg-slate-50/40">
                  <span className="font-mono text-xs font-medium text-slate-800 tabular-nums whitespace-nowrap">
                    {slot.label}
                  </span>
                </td>
                {visibleDays.map((d) => {
                  const cellKey = `${slot.id}-${d.key}`;
                  const cellItems = items.filter(
                    (it) => it.day === d.key && it.timeSlotId === slot.id
                  );
                  const isDropHovered = dragOverCell === cellKey;
                  const dragHighlight = getCellHighlight?.(d.key, slot.id) ?? null;

                  const cellStateClass =
                    dragHighlight === 'SUGGESTED'
                      ? isDropHovered
                        ? 'bg-emerald-100 ring-2 ring-inset ring-emerald-600'
                        : 'bg-emerald-50/85 ring-2 ring-inset ring-emerald-400/80'
                      : dragHighlight === 'WARNING'
                      ? isDropHovered
                        ? 'bg-amber-100 ring-2 ring-inset ring-amber-500'
                        : 'bg-amber-50/75 ring-1 ring-inset ring-amber-300'
                      : dragHighlight === 'BLOCKED'
                      ? 'bg-slate-100/75 opacity-55'
                      : isDropHovered
                      ? 'bg-[#8FD3EA]/20 ring-1 ring-inset ring-[#2E3192]'
                      : cellItems.length === 0 && onCellClick
                      ? 'cursor-pointer hover:bg-slate-50/90'
                      : '';

                  return (
                    <td
                      key={cellKey}
                      onClick={
                        onCellClick && cellItems.length === 0
                          ? () => onCellClick(d.key, slot.id)
                          : undefined
                      }
                      onDragOver={
                        onCardDrop
                          ? (e) => {
                              e.preventDefault();
                              e.dataTransfer.dropEffect =
                                dragHighlight === 'BLOCKED' ? 'none' : 'move';
                              if (dragOverCell !== cellKey) {
                                setDragOverCell(cellKey);
                              }
                            }
                          : undefined
                      }
                      onDragLeave={
                        onCardDrop
                          ? () => {
                              if (dragOverCell === cellKey) {
                                setDragOverCell(null);
                              }
                            }
                          : undefined
                      }
                      onDrop={
                        onCardDrop
                          ? (e) => {
                              e.preventDefault();
                              setDragOverCell(null);
                              onCardDragEnd?.();
                              const placementId = e.dataTransfer.getData('text/plain');
                              if (placementId) {
                                onCardDrop(placementId, d.key, slot.id);
                              }
                            }
                          : undefined
                      }
                      className={`group/cell align-top p-2 border-r last:border-r-0 border-slate-200 min-w-[148px] min-h-[96px] transition-colors ${cellStateClass}`}
                    >
                      {cellItems.length === 0 ? (
                        dragHighlight === 'SUGGESTED' ? (
                          <div className="flex h-16 items-center justify-center rounded-lg border border-dashed border-emerald-400 bg-emerald-50/60 text-emerald-700">
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold">
                              <Plus className="h-3 w-3" />
                              Suggested
                            </span>
                          </div>
                        ) : dragHighlight === 'WARNING' ? (
                          <div className="flex h-16 items-center justify-center rounded-lg border border-dashed border-amber-300 text-amber-700">
                            <span className="text-[11px] font-medium">Busy slot</span>
                          </div>
                        ) : dragHighlight === 'BLOCKED' ? (
                          <div className="h-16" />
                        ) : onCellClick ? (
                          <div className="flex h-16 items-center justify-center rounded-lg border border-dashed border-transparent group-hover/cell:border-slate-300 text-slate-400 opacity-0 group-hover/cell:opacity-100 transition-opacity">
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium">
                              <Plus className="h-3 w-3" />
                              Add
                            </span>
                          </div>
                        ) : (
                          <div className="h-14" />
                        )
                      ) : (
                        <div className="space-y-2">
                          {cellItems.map((it) => (
                            <TimetableCard
                              key={it.id}
                              {...it}
                              draggable={draggable}
                              onDragStart={(e) => {
                                e.dataTransfer.setData('text/plain', it.id);
                                e.dataTransfer.effectAllowed = 'move';
                                onCardDragStart?.(it.id);
                              }}
                              onDragEnd={() => onCardDragEnd?.()}
                              onToggleLock={
                                onToggleLock ? () => onToggleLock(it.id) : undefined
                              }
                              onClick={() => onCardClick?.(it)}
                            />
                          ))}
                          {onCellClick && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onCellClick(d.key, slot.id);
                              }}
                              className="w-full rounded-md border border-dashed border-slate-200 py-1 text-[10px] font-medium text-slate-400 opacity-0 group-hover/cell:opacity-100 hover:border-[#2E3192]/40 hover:text-[#2E3192] transition-all"
                            >
                              + Add slot
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
