import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Wand2,
  Play,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Sparkles,
  ArrowUpRight,
  Clock,
} from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';
import { PageHeader } from '@/src/components/common';
import { DataTable, type DataTableColumn } from '@/src/components/tables/DataTable';
import { FormField } from '@/src/components/forms/FormField';
import { useAcademicStore } from '@/src/hooks/useAcademicStore';
import { useAppContext } from '@/src/hooks/useAuth';
import {
  detectAllConflicts,
  generateConflictFreePlacements,
} from '@/src/utils/scheduling';
import { formatShortDate } from '@/src/utils/formatters';
import type { GeneratorRun } from '@/src/types';

const generatorSchema = z.object({
  semesterId: z.string().min(1, 'Select semester'),
  campusId: z.string().min(1),
  facultyId: z.string().min(1),
  shiftId: z.string().min(1),
  respectLocked: z.boolean(),
  enforceRoomType: z.boolean(),
  enforceAvailability: z.boolean(),
  prioritizePreferred: z.boolean(),
  reoptimizeUnlocked: z.boolean(),
});

type GeneratorFormValues = z.infer<typeof generatorSchema>;

const PROGRESS_STAGES = [
  { pct: 25, label: 'Loading semester sessions and locked placements...' },
  { pct: 55, label: 'Checking campus classrooms and lecturer availability...' },
  { pct: 82, label: 'Assigning conflict-free slots across shifts...' },
  { pct: 100, label: 'Finalizing conflict audit and optimization report...' },
];

