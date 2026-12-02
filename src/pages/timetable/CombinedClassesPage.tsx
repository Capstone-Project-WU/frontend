import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Plus,
  Users,
  Pencil,
  Trash2,
  MapPin,
  UserCheck,
  AlertTriangle,
  CheckCircle2,
  ArrowUpRight,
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
  EmptyState,
  ConfirmDialog,
} from '@/src/components/common';
import { FormField } from '@/src/components/forms/FormField';
import { useAcademicStore } from '@/src/hooks/useAcademicStore';
import { useAppContext } from '@/src/hooks/useAuth';
import { getLecturerPreferredCount } from '@/src/utils/scheduling';
import type { ClassSession } from '@/src/types';

const combinedSchema = z.object({
  semesterId: z.string().min(1, 'Select semester'),
  courseId: z.string().min(1, 'Select course'),
  lecturerId: z.string().min(1, 'Assign lecturer'),
  campusId: z.string().min(1, 'Select campus'),
  shiftId: z.string().min(1, 'Select shift'),
  classIds: z
    .array(z.string())
    .min(2, 'Combined group requires at least 2 distinct classes'),
  preferredRoomId: z.string().min(1, 'Assign a shared classroom or auditorium'),
  meetingsPerWeek: z.number().int().min(1).max(6),
  slotsPerMeeting: z.number().int().min(1).max(3),
});

type CombinedFormValues = z.infer<typeof combinedSchema>;

interface CombinedClassesPageProps {
  embedded?: boolean;
  onOpenInSchedule?: () => void;
}

