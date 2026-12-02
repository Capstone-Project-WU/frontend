import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  XCircle,
  CheckCircle2,
  Wand2,
  RefreshCw,
  ArrowUpRight,
  RotateCcw,
} from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import {
  PageHeader,
  SearchInput,
  FilterDropdown,
  EmptyState,
} from '@/src/components/common';
import { useAcademicStore } from '@/src/hooks/useAcademicStore';
import { useAppContext } from '@/src/hooks/useAuth';
import { CONFLICTS } from '@/src/data';
import { detectAllConflicts, tryAutoResolvePlacement } from '@/src/utils/scheduling';
import type { ConflictType, ScheduleConflict } from '@/src/types';

const CONFLICT_TYPE_LABELS: Record<ConflictType, string> = {
  LECTURER_DOUBLE_BOOKING: 'Lecturer Double Booking',
  ROOM_DOUBLE_BOOKING: 'Room Double Booking',
  CLASS_OVERLAP: 'Class Overlap',
  BATCH_OVERLAP: 'Batch Overlap',
  WRONG_ROOM_TYPE: 'Wrong Room Type',
  WRONG_CAMPUS: 'Wrong Campus',
  LECTURER_UNAVAILABLE: 'Lecturer Unavailable',
};

const ALL_CONFLICT_TYPES: ConflictType[] = [
  'LECTURER_DOUBLE_BOOKING',
  'ROOM_DOUBLE_BOOKING',
  'CLASS_OVERLAP',
  'BATCH_OVERLAP',
  'WRONG_ROOM_TYPE',
  'WRONG_CAMPUS',
  'LECTURER_UNAVAILABLE',
];

