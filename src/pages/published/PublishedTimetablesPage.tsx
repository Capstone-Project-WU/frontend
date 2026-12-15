import { useMemo, useRef, useState } from 'react';
import {
  Printer,
  FileCheck2,
  Building2,
  CalendarDays,
  Upload,
  X,
  ImagePlus,
} from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';
import {
  PageHeader,
  FilterDropdown,
  StatusBadge,
  EmptyState,
} from '@/src/components/common';
import { useAppContext } from '@/src/hooks/useAuth';
import { useAcademicStore } from '@/src/hooks/useAcademicStore';
import { formatShortDate } from '@/src/utils/formatters';
import type { DayOfWeek } from '@/src/types';

const WEEKDAY_DAYS: { key: DayOfWeek; label: string }[] = [
  { key: 'MON', label: 'Monday' },
  { key: 'TUE', label: 'Tuesday' },
  { key: 'WED', label: 'Wednesday' },
  { key: 'THU', label: 'Thursday' },
  { key: 'FRI', label: 'Friday' },
];

const WEEKEND_DAYS: { key: DayOfWeek; label: string }[] = [
  { key: 'SAT', label: 'Saturday' },
  { key: 'SUN', label: 'Sunday' },
];

const SCHEDULE_GROUPS = [
  { key: 'WEEKDAY', title: 'Weekday Schedule', days: WEEKDAY_DAYS },
  { key: 'WEEKEND', title: 'Weekend Schedule', days: WEEKEND_DAYS },
] as const;