export function CombinedClassesPage({
  embedded = false,
  onOpenInSchedule,
}: CombinedClassesPageProps = {}) {
  const navigate = useNavigate();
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
    placements,
    timeSlots,
    availability,
  } = useAcademicStore();
  const { currentUser, currentSemesterId } = useAppContext();

  const [search, setSearch] = useState('');
  const [campusFilter, setCampusFilter] = useState('ALL');
  const [shiftFilter, setShiftFilter] = useState('ALL');

  const [formOpen, setFormOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<ClassSession | null>(null);
  const [deletingGroup, setDeletingGroup] = useState<ClassSession | null>(null);

  const form = useForm<CombinedFormValues>({
    resolver: zodResolver(combinedSchema),
    defaultValues: {
      semesterId: currentSemesterId || semesters[0]?.id || '',
      courseId: courses[0]?.id ?? '',
      lecturerId: lecturers[0]?.id ?? '',
      campusId: campuses[0]?.id ?? '',
      shiftId: shifts[0]?.id ?? '',
      classIds: [],
      preferredRoomId: '',
      meetingsPerWeek: 2,
      slotsPerMeeting: 1,
    },
  });

  const watchedCampusId = form.watch('campusId');
  const watchedShiftId = form.watch('shiftId');
  const watchedCourseId = form.watch('courseId');
  const watchedLecturerId = form.watch('lecturerId');
  const watchedSemesterId = form.watch('semesterId');
  const watchedClassIds = form.watch('classIds');
  const watchedRoomId = form.watch('preferredRoomId');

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

  const combinedGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sessions.filter((sess) => {
      if (!sess.isCombined && sess.classIds.length < 2) return false;
      if (campusFilter !== 'ALL' && sess.campusId !== campusFilter) return false;
      if (shiftFilter !== 'ALL' && sess.shiftId !== shiftFilter) return false;

      if (currentUser.role === 'DEAN' && currentUser.facultyId) {
        const groupClasses = classes.filter((c) => sess.classIds.includes(c.id));
        if (!groupClasses.some((c) => c.facultyId === currentUser.facultyId)) {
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
    campusFilter,
    shiftFilter,
    currentUser,
    classes,
    courses,
    lecturers,
  ]);

  // Detect duplicate class assignments against existing sessions for the same course & semester
  const duplicateClassWarnings = useMemo(() => {
    const list: string[] = [];
    const uniqueSet = new Set(watchedClassIds);
    if (uniqueSet.size !== watchedClassIds.length) {
      list.push('Duplicate class entry in selection');
    }

    for (const cid of uniqueSet) {
      const existing = sessions.find(
        (s) =>
          s.id !== editingGroup?.id &&
          s.semesterId === watchedSemesterId &&
          s.courseId === watchedCourseId &&
          s.classIds.includes(cid)
      );
      if (existing) {
        const cls = classes.find((c) => c.id === cid);
        list.push(
          `${cls?.code ?? cid} is already assigned to this course in another session`
        );
      }
    }
    return list;
  }, [watchedClassIds, watchedSemesterId, watchedCourseId, sessions, editingGroup, classes]);

  const campusRooms = useMemo(
    () =>
      rooms
        .filter((r) => r.campusId === watchedCampusId && r.isActive)
        .sort((a, b) => b.capacity - a.capacity),
    [rooms, watchedCampusId]
  );

  const candidateClasses = useMemo(() => {
    const exact = classes.filter(
      (c) => c.campusId === watchedCampusId && c.shiftId === watchedShiftId
    );
    return exact.length >= 2
      ? exact
      : classes.filter((c) => c.campusId === watchedCampusId);
  }, [classes, watchedCampusId, watchedShiftId]);

  const openCreate = () => {
    setEditingGroup(null);
    const campusId = campuses[0]?.id ?? '';
    const shiftId = shifts[0]?.id ?? '';
    const defaultShiftSlots = timeSlots.filter((s) => s.shiftId === shiftId);
    const preferredLec = lecturers.find(
      (l) =>
        getLecturerPreferredCount(l.id, campusId, defaultShiftSlots, availability) >
        0
    );
    const largestRoom = rooms
      .filter((r) => r.campusId === campusId)
      .sort((a, b) => b.capacity - a.capacity)[0];
    form.reset({
      semesterId: currentSemesterId || semesters[0]?.id || '',
      courseId: courses[0]?.id ?? '',
      lecturerId: preferredLec?.id ?? lecturers[0]?.id ?? '',
      campusId,
      shiftId,
      classIds: [],
      preferredRoomId: largestRoom?.id ?? '',
      meetingsPerWeek: 2,
      slotsPerMeeting: 1,
    });
    setFormOpen(true);
  };

  const openEdit = (group: ClassSession) => {
    setEditingGroup(group);
    form.reset({
      semesterId: group.semesterId,
      courseId: group.courseId,
      lecturerId: group.lecturerId,
      campusId: group.campusId,
      shiftId: group.shiftId,
      classIds: group.classIds,
      preferredRoomId: group.preferredRoomId ?? campusRooms[0]?.id ?? '',
      meetingsPerWeek: group.meetingsPerWeek,
      slotsPerMeeting: group.slotsPerMeeting,
    });
    setFormOpen(true);
  };

  const handleSubmit = form.handleSubmit((values) => {
    if (selectedLecturerPreferredCount === 0) {
      const lec = lecturers.find((l) => l.id === values.lecturerId);
      form.setError('lecturerId', {
        type: 'manual',
        message: `${lec?.fullName ?? 'Lecturer'} has not selected Preferred times for this campus & shift.`,
      });
      return;
    }

    const dedupedClassIds = Array.from(new Set(values.classIds));
    if (dedupedClassIds.length < 2) {
      form.setError('classIds', {
        type: 'manual',
        message: 'Select at least 2 distinct class sections.',
      });
      return;
    }
    if (duplicateClassWarnings.length > 0) {
      form.setError('classIds', {
        type: 'manual',
        message: duplicateClassWarnings[0],
      });
      return;
    }

    const payload: Omit<ClassSession, 'id'> = {
      semesterId: values.semesterId,
      courseId: values.courseId,
      lecturerId: values.lecturerId,
      campusId: values.campusId,
      shiftId: values.shiftId,
      classIds: dedupedClassIds,
      meetingsPerWeek: values.meetingsPerWeek,
      slotsPerMeeting: values.slotsPerMeeting,
      preferredRoomId: values.preferredRoomId,
      isCombined: true,
    };

    if (editingGroup) {
      setSessions((prev) =>
        prev.map((s) => (s.id === editingGroup.id ? { ...s, ...payload } : s))
      );
    } else {
      setSessions((prev) => [
        {
          id: `sess-comb-${Date.now()}`,
          ...payload,
        },
        ...prev,
      ]);
    }
    setFormOpen(false);
  });

  const handleDelete = () => {
    if (!deletingGroup) return;
    setSessions((prev) => prev.filter((s) => s.id !== deletingGroup.id));
    setDeletingGroup(null);
  };

  const selectedRoom = rooms.find((r) => r.id === watchedRoomId);

  return (
    <div className="space-y-6">
      {!embedded && (
        <PageHeader
          title="Combined Classes"
          description="Merge two or more class sections into shared lectures, validate duplicate enrollments, and verify auditorium or hall capacity."
          actions={
            <Button
              type="button"
              onClick={openCreate}
              className="h-9 bg-[#2E3192] text-white hover:bg-[#2E3192]/90"
            >
              <Plus className="h-4 w-4" />
              <span>Combine Classes</span>
            </Button>
          }
        />
      )}

      {/* Filter Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search combined course, lecturer, or class..."
          className="w-full sm:max-w-xs"
        />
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
            placeholder="All Shifts"
            value={shiftFilter}
            onValueChange={setShiftFilter}
            options={[
              { value: 'ALL', label: 'All Shifts' },
              ...shifts.map((s) => ({ value: s.id, label: s.name })),
            ]}
          />
          {embedded && (
            <Button
              type="button"
              onClick={openCreate}
              className="h-9 bg-[#2E3192] text-white hover:bg-[#2E3192]/90"
            >
              <Plus className="h-4 w-4" />
              <span>Combine Classes</span>
            </Button>
          )}
        </div>
      </div>

      {/* Combined Class Cards Grid */}
      {combinedGroups.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No combined class groups found"
          description="Combine two or more class sections (e.g. Class A + Class B) for shared core lectures."
          action={
            <Button
              type="button"
              size="sm"
              onClick={openCreate}
              className="bg-[#2E3192] text-white hover:bg-[#2E3192]/90"
            >
              <Plus className="h-4 w-4" />
              <span>Create Combined Group</span>
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {combinedGroups.map((group) => {
            const crs = courses.find((c) => c.id === group.courseId);
            const lec = lecturers.find((l) => l.id === group.lecturerId);
            const campus = campuses.find((c) => c.id === group.campusId);
            const shift = shifts.find((s) => s.id === group.shiftId);
            const room = rooms.find((r) => r.id === group.preferredRoomId);
            const groupClasses = classes.filter((c) => group.classIds.includes(c.id));
            const placedCount = placements.filter((p) => p.sessionId === group.id).length;

            return (
              <div
                key={group.id}
                className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-[#2E3192]">
                          {crs?.code ?? group.courseId}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded bg-[#8FD3EA]/25 px-1.5 py-0.5 text-[11px] font-medium text-[#2E3192]">
                          <Users className="h-3 w-3" />
                          Combined ({groupClasses.length} classes)
                        </span>
                      </div>
                      <h3 className="text-base font-semibold text-slate-900 truncate">
                        {crs?.title ?? 'Shared Lecture'}
                      </h3>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => openEdit(group)}
                        aria-label="Edit combined group"
                        className="h-8 w-8 text-slate-500 hover:text-slate-900"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeletingGroup(group)}
                        aria-label="Delete combined group"
                        className="h-8 w-8 text-slate-500 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>

                  {/* Sections Included */}
                  <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-600">
                        Merged Class Sections
                      </span>
                      <span className="font-semibold text-slate-900 tabular-nums">
                        {groupClasses.length} sections
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {groupClasses.map((cls) => (
                        <div
                          key={cls.id}
                          className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs"
                        >
                          <span className="font-mono font-semibold text-slate-900">
                            {cls.code}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Lecturer & Room Assignment */}
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 text-xs">
                    <div className="flex items-center gap-2 text-slate-700">
                      <UserCheck className="h-4 w-4 shrink-0 text-slate-400" />
                      <div className="min-w-0">
                        <p className="font-medium text-slate-900 truncate">
                          {lec?.fullName ?? 'Unassigned'}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {campus?.code} · {shift?.name}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-slate-700">
                      <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
                      <div className="min-w-0">
                        <p className="font-mono font-medium text-slate-900 truncate">
                          {room ? `${room.code} · ${room.name}` : 'No room assigned'}
                        </p>
                        <p className="text-[11px] text-slate-500 tabular-nums">
                          {room ? `${room.capacity} seats` : 'Select a room'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                  <span className="text-slate-500 tabular-nums">
                    {group.meetingsPerWeek}×/week · {placedCount}/{group.meetingsPerWeek}{' '}
                    placed
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      onOpenInSchedule ? onOpenInSchedule() : navigate('/timetable')
                    }
                    className="h-8 text-xs"
                  >
                    <span>Open in Schedule</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Combined Group Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingGroup ? 'Edit Combined Class Group' : 'Create Combined Class Group'}
            </DialogTitle>
            <DialogDescription>
              Combine two or more class sections into a single shared session with duplicate assignment checks.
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
                          const best = rooms
                            .filter((r) => r.campusId === v)
                            .sort((a, b) => b.capacity - a.capacity)[0];
                          if (best) form.setValue('preferredRoomId', best.id);
                          form.setValue('classIds', []);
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
                label="Assigned Lecturer"
                required
                error={form.formState.errors.lecturerId?.message}
              >
                <Controller
                  control={form.control}
                  name="lecturerId"
                  render={({ field }) => {
                    const label =
                      lecturers.find((l) => l.id === field.value)?.fullName ??
                      'Select lecturer';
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
                                  : '(No preferred)'}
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
                label="Shared Room / Auditorium"
                required
                error={form.formState.errors.preferredRoomId?.message}
              >
                <Controller
                  control={form.control}
                  name="preferredRoomId"
                  render={({ field }) => {
                    const room = campusRooms.find((r) => r.id === field.value);
                    const label = room
                      ? `${room.code} · ${room.name} (${room.capacity} seats)`
                      : 'Select shared room';
                    return (
                      <Select
                        value={field.value}
                        onValueChange={(v) => v !== null && field.onChange(v)}
                      >
                        <SelectTrigger className="w-full h-9">
                          <SelectValue>{label}</SelectValue>
                        </SelectTrigger>
                        <SelectContent>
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

            <FormField
              label="Select Classes to Combine (Minimum 2)"
              required
              error={form.formState.errors.classIds?.message}
            >
              <div className="space-y-2 rounded-lg border border-slate-200 p-3 bg-slate-50/50">
                <div className="flex items-center justify-between text-xs text-slate-600">
                  <span>
                    Selected: <strong>{watchedClassIds.length}</strong> classes
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 max-h-44 overflow-y-auto pr-1">
                  {candidateClasses.map((cls) => {
                    const checked = watchedClassIds.includes(cls.id);
                    const alreadyTaken = sessions.some(
                      (s) =>
                        s.id !== editingGroup?.id &&
                        s.semesterId === watchedSemesterId &&
                        s.courseId === watchedCourseId &&
                        s.classIds.includes(cls.id)
                    );
                    return (
                      <label
                        key={cls.id}
                        className={`flex items-center justify-between gap-2 rounded-md border px-2.5 py-2 text-xs cursor-pointer transition-colors ${
                          alreadyTaken
                            ? 'border-amber-200 bg-amber-50/60 text-amber-900'
                            : checked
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
                          <div className="min-w-0">
                            <p className="font-mono font-semibold truncate">{cls.code}</p>
                            {alreadyTaken && (
                              <p className="text-[10px] text-amber-700">
                                Already assigned this course
                              </p>
                            )}
                          </div>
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

            {/* Validation Status */}
            {selectedLecturerPreferredCount === 0 && (
              <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <div>
                  Cannot assign{' '}
                  <strong>
                    {lecturers.find((l) => l.id === watchedLecturerId)?.fullName ??
                      'this lecturer'}
                  </strong>
                  : no Preferred time slots selected for this campus and shift.
                </div>
              </div>
            )}

            {duplicateClassWarnings.length > 0 && (
              <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <div>{duplicateClassWarnings[0]}</div>
              </div>
            )}

            {watchedClassIds.length >= 2 &&
              duplicateClassWarnings.length === 0 &&
              selectedRoom && (
                <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>
                    No duplicate class assignments · Assigned to {selectedRoom.code}.
                  </span>
                </div>
              )}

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
                {editingGroup ? 'Update Combined Group' : 'Save Combined Group'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deletingGroup)}
        onOpenChange={(open) => !open && setDeletingGroup(null)}
        title="Remove combined class group?"
        description="This deletes the combined class session setup. You can recreate individual or combined sessions at any time."
        confirmLabel="Remove Group"
        destructive
        onConfirm={handleDelete}
      />
    </div>
  );
}
