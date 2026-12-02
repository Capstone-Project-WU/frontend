import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Plus,
  Pencil,
  Trash2,
  Users,
  AlertCircle,
  CheckCircle2,
  CalendarClock,
} from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/src/components/ui/dialog';
import {
  PageHeader,
  SearchInput,
  FilterDropdown,
  ConfirmDialog,
} from '@/src/components/common';
import { DataTable, type DataTableColumn } from '@/src/components/tables/DataTable';
import { FormField } from '@/src/components/forms/FormField';
import { useAcademicStore } from '@/src/hooks/useAcademicStore';
import { useAppContext } from '@/src/hooks/useAuth';
import {
  getLecturerPreferredCount,
  getRoomTypeLabel,
} from '@/src/utils/scheduling';
import type { ClassSession } from '@/src/types';

const sessionSchema = z.object({
  semesterId: z.string().min(1, 'Select a semester'),
  courseId: z.string().min(1, 'Select a course'),
  lecturerId: z.string().min(1, 'Assign a lecturer'),
  campusId: z.string().min(1, 'Select a campus'),
  shiftId: z.string().min(1, 'Select a shift'),
  classIds: z.array(z.string()).min(1, 'Select at least one class section'),
  meetingsPerWeek: z.number().int().min(1, 'Min 1 meeting').max(6, 'Max 6 meetings'),
  slotsPerMeeting: z.number().int().min(1, 'Min 1 slot').max(3, 'Max 3 slots'),
  preferredRoomId: z.string().optional(),
});

type SessionFormValues = z.infer<typeof sessionSchema>;