export function GeneratorPage() {
  const navigate = useNavigate();
  const { currentUser, currentSemesterId } = useAppContext();
  const {
    semesters,
    campuses,
    faculties,
    shifts,
    sessions,
    placements,
    setPlacements,
    courses,
    lecturers,
    rooms,
    roomTypes,
    classes,
    timetables,
    timeSlots,
    availability,
    generatorRuns,
    setGeneratorRuns,
  } = useAcademicStore();

  const [isGenerating, setIsGenerating] = useState(false);
  const [stageIndex, setStageIndex] = useState(0);
  const [latestRun, setLatestRun] = useState<GeneratorRun | null>(
    generatorRuns[0] ?? null
  );

  const form = useForm<GeneratorFormValues>({
    resolver: zodResolver(generatorSchema),
    defaultValues: {
      semesterId: currentSemesterId || semesters[0]?.id || '',
      campusId: 'ALL',
      facultyId: 'ALL',
      shiftId: 'ALL',
      respectLocked: true,
      enforceRoomType: true,
      enforceAvailability: true,
      prioritizePreferred: true,
      reoptimizeUnlocked: false,
    },
  });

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

  const watchedValues = form.watch();
  const previewSessionsCount = useMemo(() => {
    return sessions.filter((sess) => {
      if (sess.semesterId !== watchedValues.semesterId) return false;
      if (watchedValues.campusId !== 'ALL' && sess.campusId !== watchedValues.campusId) {
        return false;
      }
      if (watchedValues.shiftId !== 'ALL' && sess.shiftId !== watchedValues.shiftId) {
        return false;
      }
      if (watchedValues.facultyId !== 'ALL') {
        const sessClasses = classes.filter((c) => sess.classIds.includes(c.id));
        if (!sessClasses.some((c) => c.facultyId === watchedValues.facultyId)) {
          return false;
        }
      }
      return true;
    }).length;
  }, [sessions, watchedValues, classes]);

  const handleRunGenerator = form.handleSubmit((values) => {
    setIsGenerating(true);
    setStageIndex(0);

    let step = 0;
    const interval = window.setInterval(() => {
      step += 1;
      if (step < PROGRESS_STAGES.length) {
        setStageIndex(step);
      } else {
        window.clearInterval(interval);

        const result = generateConflictFreePlacements(
          placements,
          sessions,
          schedulingCtx,
          values
        );

        setPlacements(result.nextPlacements);
        const remainingConflicts = detectAllConflicts(
          result.nextPlacements,
          schedulingCtx
        ).length;

        const run: GeneratorRun = {
          id: `run-${Date.now()}`,
          runCode: `GEN-2627-${String(generatorRuns.length + 17).padStart(3, '0')}`,
          semesterId: values.semesterId,
          campusId: values.campusId,
          facultyId: values.facultyId,
          shiftId: values.shiftId,
          triggeredBy: currentUser.fullName,
          startedAt: new Date().toISOString(),
          durationSeconds: 1.6,
          sessionsProcessed: result.sessionsProcessed,
          placementsCreated: result.placementsCreated,
          lockedPreserved: result.lockedPreserved,
          remainingConflicts,
          optimizationScore:
            remainingConflicts === 0
              ? 97
              : Math.max(76, 95 - remainingConflicts * 3),
          status: remainingConflicts === 0 ? 'COMPLETED' : 'PARTIAL',
          notes:
            result.placementsCreated > 0
              ? `Placed ${result.placementsCreated} slot(s) (${result.preferredMatchedCount} in Lecturer Preferred windows) while preserving ${result.lockedPreserved} locked cards.`
              : `All ${result.sessionsProcessed} scoped session(s) already placed; verified ${result.lockedPreserved} locked cards.`,
        };

        setGeneratorRuns((prev) => [run, ...prev]);
        setLatestRun(run);
        setIsGenerating(false);
      }
    }, 350);
  });

  const historyColumns: DataTableColumn<GeneratorRun>[] = [
    {
      key: 'runCode',
      header: 'Run ID',
      render: (row) => (
        <div className="space-y-0.5">
          <p className="font-mono text-xs font-semibold text-[#2E3192]">
            {row.runCode}
          </p>
          <p className="text-[11px] text-slate-500 tabular-nums">
            {formatShortDate(row.startedAt)}
          </p>
        </div>
      ),
    },
    {
      key: 'scope',
      header: 'Scope',
      render: (row) => {
        const cmp =
          row.campusId === 'ALL'
            ? 'All Campuses'
            : campuses.find((c) => c.id === row.campusId)?.code ?? row.campusId;
        const fac =
          row.facultyId === 'ALL'
            ? 'All Faculties'
            : faculties.find((f) => f.id === row.facultyId)?.code ?? row.facultyId;
        const shf =
          row.shiftId === 'ALL'
            ? 'All Shifts'
            : shifts.find((s) => s.id === row.shiftId)?.name ?? row.shiftId;
        return (
          <div className="space-y-0.5">
            <p className="text-xs font-medium text-slate-900">
              {cmp} · {fac}
            </p>
            <p className="text-[11px] text-slate-500">{shf}</p>
          </div>
        );
      },
    },
    {
      key: 'placements',
      header: 'Placements',
      align: 'right',
      render: (row) => (
        <div className="space-y-0.5 tabular-nums">
          <p className="text-xs font-semibold text-slate-900">
            +{row.placementsCreated} placed
          </p>
          <p className="text-[11px] text-slate-500">
            {row.lockedPreserved} locked kept
          </p>
        </div>
      ),
    },
    {
      key: 'score',
      header: 'Score & Conflicts',
      align: 'right',
      render: (row) => (
        <div className="space-y-0.5 tabular-nums">
          <p className="text-xs font-semibold text-slate-900">
            {row.optimizationScore}% fit
          </p>
          <p
            className={`text-[11px] font-medium ${
              row.remainingConflicts === 0 ? 'text-emerald-700' : 'text-amber-700'
            }`}
          >
            {row.remainingConflicts} conflict{row.remainingConflicts === 1 ? '' : 's'}
          </p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <span
          className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold ${
            row.status === 'COMPLETED'
              ? 'bg-emerald-50 text-emerald-700'
              : 'bg-amber-50 text-amber-700'
          }`}
        >
          {row.status === 'COMPLETED' ? (
            <CheckCircle2 className="h-3 w-3" />
          ) : (
            <AlertTriangle className="h-3 w-3" />
          )}
          {row.status}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Review',
      className: 'text-right',
      render: () => (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => navigate('/timetable/editor')}
          className="h-7 text-xs"
        >
          <span>Inspect Grid</span>
          <ArrowUpRight className="h-3 w-3" />
        </Button>
      ),
    },
  ];

  const currentStage = PROGRESS_STAGES[stageIndex] ?? PROGRESS_STAGES[0];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Automatic Timetable Generator"
        description="Configure scheduling scope and constraints to generate conflict-free placements while preserving locked timetable cards."
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Configuration Panel */}
        <form
          onSubmit={handleRunGenerator}
          className="xl:col-span-7 rounded-xl border border-slate-200 bg-white p-5 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Generation Scope & Constraints
              </h2>
              <p className="text-xs text-slate-500">
                Matching sessions in scope:{' '}
                <strong className="text-slate-900 tabular-nums">
                  {previewSessionsCount}
                </strong>{' '}
                configured class session(s)
              </p>
            </div>
            <Wand2 className="h-5 w-5 text-[#2E3192]" />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              label="Academic Semester"
              required
              error={form.formState.errors.semesterId?.message}
            >
              <Controller
                control={form.control}
                name="semesterId"
                render={({ field }) => {
                  const sem = semesters.find((s) => s.id === field.value);
                  return (
                    <Select
                      value={field.value}
                      onValueChange={(v) => v !== null && field.onChange(v)}
                    >
                      <SelectTrigger className="w-full h-9">
                        <SelectValue>{sem?.name ?? 'Select semester'}</SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {semesters.map((s) => (
                          <SelectItem key={s.id} value={s.id}>
                            {s.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  );
                }}
              />
            </FormField>

            <FormField label="Campus Scope">
              <Controller
                control={form.control}
                name="campusId"
                render={({ field }) => {
                  const label =
                    field.value === 'ALL'
                      ? 'All Western University Campuses'
                      : campuses.find((c) => c.id === field.value)?.name ?? field.value;
                  return (
                    <Select
                      value={field.value}
                      onValueChange={(v) => v !== null && field.onChange(v)}
                    >
                      <SelectTrigger className="w-full h-9">
                        <SelectValue>{label}</SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ALL">All Western University Campuses</SelectItem>
                        {campuses.map((c) => (
                          <SelectItem key={c.id} value={c.id}>
                            {c.code} · {c.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  );
                }}
              />
            </FormField>

            <FormField label="Faculty Scope">
              <Controller
                control={form.control}
                name="facultyId"
                render={({ field }) => {
                  const label =
                    field.value === 'ALL'
                      ? 'All Faculties'
                      : faculties.find((f) => f.id === field.value)?.name ?? field.value;
                  return (
                    <Select
                      value={field.value}
                      onValueChange={(v) => v !== null && field.onChange(v)}
                    >
                      <SelectTrigger className="w-full h-9">
                        <SelectValue>{label}</SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ALL">All Faculties</SelectItem>
                        {faculties.map((f) => (
                          <SelectItem key={f.id} value={f.id}>
                            {f.code} · {f.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  );
                }}
              />
            </FormField>

            <FormField label="Shift Scope">
              <Controller
                control={form.control}
                name="shiftId"
                render={({ field }) => {
                  const label =
                    field.value === 'ALL'
                      ? 'All Shifts'
                      : shifts.find((s) => s.id === field.value)?.name ?? field.value;
                  return (
                    <Select
                      value={field.value}
                      onValueChange={(v) => v !== null && field.onChange(v)}
                    >
                      <SelectTrigger className="w-full h-9">
                        <SelectValue>{label}</SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ALL">All Shifts</SelectItem>
                        {shifts.map((s) => (
                          <SelectItem key={s.id} value={s.id}>
                            {s.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  );
                }}
              />
            </FormField>
          </div>

          {/* Constraint Toggles */}
          <div className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Scheduling Rules & Optimization
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <label className="flex items-start gap-2.5 rounded-lg border border-slate-200 p-3 text-xs cursor-pointer hover:bg-slate-50">
                <input
                  type="checkbox"
                  checked={watchedValues.respectLocked}
                  onChange={(e) => form.setValue('respectLocked', e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#2E3192]"
                />
                <div>
                  <p className="font-semibold text-slate-900">
                    Respect Locked Placements
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Keep manually locked schedule cards fixed
                  </p>
                </div>
              </label>

              <label className="flex items-start gap-2.5 rounded-lg border border-slate-200 p-3 text-xs cursor-pointer hover:bg-slate-50">
                <input
                  type="checkbox"
                  checked={watchedValues.enforceRoomType}
                  onChange={(e) => form.setValue('enforceRoomType', e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#2E3192]"
                />
                <div>
                  <p className="font-semibold text-slate-900">
                    Enforce Room Type Match
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Match Computer Labs &amp; Simple Rooms
                  </p>
                </div>
              </label>

              <label className="flex items-start gap-2.5 rounded-lg border border-slate-200 p-3 text-xs cursor-pointer hover:bg-slate-50">
                <input
                  type="checkbox"
                  checked={watchedValues.enforceAvailability}
                  onChange={(e) =>
                    form.setValue('enforceAvailability', e.target.checked)
                  }
                  className="mt-0.5 h-4 w-4 accent-[#2E3192]"
                />
                <div>
                  <p className="font-semibold text-slate-900">
                    Block Unavailable Slots
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Skip lecturer Unavailable windows
                  </p>
                </div>
              </label>

              <label className="flex items-start gap-2.5 rounded-lg border border-slate-200 p-3 text-xs cursor-pointer hover:bg-slate-50">
                <input
                  type="checkbox"
                  checked={watchedValues.prioritizePreferred}
                  onChange={(e) =>
                    form.setValue('prioritizePreferred', e.target.checked)
                  }
                  className="mt-0.5 h-4 w-4 accent-[#2E3192]"
                />
                <div>
                  <p className="font-semibold text-slate-900">
                    Prioritize Preferred Windows
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Favor lecturer Preferred time slots
                  </p>
                </div>
              </label>

              <label className="sm:col-span-2 flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs cursor-pointer hover:bg-slate-50">
                <input
                  type="checkbox"
                  checked={watchedValues.reoptimizeUnlocked}
                  onChange={(e) =>
                    form.setValue('reoptimizeUnlocked', e.target.checked)
                  }
                  className="mt-0.5 h-4 w-4 accent-[#2E3192]"
                />
                <div>
                  <p className="font-semibold text-slate-900">
                    Re-optimize Unlocked Placements by Lecturer Availability
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Clear and re-place existing unlocked cards into the best Preferred lecturer time slots (locked cards stay fixed)
                  </p>
                </div>
              </label>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 pt-4">
            <p className="text-xs text-slate-500">
              Engine checks lecturer, room, class, and campus rules before placing.
            </p>
            <Button
              type="submit"
              disabled={isGenerating}
              className="h-9 bg-[#2E3192] text-white hover:bg-[#2E3192]/90"
            >
              <Play className="h-4 w-4" />
              <span>{isGenerating ? 'Generating...' : 'Run Automatic Generator'}</span>
            </Button>
          </div>
        </form>

        {/* Live Progress & Latest Output Card */}
        <div className="xl:col-span-5 rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Engine Status & Last Run
                </h2>
                <p className="text-xs text-slate-500">
                  Real-time placement simulation output
                </p>
              </div>
              <Sparkles className="h-5 w-5 text-[#2E3192]" />
            </div>

            {isGenerating ? (
              <div className="space-y-3 py-4">
                <div className="flex items-center justify-between text-xs font-medium text-slate-700">
                  <span>{currentStage.label}</span>
                  <span className="tabular-nums font-semibold text-[#2E3192]">
                    {currentStage.pct}%
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full bg-[#2E3192] transition-all duration-300"
                    style={{ width: `${currentStage.pct}%` }}
                  />
                </div>
                <p className="text-xs text-slate-500">
                  Evaluating {previewSessionsCount} class sessions against campus room capacities...
                </p>
              </div>
            ) : latestRun ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm font-bold text-[#2E3192]">
                    {latestRun.runCode}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-semibold ${
                      latestRun.status === 'COMPLETED'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {latestRun.status === 'COMPLETED' ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : (
                      <AlertTriangle className="h-3.5 w-3.5" />
                    )}
                    {latestRun.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                    <p className="text-[11px] text-slate-500">New Slots Placed</p>
                    <p className="mt-0.5 text-lg font-bold text-slate-900 tabular-nums">
                      +{latestRun.placementsCreated}
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                    <p className="text-[11px] text-slate-500">Optimization Fit</p>
                    <p className="mt-0.5 text-lg font-bold text-[#2E3192] tabular-nums">
                      {latestRun.optimizationScore}%
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                    <p className="text-[11px] text-slate-500 flex items-center gap-1">
                      <Lock className="h-3 w-3" />
                      Locked Kept
                    </p>
                    <p className="mt-0.5 text-lg font-bold text-slate-900 tabular-nums">
                      {latestRun.lockedPreserved}
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                    <p className="text-[11px] text-slate-500">Active Conflicts</p>
                    <p
                      className={`mt-0.5 text-lg font-bold tabular-nums ${
                        latestRun.remainingConflicts === 0
                          ? 'text-emerald-700'
                          : 'text-amber-600'
                      }`}
                    >
                      {latestRun.remainingConflicts}
                    </p>
                  </div>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">
                  {latestRun.notes}
                </p>

                <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  <Clock className="h-3.5 w-3.5" />
                  <span className="tabular-nums">
                    Completed in {latestRun.durationSeconds}s · {latestRun.triggeredBy}
                  </span>
                </div>
              </div>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => navigate('/timetable/editor')}
              className="flex-1 h-9 text-xs"
            >
              <span>Inspect in Editor</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => navigate('/conflicts')}
              className="flex-1 h-9 text-xs"
            >
              <span>Open Conflict Center</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </div>

      {/* Generation History Table */}
      <div className="space-y-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Generation Run History
          </h2>
          <p className="text-xs text-slate-500">
            Recent automatic timetable generation runs across Western University campuses
          </p>
        </div>

        <DataTable
          data={generatorRuns}
          columns={historyColumns}
          keyExtractor={(row) => row.id}
          pageSize={6}
        />
      </div>
    </div>
  );
}
