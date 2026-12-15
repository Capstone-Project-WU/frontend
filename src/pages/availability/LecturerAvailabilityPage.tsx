import { useEffect, useMemo, useState } from 'react';
import { Check, Star, Ban, RotateCcw, Save } from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import { PageHeader, FilterDropdown } from '@/src/components/common';
import { useAcademicStore } from '@/src/hooks/useAcademicStore';
import { useAppContext } from '@/src/hooks/useAuth';
import type { AvailabilityStatus, DayOfWeek } from '@/src/types';

const GRID_DAYS: { key: DayOfWeek; label: string; short: string }[] = [
  { key: 'MON', label: 'Monday', short: 'Mon' },
  { key: 'TUE', label: 'Tuesday', short: 'Tue' },
  { key: 'WED', label: 'Wednesday', short: 'Wed' },
  { key: 'THU', label: 'Thursday', short: 'Thu' },
  { key: 'FRI', label: 'Friday', short: 'Fri' },
  { key: 'SAT', label: 'Saturday', short: 'Sat' },
  { key: 'SUN', label: 'Sunday', short: 'Sun' },
];

const STATUS_META: Record<
  AvailabilityStatus,
  {
    label: string;
    Icon: typeof Check;
    cellClasses: string;
    badgeClasses: string;
  }
> = {
  PREFERRED: {
    label: 'Preferred',
    Icon: Star,
    cellClasses:
      'border-[#2E3192]/40 bg-[#2E3192]/10 text-[#2E3192] hover:bg-[#2E3192]/15',
    badgeClasses: 'bg-[#2E3192] text-white border-[#2E3192]',
  },
  AVAILABLE: {
    label: 'Available',
    Icon: Check,
    cellClasses:
      'border-emerald-200 bg-emerald-50/80 text-emerald-800 hover:bg-emerald-100/80',
    badgeClasses: 'bg-emerald-600 text-white border-emerald-600',
  },
  UNAVAILABLE: {
    label: 'Unavailable',
    Icon: Ban,
    cellClasses:
      'border-red-200 bg-red-50/70 text-red-700 hover:bg-red-100/70',
    badgeClasses: 'bg-red-600 text-white border-red-600',
  },
};

