import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Pencil, Trash2 } from 'lucide-react';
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
  StatusBadge,
  ConfirmDialog,
} from '@/src/components/common';
import { DataTable, type DataTableColumn } from '@/src/components/tables/DataTable';
import { FormField } from '@/src/components/forms/FormField';
import { useAcademicStore } from '@/src/hooks/useAcademicStore';
import { useAppContext } from '@/src/hooks/useAuth';
import { getRoomTypeLabel } from '@/src/utils/scheduling';
import type { Course, RoomType } from '@/src/types';

const courseSchema = z.object({
  code: z.string().trim().min(3, 'Course code required (e.g. CS401)').max(12),
  title: z.string().trim().min(3, 'Course title is required'),
  majorId: z.string().min(1, 'Select a major'),
  hoursPerWeek: z.number().min(1.5).max(15),
  requiredRoomType: z.string().min(1, 'Select required room type'),
  yearLevel: z.number().int().min(1).max(4),
  semesterNumber: z.number().int().min(1).max(2),
  isActive: z.boolean(),
});

type CourseFormValues = z.infer<typeof courseSchema>;

export function CoursesPage() {
  const { courses, setCourses, majors, departments, roomTypes } = useAcademicStore();
  const { currentUser } = useAppContext();

  const [search, setSearch] = useState('');
  const [majorFilter, setMajorFilter] = useState('ALL');
  const [roomTypeFilter, setRoomTypeFilter] = useState('ALL');
  const [yearFilter, setYearFilter] = useState('ALL');

  const [formOpen, setFormOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [deletingCourse, setDeletingCourse] = useState<Course | null>(null);

  const availableMajors = useMemo(() => {
    if (currentUser.role === 'DEAN' && currentUser.facultyId) {
      return majors.filter((m) => m.facultyId === currentUser.facultyId);
    }
    return majors;
  }, [majors, currentUser]);

  const activeRoomTypes = useMemo(
    () => roomTypes.filter((rt) => rt.isActive),
    [roomTypes]
  );
  const defaultRoomTypeId = activeRoomTypes[0]?.id ?? roomTypes[0]?.id ?? 'SIMPLE_ROOM';

  const form = useForm<CourseFormValues>({
    resolver: zodResolver(courseSchema),
    defaultValues: {
      code: '',
      title: '',
      majorId: availableMajors[0]?.id ?? majors[0]?.id ?? '',
      hoursPerWeek: 3,
      requiredRoomType: defaultRoomTypeId,
      yearLevel: 1,
      semesterNumber: 1,
      isActive: true,
    },
  });

  const filteredCourses = useMemo(() => {
    const q = search.trim().toLowerCase();
    const allowedMajors = new Set(availableMajors.map((m) => m.id));
    return courses.filter((c) => {
      if (!allowedMajors.has(c.majorId)) return false;
      const matchesMajor = majorFilter === 'ALL' || c.majorId === majorFilter;
      const matchesRoomType =
        roomTypeFilter === 'ALL' || c.requiredRoomType === roomTypeFilter;
      const matchesYear =
        yearFilter === 'ALL' || c.yearLevel === Number(yearFilter);
      const matchesQuery =
        !q || c.code.toLowerCase().includes(q) || c.title.toLowerCase().includes(q);
      return matchesMajor && matchesRoomType && matchesYear && matchesQuery;
    });
  }, [courses, availableMajors, majorFilter, roomTypeFilter, yearFilter, search]);

  const openCreate = () => {
    setEditingCourse(null);
    form.reset({
      code: '',
      title: '',
      majorId: availableMajors[0]?.id ?? majors[0]?.id ?? '',
      hoursPerWeek: 3,
      requiredRoomType: defaultRoomTypeId,
      yearLevel: 1,
      semesterNumber: 1,
      isActive: true,
    });
    setFormOpen(true);
  };

  const openEdit = (course: Course) => {
    setEditingCourse(course);
    form.reset({
      code: course.code,
      title: course.title,
      majorId: course.majorId,
      hoursPerWeek: course.hoursPerWeek,
      requiredRoomType: course.requiredRoomType,
      yearLevel: course.yearLevel,
      semesterNumber: course.semesterNumber,
      isActive: course.isActive,
    });
    setFormOpen(true);
  };

  const handleSave = form.handleSubmit((values) => {
    const major = majors.find((m) => m.id === values.majorId);
    const departmentId = major?.departmentId ?? departments[0]?.id ?? '';
    const payload = {
      ...values,
      yearLevel: values.yearLevel as 1 | 2 | 3 | 4,
      semesterNumber: values.semesterNumber as 1 | 2,
      departmentId,
    };

    if (editingCourse) {
      setCourses((prev) =>
        prev.map((c) => (c.id === editingCourse.id ? { ...c, ...payload } : c))
      );
    } else {
      const newCourse: Course = {
        id: `crs-${Date.now()}`,
        ...payload,
      };
      setCourses((prev) => [newCourse, ...prev]);
    }
    setFormOpen(false);
  });

  const handleDelete = () => {
    if (!deletingCourse) return;
    setCourses((prev) => prev.filter((c) => c.id !== deletingCourse.id));
    setDeletingCourse(null);
  };

  const columns: DataTableColumn<Course>[] = [
    {
      key: 'code',
      header: 'Course Code',
      sortable: true,
      sortValue: (r) => r.code,
      render: (r) => (
        <span className="font-mono text-xs font-semibold text-[#2E3192]">
          {r.code}
        </span>
      ),
    },
    {
      key: 'title',
      header: 'Course Title',
      sortable: true,
      sortValue: (r) => r.title,
      render: (r) => (
        <div>
          <p className="font-medium text-slate-900">{r.title}</p>
          <p className="text-xs text-slate-500">
            Year {r.yearLevel} · Semester {r.semesterNumber}
          </p>
        </div>
      ),
    },
    {
      key: 'major',
      header: 'Major',
      render: (r) => {
        const major = majors.find((m) => m.id === r.majorId);
        return (
          <span className="text-xs text-slate-700">
            <span className="font-mono font-medium">{major?.code}</span> · {major?.name}
          </span>
        );
      },
    },
    {
      key: 'hours',
      header: 'Hrs / Week',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.hoursPerWeek,
      render: (r) => <span className="tabular-nums">{r.hoursPerWeek}h</span>,
    },
    {
      key: 'roomType',
      header: 'Required Room Type',
      render: (r) => (
        <span className="text-xs font-medium text-slate-700">
          {getRoomTypeLabel(r.requiredRoomType, roomTypes)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <StatusBadge status={r.isActive ? 'ACTIVE' : 'INACTIVE'} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (r) => (
        <div className="inline-flex items-center justify-end gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Edit ${r.code}`}
            onClick={() => openEdit(r)}
          >
            <Pencil className="h-4 w-4 text-slate-600" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Delete ${r.code}`}
            onClick={() => setDeletingCourse(r)}
          >
            <Trash2 className="h-4 w-4 text-red-600" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Course Management"
        description="Manage courses, weekly teaching hours, and required room types for scheduling."
        actions={
          <Button
            type="button"
            onClick={openCreate}
            className="h-9 bg-[#2E3192] text-white hover:bg-[#2E3192]/90"
          >
            <Plus className="h-4 w-4" />
            <span>Add Course</span>
          </Button>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search course code or title..."
            className="w-full sm:w-64"
          />
          <FilterDropdown
            value={majorFilter}
            onValueChange={setMajorFilter}
            options={[
              { label: 'All Majors', value: 'ALL' },
              ...availableMajors.map((m) => ({
                label: `${m.code} · ${m.name}`,
                value: m.id,
              })),
            ]}
            className="h-9 min-w-[175px] bg-white border-slate-200"
          />
          <FilterDropdown
            value={roomTypeFilter}
            onValueChange={setRoomTypeFilter}
            options={[
              { label: 'All Room Types', value: 'ALL' },
              ...roomTypes.map((rt) => ({
                label: rt.name,
                value: rt.id,
              })),
            ]}
            className="h-9 min-w-[155px] bg-white border-slate-200"
          />
          <FilterDropdown
            value={yearFilter}
            onValueChange={setYearFilter}
            options={[
              { label: 'All Years', value: 'ALL' },
              { label: 'Year 1', value: '1' },
              { label: 'Year 2', value: '2' },
              { label: 'Year 3', value: '3' },
              { label: 'Year 4', value: '4' },
            ]}
            className="h-9 min-w-[120px] bg-white border-slate-200"
          />
        </div>
        <p className="text-xs text-slate-500 tabular-nums">
          {filteredCourses.length} courses
        </p>
      </div>

      <DataTable
        data={filteredCourses}
        columns={columns}
        keyExtractor={(r) => r.id}
        pageSize={8}
      />

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingCourse ? 'Edit Course' : 'Add Course'}
            </DialogTitle>
            <DialogDescription>
              Specify weekly teaching hours and required classroom type for scheduling.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FormField
                label="Course Code"
                htmlFor="crs-code"
                required
                error={form.formState.errors.code?.message}
              >
                <Input id="crs-code" placeholder="CS401" {...form.register('code')} />
              </FormField>
              <FormField
                label="Course Title"
                htmlFor="crs-title"
                required
                error={form.formState.errors.title?.message}
                className="sm:col-span-2"
              >
                <Input
                  id="crs-title"
                  placeholder="Software Project Management"
                  {...form.register('title')}
                />
              </FormField>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Major" required error={form.formState.errors.majorId?.message}>
                <Controller
                  control={form.control}
                  name="majorId"
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={(v) => v !== null && field.onChange(v)}
                    >
                      <SelectTrigger className="w-full bg-white">
                        <SelectValue>
                          {majors.find((m) => m.id === field.value)?.name ?? 'Select major'}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {availableMajors.map((m) => (
                          <SelectItem key={m.id} value={m.id}>
                            {m.code} · {m.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>

              <FormField
                label="Required Room Type"
                required
                error={form.formState.errors.requiredRoomType?.message}
              >
                <Controller
                  control={form.control}
                  name="requiredRoomType"
                  render={({ field }) => {
                    const selectableTypes = roomTypes.filter(
                      (rt) => rt.isActive || rt.id === field.value
                    );
                    return (
                      <Select
                        value={field.value}
                        onValueChange={(v) => v !== null && field.onChange(v as RoomType)}
                      >
                        <SelectTrigger className="w-full bg-white">
                          <SelectValue>
                            {getRoomTypeLabel(field.value, roomTypes)}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {selectableTypes.map((rt) => (
                            <SelectItem key={rt.id} value={rt.id}>
                              {rt.name}
                              {!rt.isActive ? ' (Inactive)' : ''}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    );
                  }}
                />
              </FormField>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FormField
                label="Hrs/Week"
                htmlFor="crs-hrs"
                required
                error={form.formState.errors.hoursPerWeek?.message}
              >
                <Input
                  id="crs-hrs"
                  type="number"
                  step="0.5"
                  min={1.5}
                  max={15}
                  {...form.register('hoursPerWeek', { valueAsNumber: true })}
                />
              </FormField>
              <FormField label="Year" required>
                <Controller
                  control={form.control}
                  name="yearLevel"
                  render={({ field }) => (
                    <Select
                      value={String(field.value)}
                      onValueChange={(v) => v !== null && field.onChange(Number(v))}
                    >
                      <SelectTrigger className="w-full bg-white">
                        <SelectValue>Y{field.value}</SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">Year 1</SelectItem>
                        <SelectItem value="2">Year 2</SelectItem>
                        <SelectItem value="3">Year 3</SelectItem>
                        <SelectItem value="4">Year 4</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>
              <FormField label="Semester" required>
                <Controller
                  control={form.control}
                  name="semesterNumber"
                  render={({ field }) => (
                    <Select
                      value={String(field.value)}
                      onValueChange={(v) => v !== null && field.onChange(Number(v))}
                    >
                      <SelectTrigger className="w-full bg-white">
                        <SelectValue>S{field.value}</SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">Sem 1</SelectItem>
                        <SelectItem value="2">Sem 2</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>
            </div>

            <label className="flex items-center gap-2.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                className="h-4 w-4 accent-[#2E3192]"
                {...form.register('isActive')}
              />
              <span>Course is Active for Scheduling</span>
            </label>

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
                className="bg-[#2E3192] text-white hover:bg-[#2E3192]/90"
              >
                {editingCourse ? 'Save Changes' : 'Create Course'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deletingCourse)}
        onOpenChange={(open) => !open && setDeletingCourse(null)}
        title="Delete Course"
        description={`Remove ${deletingCourse?.code} (${deletingCourse?.title})?`}
        confirmLabel="Delete Course"
        destructive
        onConfirm={handleDelete}
      />
    </div>
  );
}