export function PublishedTimetablesPage() {
  const { currentUser } = useAppContext();
  const {
    timetables,
    placements,
    campuses,
    faculties,
    majors,
    batches,
    shifts,
    semesters,
    academicYears,
    timeSlots,
    courses,
    lecturers,
    rooms,
    classes,
    signatories,
    setSignatories,
  } = useAcademicStore();

  const apdoInputRef = useRef<HTMLInputElement | null>(null);
  const deanInputRef = useRef<HTMLInputElement | null>(null);
  const [signatureError, setSignatureError] = useState<string | null>(null);

  const [campusFilter, setCampusFilter] = useState('ALL');
  const [facultyFilter, setFacultyFilter] = useState('ALL');
  const [semesterFilter, setSemesterFilter] = useState('ALL');
  const [classFilter, setClassFilter] = useState<'ALL' | 'A' | 'B'>('ALL');
  const [scheduleFilter, setScheduleFilter] = useState<'ALL' | 'WEEKDAY' | 'WEEKEND'>('ALL');

  const publishedTimetables = useMemo(() => {
    return timetables.filter((tt) => {
      if (tt.status !== 'PUBLISHED') return false;
      if (campusFilter !== 'ALL' && tt.campusId !== campusFilter) return false;
      if (facultyFilter !== 'ALL' && tt.facultyId !== facultyFilter) return false;
      if (semesterFilter !== 'ALL' && tt.semesterId !== semesterFilter) return false;
      return true;
    });
  }, [timetables, campusFilter, facultyFilter, semesterFilter]);

  const [selectedId, setSelectedId] = useState<string>(
    publishedTimetables[0]?.id ?? ''
  );

  const activeTimetable = useMemo(
    () =>
      publishedTimetables.find((t) => t.id === selectedId) ??
      publishedTimetables[0] ??
      null,
    [publishedTimetables, selectedId]
  );

  const activePlacements = useMemo(() => {
    if (!activeTimetable) return [];
    return placements.filter((p) => p.timetableId === activeTimetable.id);
  }, [activeTimetable, placements]);

  const visibleSlots = useMemo(() => {
    if (!activeTimetable) return timeSlots;
    const shiftSlots = timeSlots.filter((s) => s.shiftId === activeTimetable.shiftId);
    const usedIds = new Set(activePlacements.map((p) => p.timeSlotId));
    const extras = timeSlots.filter(
      (s) => s.shiftId !== activeTimetable.shiftId && usedIds.has(s.id)
    );
    return [...shiftSlots, ...extras].sort((a, b) => a.order - b.order);
  }, [activeTimetable, timeSlots, activePlacements]);

  const activeCampus = campuses.find((c) => c.id === activeTimetable?.campusId);
  const activeFaculty = faculties.find((f) => f.id === activeTimetable?.facultyId);
  const activeMajor = majors.find((m) => m.id === activeTimetable?.majorId);
  const activeBatch = batches.find((b) => b.id === activeTimetable?.batchId);
  const activeShift = shifts.find((s) => s.id === activeTimetable?.shiftId);
  const activeSemester = semesters.find((s) => s.id === activeTimetable?.semesterId);
  const activeYear = academicYears.find(
    (y) => y.id === activeTimetable?.academicYearId
  );

  const canSignApdo = currentUser.role === 'SUPER_ADMIN';
  const canSignDean =
    currentUser.role === 'SUPER_ADMIN' ||
    (currentUser.role === 'DEAN' &&
      (!currentUser.facultyId ||
        !activeTimetable ||
        currentUser.facultyId === activeTimetable.facultyId));

  const deanSignatureUrl = activeTimetable
    ? signatories.deanSignatureUrlsByFaculty?.[activeTimetable.facultyId] ||
      signatories.deanSignatureUrl
    : signatories.deanSignatureUrl;

  const handleSignatureUpload = (
    role: 'APDO' | 'DEAN',
    file: File | undefined
  ) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setSignatureError('Please select a valid image file (PNG, JPG, WEBP, or SVG).');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setSignatureError('Signature image must be 2 MB or smaller.');
      return;
    }
    setSignatureError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      if (role === 'APDO') {
        setSignatories((prev) => ({ ...prev, apdoSignatureUrl: dataUrl }));
      } else if (activeTimetable) {
        setSignatories((prev) => ({
          ...prev,
          deanSignatureUrlsByFaculty: {
            ...(prev.deanSignatureUrlsByFaculty ?? {}),
            [activeTimetable.facultyId]: dataUrl,
          },
        }));
      } else {
        setSignatories((prev) => ({ ...prev, deanSignatureUrl: dataUrl }));
      }
    };
    reader.readAsDataURL(file);
  };

  const clearSignature = (role: 'APDO' | 'DEAN') => {
    setSignatureError(null);
    if (role === 'APDO') {
      setSignatories((prev) => ({ ...prev, apdoSignatureUrl: undefined }));
    } else if (activeTimetable) {
      setSignatories((prev) => {
        const nextMap = { ...(prev.deanSignatureUrlsByFaculty ?? {}) };
        delete nextMap[activeTimetable.facultyId];
        return {
          ...prev,
          deanSignatureUrlsByFaculty: nextMap,
          deanSignatureUrl:
            prev.deanSignatureUrlsByFaculty?.[activeTimetable.facultyId]
              ? prev.deanSignatureUrl
              : undefined,
        };
      });
    } else {
      setSignatories((prev) => ({ ...prev, deanSignatureUrl: undefined }));
    }
  };

  return (
    <div className="space-y-6">
      <div className="print:hidden">
        <PageHeader
          title="Published Timetables"
          description="Browse officially approved class timetables and generate print-ready Western University schedule documents."
          actions={
            <Button
              type="button"
              disabled={!activeTimetable}
              onClick={() => window.print()}
              className="h-9 bg-[#2E3192] text-white hover:bg-[#2E3192]/90"
            >
              <Printer className="h-4 w-4" />
              <span>Print Official Timetable</span>
            </Button>
          }
        />
      </div>

      {/* Filter & Selector Toolbar (Hidden on Print) */}
      <div className="print:hidden rounded-xl border border-slate-200 bg-white p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <FilterDropdown
              placeholder="All Campuses"
              value={campusFilter}
              onValueChange={setCampusFilter}
              options={[
                { value: 'ALL', label: 'All Campuses' },
                ...campuses.map((c) => ({ value: c.id, label: c.code })),
              ]}
            />
            <FilterDropdown
              placeholder="All Faculties"
              value={facultyFilter}
              onValueChange={setFacultyFilter}
              options={[
                { value: 'ALL', label: 'All Faculties' },
                ...faculties.map((f) => ({ value: f.id, label: f.code })),
              ]}
            />
            <FilterDropdown
              placeholder="All Semesters"
              value={semesterFilter}
              onValueChange={setSemesterFilter}
              options={[
                { value: 'ALL', label: 'All Semesters' },
                ...semesters.map((s) => ({ value: s.id, label: s.code })),
              ]}
            />
            <FilterDropdown
              placeholder="All Classes"
              value={classFilter}
              onValueChange={(value) =>
                setClassFilter(value === 'A' || value === 'B' ? value : 'ALL')
              }
              options={[
                { value: 'ALL', label: 'All Classes' },
                { value: 'A', label: 'Class A' },
                { value: 'B', label: 'Class B' },
              ]}
            />
            <FilterDropdown
              placeholder="All Schedules"
              value={scheduleFilter}
              onValueChange={(value) =>
                setScheduleFilter(
                  value === 'WEEKDAY' || value === 'WEEKEND' ? value : 'ALL'
                )
              }
              options={[
                { value: 'ALL', label: 'All Schedules' },
                { value: 'WEEKDAY', label: 'Weekday Schedule' },
                { value: 'WEEKEND', label: 'Weekend Schedule' },
              ]}
            />
          </div>

          {publishedTimetables.length > 0 && (
            <div className="flex items-center gap-2">
              <Select
                value={activeTimetable?.id ?? ''}
                onValueChange={(v) => v !== null && setSelectedId(v)}
              >
                <SelectTrigger className="h-9 min-w-[290px] bg-slate-50">
                  <SelectValue>
                    {activeTimetable
                      ? `${activeTimetable.code} · ${activeTimetable.title}`
                      : 'Select published timetable'}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {publishedTimetables.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.code} · {t.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>
      </div>

      {!activeTimetable ? (
        <EmptyState
          icon={FileCheck2}
          title="No published timetables match these filters"
          description="Approve and publish a timetable in Dean Review to display it here."
        />
      ) : (
        /* Official Printable University Timetable Document */
        <article className="published-timetable-print rounded-xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6 print:border-0 print:rounded-none print:p-0">
          {/* Official Institutional Header */}
          <header className="border-b-2 border-[#2E3192] pb-4 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3.5">
              <img
                src="/assets/aistudio/Picture1_e37dfec8.png"
                alt="Western University crest"
                className="h-14 w-14 shrink-0 object-contain"
              />
              <div className="space-y-0.5">
                <p className="text-xs font-semibold uppercase tracking-widest text-[#2E3192]">
                  {signatories.institutionName}
                </p>
                <h2 className="text-lg font-bold text-slate-900 leading-snug">
                  Official Class Timetable · {activeTimetable.title}
                </h2>
                <p className="text-xs text-slate-600">{signatories.officeName}</p>
              </div>
            </div>

            <div className="text-left sm:text-right space-y-1">
              <div className="print:hidden inline-flex items-center gap-2">
                <StatusBadge status={activeTimetable.status} />
              </div>
              <p className="font-mono text-xs font-semibold text-slate-800">
                Doc Ref: {activeTimetable.code}
              </p>
              <p className="text-xs text-slate-500 tabular-nums">
                Published:{' '}
                {activeTimetable.publishedAt
                  ? formatShortDate(activeTimetable.publishedAt)
                  : formatShortDate(activeTimetable.updatedAt)}
              </p>
            </div>
          </header>

          {/* Academic Metadata Strip */}
          <section className="grid grid-cols-2 gap-3 rounded-lg border border-slate-200 bg-slate-50/60 p-3.5 sm:grid-cols-4 text-xs">
            <div className="space-y-0.5">
              <p className="text-[11px] uppercase tracking-wider text-slate-400 flex items-center gap-1">
                <Building2 className="h-3 w-3" />
                Campus & Shift
              </p>
              <p className="font-semibold text-slate-900">
                {activeCampus?.name ?? '—'} · {activeShift?.name ?? '—'}
              </p>
            </div>
            <div className="space-y-0.5">
              <p className="text-[11px] uppercase tracking-wider text-slate-400">
                Faculty
              </p>
              <p className="font-semibold text-slate-900">
                {activeFaculty?.name ?? '—'}
              </p>
            </div>
            <div className="space-y-0.5">
              <p className="text-[11px] uppercase tracking-wider text-slate-400">
                Major & Batch
              </p>
              <p className="font-semibold text-slate-900">
                {activeMajor?.name ?? '—'} · Batch {activeBatch?.batchNumber ?? '—'} (Y
                {activeTimetable.yearLevel})
              </p>
            </div>
            <div className="space-y-0.5">
              <p className="text-[11px] uppercase tracking-wider text-slate-400 flex items-center gap-1">
                <CalendarDays className="h-3 w-3" />
                Academic Term
              </p>
              <p className="font-semibold text-slate-900">
                {activeYear?.name ?? '—'} · {activeSemester?.name ?? '—'}
              </p>
            </div>
          </section>

          {/* Official Weekly Schedule Matrices */}
          <div className="space-y-4">
            {SCHEDULE_GROUPS.filter(
              (group) => scheduleFilter === 'ALL' || group.key === scheduleFilter
            ).map(({ key, title, days }) => (
              <section key={key} className="overflow-x-auto rounded-lg border border-slate-300">
                <h3 className="bg-slate-100 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-slate-700">
                  {title}
                </h3>
                <table
                  className={`w-full ${days.length === 2 ? 'min-w-[420px]' : 'min-w-[780px]'} border-collapse text-xs`}
                >
                  <thead>
                    <tr className="bg-[#2E3192] text-white">
                      <th className="w-32 px-3 py-2.5 text-left font-semibold border-r border-white/20">
                        Time Slot
                      </th>
                      {days.map((d) => (
                        <th
                          key={d.key}
                          className="px-3 py-2.5 text-left font-semibold border-r last:border-r-0 border-white/20"
                        >
                          {d.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {visibleSlots.map((slot) => (
                      <tr key={slot.id}>
                        <td className="align-top px-3 py-3 bg-slate-50 font-mono font-semibold text-slate-800 border-r border-slate-200 tabular-nums whitespace-nowrap">
                          {slot.label}
                        </td>
                        {days.map((d) => {
                          const items = activePlacements.filter((p) => {
                            if (p.day !== d.key || p.timeSlotId !== slot.id) return false;
                            if (classFilter === 'ALL') return true;
                            return classes.some(
                              (classItem) =>
                                p.classIds.includes(classItem.id) &&
                                classItem.section === classFilter
                            );
                          });
                      return (
                        <td
                          key={`${slot.id}-${d.key}`}
                          className="align-top p-2.5 border-r last:border-r-0 border-slate-200 min-w-[130px]"
                        >
                          {items.length === 0 ? (
                            <span className="text-slate-300">—</span>
                          ) : (
                            <div className="space-y-2">
                              {items.map((p) => {
                                const crs = courses.find((c) => c.id === p.courseId);
                                const lec = lecturers.find((l) => l.id === p.lecturerId);
                                const rm = rooms.find((r) => r.id === p.roomId);
                                const clsCodes = classes
                                  .filter(
                                    (c) =>
                                      p.classIds.includes(c.id) &&
                                      (classFilter === 'ALL' || c.section === classFilter)
                                  )
                                  .map((c) => c.section)
                                  .join('+');

                                return (
                                  <div
                                    key={p.id}
                                    className="rounded border border-slate-200 bg-slate-50/70 p-2 space-y-0.5"
                                  >
                                    <div className="flex items-center justify-between gap-1">
                                      <span className="font-mono font-bold text-[#2E3192]">
                                        {crs?.code ?? p.courseId}
                                      </span>
                                      {clsCodes && (
                                        <span className="text-[10px] font-medium text-slate-500">
                                          Sec {clsCodes}
                                        </span>
                                      )}
                                    </div>
                                    <p className="font-medium text-slate-900 leading-snug">
                                      {crs?.title}
                                    </p>
                                    <p className="text-[11px] text-slate-600">
                                      {lec?.fullName}
                                    </p>
                                    <p className="font-mono text-[11px] font-semibold text-slate-700">
                                      Room: {rm?.code ?? p.roomId}
                                    </p>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </td>
                      );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            ))}
          </div>

          {signatureError && (
            <div className="print:hidden rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-700 flex items-center justify-between">
              <span>{signatureError}</span>
              <button
                type="button"
                onClick={() => setSignatureError(null)}
                className="font-medium hover:underline"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Official Signature Placeholders: Director of APDO & Dean of Faculty */}
          <footer className="pt-6 border-t border-slate-200">
            <div className="mx-auto grid max-w-3xl grid-cols-1 gap-8 sm:grid-cols-2 text-xs">
              {/* Signature 1: Director of APDO */}
              <div className="space-y-2 text-center">
                <p className="font-semibold text-slate-700">
                  {signatories.preparedByTitle}
                </p>

                <input
                  ref={apdoInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  className="hidden"
                  onChange={(e) => {
                    handleSignatureUpload('APDO', e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />

                <div
                  onClick={() => canSignApdo && apdoInputRef.current?.click()}
                  className={`h-24 rounded-md border px-3 flex flex-col items-center justify-center transition-colors print:border-0 print:border-b print:rounded-none print:border-slate-300 print:bg-transparent ${
                    signatories.apdoSignatureUrl
                      ? 'border-slate-200 bg-white'
                      : 'border-dashed border-slate-300 bg-slate-50/40'
                  } ${
                    canSignApdo
                      ? 'cursor-pointer hover:border-[#2E3192]/50 hover:bg-slate-50'
                      : ''
                  }`}
                >
                  {signatories.apdoSignatureUrl ? (
                    <img
                      src={signatories.apdoSignatureUrl}
                      alt="Director of APDO signature"
                      className="max-h-20 max-w-full object-contain"
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-1 text-[11px] text-slate-400">
                      {canSignApdo && (
                        <ImagePlus className="h-4 w-4 text-slate-400 print:hidden" />
                      )}
                      <span>Director of APDO Signature</span>
                    </div>
                  )}
                </div>

                <div className="space-y-0.5">
                  <p className="font-semibold text-slate-900">
                    {signatories.preparedByName}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {signatories.officeName}
                  </p>
                </div>

                {canSignApdo && (
                  <div className="print:hidden flex items-center justify-center gap-2 pt-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => apdoInputRef.current?.click()}
                      className="h-7 px-2.5 text-[11px] whitespace-nowrap"
                    >
                      <Upload className="h-3 w-3" />
                      <span>
                        {signatories.apdoSignatureUrl
                          ? 'Change Signature Picture'
                          : 'Sign by Picture'}
                      </span>
                    </Button>
                    {signatories.apdoSignatureUrl && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => clearSignature('APDO')}
                        className="h-7 px-2 text-[11px] text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                      >
                        <X className="h-3 w-3" />
                        <span>Remove</span>
                      </Button>
                    )}
                  </div>
                )}
              </div>

              {/* Signature 2: Dean of Faculty */}
              <div className="space-y-2 text-center">
                <p className="font-semibold text-slate-700">
                  {signatories.checkedByTitle}
                </p>

                <input
                  ref={deanInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  className="hidden"
                  onChange={(e) => {
                    handleSignatureUpload('DEAN', e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />

                <div
                  onClick={() => canSignDean && deanInputRef.current?.click()}
                  className={`h-24 rounded-md border px-3 flex flex-col items-center justify-center transition-colors print:border-0 print:border-b print:rounded-none print:border-slate-300 print:bg-transparent ${
                    deanSignatureUrl
                      ? 'border-slate-200 bg-white'
                      : 'border-dashed border-slate-300 bg-slate-50/40'
                  } ${
                    canSignDean
                      ? 'cursor-pointer hover:border-[#2E3192]/50 hover:bg-slate-50'
                      : ''
                  }`}
                >
                  {deanSignatureUrl ? (
                    <img
                      src={deanSignatureUrl}
                      alt="Dean of Faculty signature"
                      className="max-h-20 max-w-full object-contain"
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-1 text-[11px] text-slate-400">
                      {canSignDean && (
                        <ImagePlus className="h-4 w-4 text-slate-400 print:hidden" />
                      )}
                      <span>Dean of Faculty Signature</span>
                    </div>
                  )}
                </div>

                <div className="space-y-0.5">
                  <p className="font-semibold text-slate-900">
                    {activeFaculty?.deanName ?? signatories.checkedByName}
                  </p>
                  {activeFaculty && (
                    <p className="text-[11px] text-slate-500">
                      {activeFaculty.name}
                    </p>
                  )}
                </div>

                {canSignDean ? (
                  <div className="print:hidden flex items-center justify-center gap-2 pt-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => deanInputRef.current?.click()}
                      className="h-7 px-2.5 text-[11px] whitespace-nowrap"
                    >
                      <Upload className="h-3 w-3" />
                      <span>
                        {deanSignatureUrl
                          ? 'Change Signature Picture'
                          : 'Sign by Picture'}
                      </span>
                    </Button>
                    {deanSignatureUrl && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => clearSignature('DEAN')}
                        className="h-7 px-2 text-[11px] text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                      >
                        <X className="h-3 w-3" />
                        <span>Remove</span>
                      </Button>
                    )}
                  </div>
                ) : (
                  <p className="print:hidden text-[11px] text-slate-400 pt-1">
                    Signed by {activeFaculty?.name ?? 'Faculty'} Dean
                  </p>
                )}
              </div>
            </div>
          </footer>
        </article>
      )}
    </div>
  );
}