export function LecturerAvailabilityPage() {
  const { currentUser } = useAppContext();
  const {
    lecturers,
    campuses,
    shifts,
    timeSlots,
    availability,
    setAvailability,
    setAvailabilitySlot,
  } = useAcademicStore();

  const isLecturerRole = currentUser.role === 'LECTURER';

  const [selectedLecturerId, setSelectedLecturerId] = useState<string>(
    currentUser.lecturerId ?? lecturers[0]?.id ?? ''
  );

  useEffect(() => {
    if (isLecturerRole && currentUser.lecturerId) {
      setSelectedLecturerId(currentUser.lecturerId);
    }
  }, [isLecturerRole, currentUser.lecturerId]);

  const activeLecturer = useMemo(
    () => lecturers.find((l) => l.id === selectedLecturerId) ?? lecturers[0],
    [lecturers, selectedLecturerId]
  );

  const lecturerCampuses = useMemo(() => {
    if (!activeLecturer) return campuses;
    const matched = campuses.filter((c) => activeLecturer.campusIds.includes(c.id));
    return matched.length > 0 ? matched : campuses;
  }, [activeLecturer, campuses]);

  const [selectedCampusId, setSelectedCampusId] = useState<string>(
    lecturerCampuses[0]?.id ?? campuses[0]?.id ?? ''
  );

  useEffect(() => {
    if (
      lecturerCampuses.length > 0 &&
      !lecturerCampuses.some((c) => c.id === selectedCampusId)
    ) {
      setSelectedCampusId(lecturerCampuses[0].id);
    }
  }, [lecturerCampuses, selectedCampusId]);

  const [activeBrush, setActiveBrush] = useState<AvailabilityStatus | 'CYCLE'>('CYCLE');
  const [savedNotice, setSavedNotice] = useState(false);

  const sortedSlots = useMemo(
    () => [...timeSlots].sort((a, b) => a.order - b.order),
    [timeSlots]
  );

  const getSlotStatus = (day: DayOfWeek, timeSlotId: string): AvailabilityStatus => {
    const entry = availability.find(
      (e) =>
        e.lecturerId === activeLecturer?.id &&
        e.campusId === selectedCampusId &&
        e.day === day &&
        e.timeSlotId === timeSlotId
    );
    return entry?.status ?? 'AVAILABLE';
  };

  const handleCellClick = (day: DayOfWeek, timeSlotId: string) => {
    if (!activeLecturer) return;
    setSavedNotice(false);
    if (activeBrush !== 'CYCLE') {
      setAvailabilitySlot(activeLecturer.id, selectedCampusId, day, timeSlotId, activeBrush);
      return;
    }
    const current = getSlotStatus(day, timeSlotId);
    const nextOrder: Record<AvailabilityStatus, AvailabilityStatus> = {
      AVAILABLE: 'PREFERRED',
      PREFERRED: 'UNAVAILABLE',
      UNAVAILABLE: 'AVAILABLE',
    };
    setAvailabilitySlot(
      activeLecturer.id,
      selectedCampusId,
      day,
      timeSlotId,
      nextOrder[current]
    );
  };

  const applyToAll = (status: AvailabilityStatus) => {
    if (!activeLecturer) return;
    setSavedNotice(false);
    setAvailability((prev) => {
      const filtered = prev.filter(
        (e) => !(e.lecturerId === activeLecturer.id && e.campusId === selectedCampusId)
      );
      const bulkEntries = GRID_DAYS.flatMap((d) =>
        sortedSlots.map((slot) => ({
          lecturerId: activeLecturer.id,
          campusId: selectedCampusId,
          day: d.key,
          timeSlotId: slot.id,
          status,
        }))
      );
      return [...filtered, ...bulkEntries];
    });
  };

  const counts = useMemo(() => {
    let preferred = 0;
    let available = 0;
    let unavailable = 0;
    for (const day of GRID_DAYS) {
      for (const slot of sortedSlots) {
        const s = getSlotStatus(day.key, slot.id);
        if (s === 'PREFERRED') preferred += 1;
        else if (s === 'UNAVAILABLE') unavailable += 1;
        else available += 1;
      }
    }
    return { preferred, available, unavailable };
  }, [availability, activeLecturer, selectedCampusId, sortedSlots]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Lecturer Availability Grid"
        description="Configure Monday–Saturday teaching availability preferences per campus and time slot."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => applyToAll('AVAILABLE')}
              className="h-9 bg-white"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Reset All to Available</span>
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => setSavedNotice(true)}
              className="h-9 bg-[#2E3192] text-white hover:bg-[#2E3192]/90"
            >
              <Save className="h-4 w-4" />
              <span>Save Availability</span>
            </Button>
          </div>
        }
      />

      {savedNotice && (
        <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-900">
          <span>
            Availability grid saved for {activeLecturer?.fullName} at{' '}
            {campuses.find((c) => c.id === selectedCampusId)?.name}.
          </span>
          <button
            type="button"
            onClick={() => setSavedNotice(false)}
            className="text-emerald-800 hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Controls & Status Brush Bar */}
      <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <div className="space-y-1">
            <p className="text-[11px] font-medium text-slate-500">Lecturer</p>
            {isLecturerRole ? (
              <div className="flex h-9 items-center rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-900">
                {activeLecturer?.fullName}
              </div>
            ) : (
              <FilterDropdown
                value={activeLecturer?.id ?? ''}
                onValueChange={(v) => {
                  setSelectedLecturerId(v);
                  setSavedNotice(false);
                }}
                options={lecturers.map((l) => ({
                  label: `${l.fullName} (${l.staffCode})`,
                  value: l.id,
                }))}
                className="h-9 min-w-[220px] bg-white border-slate-200"
              />
            )}
          </div>

          <div className="space-y-1">
            <p className="text-[11px] font-medium text-slate-500">Campus Scope</p>
            <FilterDropdown
              value={selectedCampusId}
              onValueChange={(v) => {
                setSelectedCampusId(v);
                setSavedNotice(false);
              }}
              options={lecturerCampuses.map((c) => ({
                label: `${c.code} · ${c.name}`,
                value: c.id,
              }))}
              className="h-9 min-w-[220px] bg-white border-slate-200"
            />
          </div>
        </div>

        {/* Interactive Paint Brush / Mode Selector */}
        <div className="space-y-1">
          <p className="text-[11px] font-medium text-slate-500">
            Click Mode (or click cells to cycle)
          </p>
          <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setActiveBrush('CYCLE')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                activeBrush === 'CYCLE'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Cycle Click
            </button>
            {(['PREFERRED', 'AVAILABLE', 'UNAVAILABLE'] as AvailabilityStatus[]).map(
              (status) => {
                const meta = STATUS_META[status];
                const Icon = meta.Icon;
                const active = activeBrush === status;
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setActiveBrush(status)}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                      active
                        ? meta.badgeClasses
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="h-3 w-3" />
                    <span>{meta.label}</span>
                  </button>
                );
              }
            )}
          </div>
        </div>
      </div>

      {/* Weekly Summary Counts */}
      <div className="flex flex-wrap items-center gap-6 text-xs text-slate-600 px-1 tabular-nums">
        <span className="inline-flex items-center gap-1.5">
          <Star className="h-3.5 w-3.5 text-[#2E3192]" />
          <span>
            <strong className="font-semibold text-slate-900">{counts.preferred}</strong>{' '}
            Preferred slots
          </span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Check className="h-3.5 w-3.5 text-emerald-600" />
          <span>
            <strong className="font-semibold text-slate-900">{counts.available}</strong>{' '}
            Available slots
          </span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Ban className="h-3.5 w-3.5 text-red-600" />
          <span>
            <strong className="font-semibold text-slate-900">{counts.unavailable}</strong>{' '}
            Unavailable slots
          </span>
        </span>
      </div>

      {/* Weekly Monday–Saturday Availability Matrix */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full min-w-[780px] border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/90">
              <th className="w-44 px-4 py-3 text-left text-xs font-semibold text-slate-600 border-r border-slate-200">
                Time Slot / Shift
              </th>
              {GRID_DAYS.map((d) => (
                <th
                  key={d.key}
                  className="px-3 py-3 text-center text-xs font-semibold text-slate-700 border-r last:border-r-0 border-slate-200"
                >
                  {d.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {sortedSlots.map((slot) => {
              const shift = shifts.find((s) => s.id === slot.shiftId);
              return (
                <tr key={slot.id}>
                  <td className="px-4 py-3 border-r border-slate-200 bg-slate-50/50">
                    <p className="font-mono text-xs font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {slot.label}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {shift?.name ?? 'Shift'}
                    </p>
                  </td>
                  {GRID_DAYS.map((day) => {
                    const status = getSlotStatus(day.key, slot.id);
                    const meta = STATUS_META[status];
                    const Icon = meta.Icon;
                    return (
                      <td
                        key={`${slot.id}-${day.key}`}
                        className="p-2 border-r last:border-r-0 border-slate-200"
                      >
                        <button
                          type="button"
                          onClick={() => handleCellClick(day.key, slot.id)}
                          aria-label={`${day.label} ${slot.label}: ${meta.label}`}
                          className={`flex w-full items-center justify-center gap-1.5 rounded-lg border px-2 py-2.5 text-xs font-medium transition-colors ${meta.cellClasses}`}
                        >
                          <Icon className="h-3.5 w-3.5 shrink-0" />
                          <span>{meta.label}</span>
                        </button>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