export function ConflictCenterPage() {
  const navigate = useNavigate();
  const { currentUser } = useAppContext();
  const {
    placements,
    setPlacements,
    timetables,
    courses,
    lecturers,
    rooms,
    roomTypes,
    classes,
    timeSlots,
    availability,
    resolvedConflictIds,
    resolveConflict,
    reopenConflict,
  } = useAcademicStore();

  const [search, setSearch] = useState('');
  const [timetableFilter, setTimetableFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState<'ALL' | ConflictType>('ALL');
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('UNRESOLVED');
  const [scanMessage, setScanMessage] = useState<string | null>(null);

  const schedulingCtx = useMemo(
    () => ({
      courses,
      lecturers,
      rooms,
      roomTypes,
      classes,
      timetables,
      timeSlots,
      availability,
    }),
    [courses, lecturers, rooms, roomTypes, classes, timetables, timeSlots, availability]
  );

  // Merge live detected placement conflicts with historical resolved audit conflicts
  const allConflicts: ScheduleConflict[] = useMemo(() => {
    const live = detectAllConflicts(placements, schedulingCtx).map((c) => ({
      ...c,
      isResolved: resolvedConflictIds.includes(c.id),
    }));

    const historicalResolved = CONFLICTS.filter((c) => c.isResolved).map((c) => ({
      ...c,
      isResolved: !resolvedConflictIds.includes(`reopen-${c.id}`),
    }));

    const merged = [...live, ...historicalResolved];
    if (currentUser.role === 'DEAN' && currentUser.facultyId) {
      return merged.filter((c) => {
        const tt = timetables.find((t) => t.id === c.timetableId);
        return tt?.facultyId === currentUser.facultyId;
      });
    }
    return merged;
  }, [placements, schedulingCtx, resolvedConflictIds, currentUser, timetables]);

  const counts = useMemo(() => {
    const unresolved = allConflicts.filter((c) => !c.isResolved);
    return {
      unresolved: unresolved.length,
      errors: unresolved.filter((c) => c.severity === 'ERROR').length,
      warnings: unresolved.filter((c) => c.severity === 'WARNING').length,
      resolved: allConflicts.filter((c) => c.isResolved).length,
    };
  }, [allConflicts]);

  const typeCounts = useMemo(() => {
    const map: Record<ConflictType, number> = {
      LECTURER_DOUBLE_BOOKING: 0,
      ROOM_DOUBLE_BOOKING: 0,
      CLASS_OVERLAP: 0,
      BATCH_OVERLAP: 0,
      WRONG_ROOM_TYPE: 0,
      WRONG_CAMPUS: 0,
      LECTURER_UNAVAILABLE: 0,
    };
    for (const c of allConflicts) {
      if (!c.isResolved) {
        map[c.type] += 1;
      }
    }
    return map;
  }, [allConflicts]);

  const filteredConflicts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allConflicts.filter((c) => {
      if (timetableFilter !== 'ALL' && c.timetableId !== timetableFilter) return false;
      if (typeFilter !== 'ALL' && c.type !== typeFilter) return false;
      if (severityFilter !== 'ALL' && c.severity !== severityFilter) return false;
      if (statusFilter === 'UNRESOLVED' && c.isResolved) return false;
      if (statusFilter === 'RESOLVED' && !c.isResolved) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.affectedEntities.some((e) => e.toLowerCase().includes(q))
      );
    });
  }, [allConflicts, search, timetableFilter, typeFilter, severityFilter, statusFilter]);

  const handleAutoResolve = (conflict: ScheduleConflict) => {
    if (!conflict.placementId) {
      resolveConflict(conflict.id);
      setScanMessage(`Marked "${conflict.title}" as resolved.`);
      return;
    }

    const result = tryAutoResolvePlacement(
      conflict.placementId,
      placements,
      schedulingCtx
    );
    if (result) {
      setPlacements(result.updated);
      setScanMessage(result.summary);
    } else {
      setScanMessage(
        'No automatic free slot found on this shift. Open in Timetable Editor to reassign lecturer or room manually.'
      );
    }
  };

  const handleRescan = () => {
    const fresh = detectAllConflicts(placements, schedulingCtx);
    const activeCount = fresh.filter((c) => !resolvedConflictIds.includes(c.id)).length;
    setScanMessage(
      activeCount === 0
        ? 'Audit complete: 0 unresolved conflicts remain across all timetables.'
        : `Audit complete: ${activeCount} active conflict${
            activeCount > 1 ? 's' : ''
          } detected across scheduled placements.`
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Conflict Center"
        description="Audit lecturer double bookings, room overlaps, campus or room-type mismatches, and unavailable teaching windows."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleRescan}
              className="h-9 bg-white"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Re-scan Schedules</span>
            </Button>
            <Button
              type="button"
              onClick={() => navigate('/timetable/editor')}
              className="h-9 bg-[#2E3192] text-white hover:bg-[#2E3192]/90"
            >
              <span>Open Timetable Editor</span>
              <ArrowUpRight className="h-4 w-4" />
            </Button>
          </div>
        }
      />

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
          <p className="text-xs text-slate-500">Unresolved Issues</p>
          <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
            {counts.unresolved}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
          <p className="text-xs text-slate-500">Critical Errors</p>
          <p className="mt-1 text-2xl font-bold text-red-600 tabular-nums">
            {counts.errors}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
          <p className="text-xs text-slate-500">Warnings</p>
          <p className="mt-1 text-2xl font-bold text-amber-600 tabular-nums">
            {counts.warnings}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
          <p className="text-xs text-slate-500">Resolved / Cleared</p>
          <p className="mt-1 text-2xl font-bold text-emerald-700 tabular-nums">
            {counts.resolved}
          </p>
        </div>
      </div>

      {/* Category Quick Filter Strip (All 7 Conflict Types) */}
      <div className="rounded-xl border border-slate-200 bg-white p-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setTypeFilter('ALL')}
            className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
              typeFilter === 'ALL'
                ? 'border-[#2E3192] bg-[#2E3192] text-white'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            All Categories ({counts.unresolved})
          </button>
          {ALL_CONFLICT_TYPES.map((type) => {
            const active = typeFilter === type;
            return (
              <button
                key={type}
                type="button"
                onClick={() => setTypeFilter(type)}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors tabular-nums ${
                  active
                    ? 'border-[#2E3192] bg-[#2E3192]/10 text-[#2E3192]'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {CONFLICT_TYPE_LABELS[type]} ({typeCounts[type]})
              </button>
            );
          })}
        </div>
      </div>

      {scanMessage && (
        <div className="flex items-center justify-between rounded-lg border border-[#8FD3EA] bg-[#8FD3EA]/15 px-4 py-2.5 text-xs font-medium text-slate-800">
          <span>{scanMessage}</span>
          <button
            type="button"
            onClick={() => setScanMessage(null)}
            className="text-slate-500 hover:text-slate-900"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Search & Filter Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search course, lecturer, room, or description..."
          className="w-full lg:max-w-xs"
        />
        <div className="flex flex-wrap items-center gap-2.5">
          <FilterDropdown
            placeholder="All Timetables"
            value={timetableFilter}
            onValueChange={setTimetableFilter}
            options={[
              { value: 'ALL', label: 'All Timetables' },
              ...timetables.map((t) => ({ value: t.id, label: t.code })),
            ]}
          />
          <FilterDropdown
            placeholder="All Severities"
            value={severityFilter}
            onValueChange={setSeverityFilter}
            options={[
              { value: 'ALL', label: 'All Severities' },
              { value: 'ERROR', label: 'Errors Only' },
              { value: 'WARNING', label: 'Warnings Only' },
            ]}
          />
          <FilterDropdown
            placeholder="Status"
            value={statusFilter}
            onValueChange={setStatusFilter}
            options={[
              { value: 'UNRESOLVED', label: 'Unresolved' },
              { value: 'RESOLVED', label: 'Resolved' },
              { value: 'ALL', label: 'All Statuses' },
            ]}
          />
        </div>
      </div>

      {/* Conflicts Feed */}
      {filteredConflicts.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="No matching conflicts"
          description={
            statusFilter === 'UNRESOLVED'
              ? 'All schedules matching your filters are conflict-free.'
              : 'Try adjusting your category, severity, or search filters.'
          }
        />
      ) : (
        <div className="space-y-3">
          {filteredConflicts.map((conflict) => {
            const tt = timetables.find((t) => t.id === conflict.timetableId);
            const isError = conflict.severity === 'ERROR';
            return (
              <div
                key={conflict.id}
                className={`rounded-xl border bg-white p-4 sm:p-5 transition-colors ${
                  conflict.isResolved
                    ? 'border-slate-200 opacity-85'
                    : isError
                    ? 'border-red-200'
                    : 'border-amber-200'
                }`}
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="flex items-start gap-3 min-w-0">
                    {conflict.isResolved ? (
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                    ) : isError ? (
                      <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
                    ) : (
                      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                    )}

                    <div className="space-y-2 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center rounded px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${
                            conflict.isResolved
                              ? 'bg-emerald-50 text-emerald-700'
                              : isError
                              ? 'bg-red-50 text-red-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {conflict.isResolved ? 'Resolved' : conflict.severity}
                        </span>
                        <span className="text-xs font-medium text-slate-600">
                          {CONFLICT_TYPE_LABELS[conflict.type]}
                        </span>
                        {tt && (
                          <span className="font-mono text-xs text-[#2E3192]">
                            · {tt.code}
                          </span>
                        )}
                        <span className="font-mono text-xs text-slate-500 tabular-nums">
                          · {conflict.day} {conflict.timeSlotLabel}
                        </span>
                      </div>

                      <h3 className="text-sm font-semibold text-slate-900">
                        {conflict.title}
                      </h3>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {conflict.description}
                      </p>

                      <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-slate-700">
                        <span className="font-semibold text-slate-900">
                          Suggested fix:{' '}
                        </span>
                        {conflict.suggestedFix}
                      </div>

                      {conflict.affectedEntities.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                          <span className="font-medium text-slate-600">Affected:</span>
                          {conflict.affectedEntities.map((ent) => (
                            <span
                              key={ent}
                              className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-slate-700"
                            >
                              {ent}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Resolution Actions */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0 lg:flex-col lg:items-end">
                    {!conflict.isResolved ? (
                      <>
                        {conflict.placementId && (
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => handleAutoResolve(conflict)}
                            className="h-8 bg-[#2E3192] text-white hover:bg-[#2E3192]/90 text-xs"
                          >
                            <Wand2 className="h-3.5 w-3.5" />
                            <span>Auto-Resolve</span>
                          </Button>
                        )}
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => navigate('/timetable/editor')}
                          className="h-8 text-xs"
                        >
                          <span>Fix in Editor</span>
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => resolveConflict(conflict.id)}
                          className="h-8 text-xs text-slate-600"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Mark Resolved</span>
                        </Button>
                      </>
                    ) : (
                      resolvedConflictIds.includes(conflict.id) && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => reopenConflict(conflict.id)}
                          className="h-8 text-xs"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Reopen</span>
                        </Button>
                      )
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