export function SessionSetupPage() {
  const {
    sessions,
    setSessions,
    semesters,
    courses,
    lecturers,
    campuses,
    shifts,
    classes,
    rooms,
    roomTypes,
    placements,
    timeSlots,
    availability,
  } = useAcademicStore();
  const { currentUser, currentSemesterId } = useAppContext();

  const [search, setSearch] = useState('');
  const [semesterFilter, setSemesterFilter] = useState(currentSemesterId || 'ALL');
  const [campusFilter, setCampusFilter] = useState('ALL');
  const [shiftFilter, setShiftFilter] = useState('ALL');
  const [modeFilter, setModeFilter] = useState('ALL');

  const [formOpen, setFormOpen] = useState(false);
  const [editingSession, setEditingSession] = useState<ClassSession | null>(null);
  const [deletingSession, setDeletingSession] = useState<ClassSession | null>(null);
  const [showAllClasses, setShowAllClasses] = useState(false);

  const form = useForm<SessionFormValues>({
    resolver: zodResolver(sessionSchema),
    defaultValues: {
      semesterId: currentSemesterId || semesters[0]?.id || '',
      courseId: courses[0]?.id ?? '',
      lecturerId: lecturers[0]?.id ?? '',
      campusId: campuses[0]?.id ?? '',
      shiftId: shifts[0]?.id ?? '',
      classIds: [],
      meetingsPerWeek: 2,
      slotsPerMeeting: 1,
      preferredRoomId: 'NONE',
    },
  });

  const watchedCampusId = form.watch('campusId');
  const watchedShiftId = form.watch('shiftId');
  const watchedCourseId = form.watch('courseId');
  const watchedLecturerId = form.watch('lecturerId');
  const watchedSemesterId = form.watch('semesterId');
  const watchedClassIds = form.watch('classIds');
  const watchedRoomId = form.watch('preferredRoomId');

  const filteredSessions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sessions.filter((sess) => {
      if (semesterFilter !== 'ALL' && sess.semesterId !== semesterFilter) return false;
      if (campusFilter !== 'ALL' && sess.campusId !== campusFilter) return false;
      if (shiftFilter !== 'ALL' && sess.shiftId !== shiftFilter) return false;
      if (modeFilter === 'COMBINED' && !sess.isCombined) return false;
      if (modeFilter === 'SINGLE' && sess.isCombined) return false;

      if (currentUser.role === 'DEAN' && currentUser.facultyId) {
        const sessClasses = classes.filter((c) => sess.classIds.includes(c.id));
        if (
          sessClasses.length > 0 &&
          !sessClasses.some((c) => c.facultyId === currentUser.facultyId)
        ) {
          return false;
        }
      }

      if (!q) return true;
      const crs = courses.find((c) => c.id === sess.courseId);
      const lec = lecturers.find((l) => l.id === sess.lecturerId);
      const clsNames = classes
        .filter((c) => sess.classIds.includes(c.id))
        .map((c) => c.code.toLowerCase())
        .join(' ');
      return (
        crs?.code.toLowerCase().includes(q) ||
        crs?.title.toLowerCase().includes(q) ||
        lec?.fullName.toLowerCase().includes(q) ||
        clsNames.includes(q)
      );
    });
  }, [
    sessions,
    search,
    semesterFilter,
    campusFilter,
    shiftFilter,
    modeFilter,
    currentUser,
    classes,
    courses,
    lecturers,
  ]);

  const totalWeeklySlots = useMemo(
    () =>
      filteredSessions.reduce(
        (sum, s) => sum + s.meetingsPerWeek * s.slotsPerMeeting,
        0
      ),
    [filteredSessions]
  );

  const openCreate = () => {
    setEditingSession(null);
    setShowAllClasses(false);
    const defaultCampus = campuses[0]?.id ?? '';
    const defaultShift = shifts[0]?.id ?? '';
    const defaultShiftSlots = timeSlots.filter((s) => s.shiftId === defaultShift);
    const preferredLec = lecturers.find(
      (l) =>
        getLecturerPreferredCount(
          l.id,
          defaultCampus,
          defaultShiftSlots,
          availability
        ) > 0
    );
    const matchingClass = classes.find(
      (c) => c.campusId === defaultCampus && c.shiftId === defaultShift
    );
    form.reset({
      semesterId:
        semesterFilter !== 'ALL'
          ? semesterFilter
          : currentSemesterId || semesters[0]?.id || '',
      courseId: courses[0]?.id ?? '',
      lecturerId: preferredLec?.id ?? lecturers[0]?.id ?? '',
      campusId: defaultCampus,
      shiftId: defaultShift,
      classIds: matchingClass ? [matchingClass.id] : [],
      meetingsPerWeek: 2,
      slotsPerMeeting: 1,
      preferredRoomId: matchingClass?.defaultRoomId ?? 'NONE',
    });
    setFormOpen(true);
  };

  const openEdit = (sess: ClassSession) => {
    setEditingSession(sess);
    setShowAllClasses(false);
    form.reset({
      semesterId: sess.semesterId,
      courseId: sess.courseId,
      lecturerId: sess.lecturerId,
      campusId: sess.campusId,
      shiftId: sess.shiftId,
      classIds: sess.classIds,
      meetingsPerWeek: sess.meetingsPerWeek,
      slotsPerMeeting: sess.slotsPerMeeting,
      preferredRoomId: sess.preferredRoomId ?? 'NONE',
    });
    setFormOpen(true);
  };

  const duplicateConflictClassCodes = useMemo(() => {
    const conflicts: string[] = [];
    for (const cid of watchedClassIds) {
      const existing = sessions.find(
        (s) =>
          s.id !== editingSession?.id &&
          s.semesterId === watchedSemesterId &&
          s.courseId === watchedCourseId &&
          s.classIds.includes(cid)
      );
      if (existing) {
        const cls = classes.find((c) => c.id === cid);
        if (cls) conflicts.push(cls.code);
      }
    }
    return conflicts;
  }, [watchedClassIds, watchedSemesterId, watchedCourseId, sessions, editingSession, classes]);

  const watchedShiftSlots = useMemo(
    () => timeSlots.filter((s) => s.shiftId === watchedShiftId),
    [timeSlots, watchedShiftId]
  );

  const selectedLecturerPreferredCount = useMemo(
    () =>
      getLecturerPreferredCount(
        watchedLecturerId,
        watchedCampusId,
        watchedShiftSlots,
        availability
      ),
    [watchedLecturerId, watchedCampusId, watchedShiftSlots, availability]
  );

  const handleSubmit = form.handleSubmit((values) => {
    if (selectedLecturerPreferredCount === 0) {
      const lec = lecturers.find((l) => l.id === values.lecturerId);
      form.setError('lecturerId', {
        type: 'manual',
        message: `${lec?.fullName ?? 'Lecturer'} has not selected Preferred times for this campus & shift.`,
      });
      return;
    }

    if (duplicateConflictClassCodes.length > 0) {
      form.setError('classIds', {
        type: 'manual',
        message: `Course already assigned to ${duplicateConflictClassCodes.join(', ')} in this semester.`,
      });
      return;
    }

    const cleanRoomId =
      values.preferredRoomId && values.preferredRoomId !== 'NONE'
        ? values.preferredRoomId
        : undefined;

    const payload: Omit<ClassSession, 'id'> = {
      semesterId: values.semesterId,
      courseId: values.courseId,
      lecturerId: values.lecturerId,
      campusId: values.campusId,
      shiftId: values.shiftId,
      classIds: values.classIds,
      meetingsPerWeek: values.meetingsPerWeek,
      slotsPerMeeting: values.slotsPerMeeting,
      preferredRoomId: cleanRoomId,
      isCombined: values.classIds.length > 1,
    };

    if (editingSession) {
      setSessions((prev) =>
        prev.map((s) => (s.id === editingSession.id ? { ...s, ...payload } : s))
      );
    } else {
      setSessions((prev) => [
        {
          id: `sess-${Date.now()}`,
          ...payload,
        },
        ...prev,
      ]);
    }
    setFormOpen(false);
  });

  const handleDelete = () => {
    if (!deletingSession) return;
    setSessions((prev) => prev.filter((s) => s.id !== deletingSession.id));
    setDeletingSession(null);
  };

  const campusRooms = useMemo(
    () => rooms.filter((r) => r.campusId === watchedCampusId && r.isActive),
    [rooms, watchedCampusId]
  );

  const selectableClasses = useMemo(() => {
    if (showAllClasses) return classes;
    const filtered = classes.filter(
      (c) => c.campusId === watchedCampusId && c.shiftId === watchedShiftId
    );
    return filtered.length > 0 ? filtered : classes.filter((c) => c.campusId === watchedCampusId);
  }, [classes, watchedCampusId, watchedShiftId, showAllClasses]);

  const selectedCourse = courses.find((c) => c.id === watchedCourseId);
  const selectedLecturer = lecturers.find((l) => l.id === watchedLecturerId);
  const selectedRoom = rooms.find((r) => r.id === watchedRoomId);

  const columns: DataTableColumn<ClassSession>[] = [
    {
      key: 'course',
      header: 'Course',
      render: (row) => {
        const crs = courses.find((c) => c.id === row.courseId);
        return (
          <div className="space-y-0.5">
            <p className="font-mono text-xs font-semibold text-[#2E3192]">
              {crs?.code ?? row.courseId}
            </p>
            <p className="text-xs font-medium text-slate-900">
              {crs?.title ?? 'Unknown Course'}
            </p>
          </div>
        );
      },
    },
    {
      key: 'lecturer',
      header: 'Assigned Lecturer',
      render: (row) => {
        const lec = lecturers.find((l) => l.id === row.lecturerId);
        const onCampus = lec?.campusIds.includes(row.campusId);
        return (
          <div className="space-y-0.5">
            <p className="text-xs font-medium text-slate-900">
              {lec?.fullName ?? 'Unassigned'}
            </p>
            <p className="text-[11px] text-slate-500">
              {lec?.staffCode}
              {!onCampus && (
                <span className="ml-1.5 text-amber-600 font-medium">· Off-campus</span>
              )}
            </p>
          </div>
        );
      },
    },
    {
      key: 'classes',
      header: 'Target Classes',
      render: (row) => {
        const assigned = classes.filter((c) => row.classIds.includes(c.id));
        return (
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono text-xs font-medium text-slate-800">
                {assigned.map((c) => c.code).join(' + ') || '—'}
              </span>
              {row.isCombined && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#2E3192]">
                  <Users className="h-3 w-3" />
                  Combined
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-500 tabular-nums">
              {assigned.length} {assigned.length === 1 ? 'section' : 'sections'}
            </p>
          </div>
        );
      },
    },
    {
      key: 'campusShift',
      header: 'Campus & Shift',
      render: (row) => {
        const campus = campuses.find((c) => c.id === row.campusId);
        const shift = shifts.find((s) => s.id === row.shiftId);
        return (
          <div className="space-y-0.5">
            <p className="text-xs font-medium text-slate-800">
              {campus?.code ?? '—'} · {shift?.name ?? '—'}
            </p>
            <p className="text-[11px] text-slate-500">{campus?.name}</p>
          </div>
        );
      },
    },
    {
      key: 'cadence',
      header: 'Weekly Load',
      render: (row) => {
        const placedCount = placements.filter((p) => p.sessionId === row.id).length;
        return (
          <div className="space-y-0.5 tabular-nums">
            <p className="text-xs font-semibold text-slate-900">
              {row.meetingsPerWeek}×/wk · {row.slotsPerMeeting} slot
              {row.slotsPerMeeting > 1 ? 's' : ''}
            </p>
            <p className="text-[11px] text-slate-500">
              {placedCount}/{row.meetingsPerWeek} placed
            </p>
          </div>
        );
      },
    },
    {
      key: 'room',
      header: 'Preferred Room',
      render: (row) => {
        const room = rooms.find((r) => r.id === row.preferredRoomId);
        const crs = courses.find((c) => c.id === row.courseId);
        const mismatch =
          room && crs && room.roomType !== crs.requiredRoomType;
        return room ? (
          <div className="space-y-0.5">
            <p className="font-mono text-xs font-medium text-slate-900">
              {room.code}
            </p>
            <p className="text-[11px] text-slate-500 tabular-nums">
              {room.capacity} seats
              {mismatch && (
                <span className="ml-1 text-red-600 font-medium">· Type mismatch</span>
              )}
            </p>
          </div>
        ) : (
          <span className="text-xs text-slate-400">Any suitable room</span>
        );
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right w-24',
      render: (row) => (
        <div className="flex items-center justify-end gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => openEdit(row)}
            aria-label="Edit session"
            className="h-8 w-8 text-slate-500 hover:text-slate-900"
          >
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setDeletingSession(row)}
            aria-label="Delete session"
            className="h-8 w-8 text-slate-500 hover:text-red-600"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Class Session Setup"
        description="Configure teaching assignments, weekly meeting frequencies, target class sections, and preferred classrooms before scheduling."
        actions={
          <Button
            type="button"
            onClick={openCreate}
            className="h-9 bg-[#2E3192] text-white hover:bg-[#2E3192]/90"
          >
            <Plus className="h-4 w-4" />
            <span>New Class Session</span>
          </Button>
        }
      />

      {/* Summary Metrics Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
          <p className="text-xs text-slate-500">Configured Sessions</p>
          <p className="mt-1 text-xl font-bold text-slate-900 tabular-nums">
            {filteredSessions.length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
          <p className="text-xs text-slate-500">Weekly Teaching Slots</p>
          <p className="mt-1 text-xl font-bold text-[#2E3192] tabular-nums">
            {totalWeeklySlots}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
          <p className="text-xs text-slate-500">Combined Sessions</p>
          <p className="mt-1 text-xl font-bold text-slate-900 tabular-nums">
            {filteredSessions.filter((s) => s.isCombined).length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
          <p className="text-xs text-slate-500">Active Lecturers</p>
          <p className="mt-1 text-xl font-bold text-slate-900 tabular-nums">
            {new Set(filteredSessions.map((s) => s.lecturerId)).size}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search course code, lecturer, or class code..."
          className="w-full lg:max-w-xs"
        />
        <div className="flex flex-wrap items-center gap-2.5">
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
            placeholder="All Campuses"
            value={campusFilter}
            onValueChange={setCampusFilter}
            options={[
              { value: 'ALL', label: 'All Campuses' },
              ...campuses.map((c) => ({ value: c.id, label: c.code })),
            ]}
          />
          <FilterDropdown
            placeholder="All Shifts"
            value={shiftFilter}
            onValueChange={setShiftFilter}
            options={[
              { value: 'ALL', label: 'All Shifts' },
              ...shifts.map((s) => ({ value: s.id, label: s.name })),
            ]}
          />
          <FilterDropdown
            placeholder="All Modes"
            value={modeFilter}
            onValueChange={setModeFilter}
            options={[
              { value: 'ALL', label: 'All Modes' },
              { value: 'SINGLE', label: 'Single Class' },
              { value: 'COMBINED', label: 'Combined Classes' },
            ]}
          />
        </div>
      </div>

      <DataTable
        data={filteredSessions}
        columns={columns}
        keyExtractor={(row) => row.id}
        emptyTitle="No class sessions configured"
        emptyDescription="Create a class session to link a course, lecturer, shift, and target class sections."
        emptyAction={
          <Button
            type="button"
            size="sm"
            onClick={openCreate}
            className="bg-[#2E3192] text-white hover:bg-[#2E3192]/90"
          >
            <Plus className="h-4 w-4" />
            <span>Add First Session</span>
          </Button>
        }
      />

      {/* Create / Edit Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CalendarClock className="h-5 w-5 text-[#2E3192]" />
              <span>
                {editingSession ? 'Edit Class Session' : 'Setup New Class Session'}
              </span>
            </DialogTitle>
            <DialogDescription>
              Define teaching load, weekly cadence, target classes, and preferred room.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                label="Semester"
                required
                error={form.formState.errors.semesterId?.message}
              >
                <Controller
                  control={form.control}
                  name="semesterId"
                  render={({ field }) => {
                    const label =
                      semesters.find((s) => s.id === field.value)?.name ??
                      'Select semester';
                    return (
                      <Select
                        value={field.value}
                        onValueChange={(v) => v !== null && field.onChange(v)}
                      >
                        <SelectTrigger className="w-full h-9">
                          <SelectValue>{label}</SelectValue>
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

              <FormField
                label="Course"
                required
                error={form.formState.errors.courseId?.message}
              >
                <Controller
                  control={form.control}
                  name="courseId"
                  render={({ field }) => {
                    const crs = courses.find((c) => c.id === field.value);
                    const label = crs ? `${crs.code} · ${crs.title}` : 'Select course';
                    return (
                      <Select
                        value={field.value}
                        onValueChange={(v) => v !== null && field.onChange(v)}
                      >
                        <SelectTrigger className="w-full h-9">
                          <SelectValue>{label}</SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {courses.map((c) => (
                            <SelectItem key={c.id} value={c.id}>
                              {c.code} · {c.title}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    );
                  }}
                />
              </FormField>

              <FormField
                label="Campus"
                required
                error={form.formState.errors.campusId?.message}
              >
                <Controller
                  control={form.control}
                  name="campusId"
                  render={({ field }) => {
                    const label =
                      campuses.find((c) => c.id === field.value)?.name ??
                      'Select campus';
                    return (
                      <Select
                        value={field.value}
                        onValueChange={(v) => {
                          if (v === null) return;
                          field.onChange(v);
                          form.setValue('preferredRoomId', 'NONE');
                        }}
                      >
                        <SelectTrigger className="w-full h-9">
                          <SelectValue>{label}</SelectValue>
                        </SelectTrigger>
                        <SelectContent>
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

              <FormField
                label="Shift"
                required
                error={form.formState.errors.shiftId?.message}
              >
                <Controller
                  control={form.control}
                  name="shiftId"
                  render={({ field }) => {
                    const label =
                      shifts.find((s) => s.id === field.value)?.name ?? 'Select shift';
                    return (
                      <Select
                        value={field.value}
                        onValueChange={(v) => v !== null && field.onChange(v)}
                      >
                        <SelectTrigger className="w-full h-9">
                          <SelectValue>{label}</SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {shifts.map((s) => (
                            <SelectItem key={s.id} value={s.id}>
                              {s.name} ({s.startTime}–{s.endTime})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    );
                  }}
                />
              </FormField>

              <FormField
                label="Assigned Lecturer"
                required
                error={form.formState.errors.lecturerId?.message}
              >
                <Controller
                  control={form.control}
                  name="lecturerId"
                  render={({ field }) => {
                    const lec = lecturers.find((l) => l.id === field.value);
                    const label = lec ? lec.fullName : 'Select lecturer';
                    return (
                      <Select
                        value={field.value}
                        onValueChange={(v) => v !== null && field.onChange(v)}
                      >
                        <SelectTrigger className="w-full h-9">
                          <SelectValue>{label}</SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {lecturers.map((l) => {
                            const onCampus = l.campusIds.includes(watchedCampusId);
                            const prefCount = getLecturerPreferredCount(
                              l.id,
                              watchedCampusId,
                              watchedShiftSlots,
                              availability
                            );
                            return (
                              <SelectItem key={l.id} value={l.id}>
                                {l.fullName}{' '}
                                {prefCount > 0
                                  ? `(${prefCount} preferred)`
                                  : '(No preferred)'}{' '}
                                {onCampus ? '' : '· Off-campus'}
                              </SelectItem>
                            );
                          })}
                        </SelectContent>
                      </Select>
                    );
                  }}
                />
              </FormField>

              <FormField
                label="Preferred Classroom"
                error={form.formState.errors.preferredRoomId?.message}
              >
                <Controller
                  control={form.control}
                  name="preferredRoomId"
                  render={({ field }) => {
                    const room = campusRooms.find((r) => r.id === field.value);
                    const label =
                      field.value === 'NONE' || !room
                        ? 'Auto / Any suitable room'
                        : `${room.code} (${room.capacity} seats)`;
                    return (
                      <Select
                        value={field.value || 'NONE'}
                        onValueChange={(v) => v !== null && field.onChange(v)}
                      >
                        <SelectTrigger className="w-full h-9">
                          <SelectValue>{label}</SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="NONE">Auto / Any suitable room</SelectItem>
                          {campusRooms.map((r) => (
                            <SelectItem key={r.id} value={r.id}>
                              {r.code} · {r.name} ({r.capacity} seats)
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    );
                  }}
                />
              </FormField>

              <FormField
                label="Meetings per Week"
                required
                error={form.formState.errors.meetingsPerWeek?.message}
              >
                <Input
                  type="number"
                  min={1}
                  max={6}
                  className="h-9 tabular-nums"
                  {...form.register('meetingsPerWeek', { valueAsNumber: true })}
                />
              </FormField>

              <FormField
                label="Slots per Meeting"
                required
                error={form.formState.errors.slotsPerMeeting?.message}
              >
                <Input
                  type="number"
                  min={1}
                  max={3}
                  className="h-9 tabular-nums"
                  {...form.register('slotsPerMeeting', { valueAsNumber: true })}
                />
              </FormField>
            </div>

            {/* Target Class Multi-select */}
            <FormField
              label="Target Class Sections (Select 2+ to combine)"
              required
              error={form.formState.errors.classIds?.message}
            >
              <div className="space-y-2 rounded-lg border border-slate-200 p-3 bg-slate-50/50">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>
                    Selected: <strong className="text-slate-900">{watchedClassIds.length}</strong>{' '}
                    class(es)
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowAllClasses((p) => !p)}
                    className="font-medium text-[#2E3192] hover:underline"
                  >
                    {showAllClasses ? 'Filter by campus/shift' : 'Show all classes'}
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 max-h-44 overflow-y-auto pr-1">
                  {selectableClasses.map((cls) => {
                    const checked = watchedClassIds.includes(cls.id);
                    return (
                      <label
                        key={cls.id}
                        className={`flex items-center justify-between gap-2 rounded-md border px-2.5 py-2 text-xs cursor-pointer transition-colors ${
                          checked
                            ? 'border-[#2E3192] bg-[#2E3192]/5 text-slate-900'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              const next = e.target.checked
                                ? [...watchedClassIds, cls.id]
                                : watchedClassIds.filter((id) => id !== cls.id);
                              form.setValue('classIds', next, { shouldValidate: true });
                            }}
                            className="h-3.5 w-3.5 accent-[#2E3192]"
                          />
                          <span className="font-mono font-semibold truncate">
                            {cls.code}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-500 shrink-0">
                          Sec {cls.section}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </FormField>

            {/* Live Validation & Advisory Banner */}
            <div className="space-y-1.5 text-xs">
              {selectedLecturer && selectedLecturerPreferredCount === 0 && (
                <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-red-700">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>
                    Cannot assign <strong>{selectedLecturer.fullName}</strong>: no Preferred time slots selected for this campus and shift.
                  </span>
                </div>
              )}

              {selectedLecturer &&
                !selectedLecturer.campusIds.includes(watchedCampusId) && (
                  <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-amber-800">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>
                      {selectedLecturer.fullName} is not assigned to the selected campus.
                    </span>
                  </div>
                )}

              {selectedCourse &&
                selectedRoom &&
                selectedRoom.roomType !== selectedCourse.requiredRoomType && (
                  <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-red-700">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>
                      Room type mismatch: {selectedCourse.code} requires{' '}
                      {getRoomTypeLabel(selectedCourse.requiredRoomType, roomTypes)}.
                    </span>
                  </div>
                )}

              {duplicateConflictClassCodes.length > 0 && (
                <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-red-700">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>
                    Duplicate course assignment detected for:{' '}
                    {duplicateConflictClassCodes.join(', ')}.
                  </span>
                </div>
              )}

              {watchedClassIds.length > 1 && duplicateConflictClassCodes.length === 0 && (
                <div className="flex items-center gap-2 rounded-lg border border-[#8FD3EA] bg-[#8FD3EA]/15 px-3 py-2 text-slate-800">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2E3192]" />
                  <span>
                    This session will be saved as a{' '}
                    <strong>Combined Class Group</strong> ({watchedClassIds.length}{' '}
                    sections).
                  </span>
                </div>
              )}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setFormOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={selectedLecturerPreferredCount === 0}
                className="bg-[#2E3192] text-white hover:bg-[#2E3192]/90"
              >
                {editingSession ? 'Save Changes' : 'Create Session'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deletingSession)}
        onOpenChange={(open) => !open && setDeletingSession(null)}
        title="Delete class session?"
        description="This removes the configured class session setup. Existing timetable cards referencing it will remain until edited."
        confirmLabel="Delete Session"
        destructive
        onConfirm={handleDelete}
      />
    </div>
  );
}
