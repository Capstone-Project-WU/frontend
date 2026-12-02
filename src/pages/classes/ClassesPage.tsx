import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Pencil, Trash2, DoorOpen } from 'lucide-react';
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
import type { AcademicClass } from '@/src/types';

const classSchema = z.object({
  code: z.string().trim().min(4, 'Class code required (e.g. B22-CS-Y1A)').max(20),
  section: z.enum(['A', 'B']),
  batchId: z.string().min(1, 'Select a batch'),
  majorId: z.string().min(1, 'Select a major'),
  campusId: z.string().min(1, 'Select a campus'),
  shiftId: z.string().min(1, 'Select a shift'),
  academicYearId: z.string().min(1, 'Select academic year'),
  semesterId: z.string().min(1, 'Select semester'),
  yearLevel: z.number().int().min(1).max(4),
  defaultRoomId: z.string().min(1, 'Select default room'),
});

type ClassFormValues = z.infer<typeof classSchema>;

export function ClassesPage() {
  const {
    classes,
    setClasses,
    batches,
    majors,
    campuses,
    shifts,
    academicYears,
    semesters,
    rooms,
  } = useAcademicStore();
  const { currentUser } = useAppContext();

  const [search, setSearch] = useState('');
  const [sectionFilter, setSectionFilter] = useState<'ALL' | 'A' | 'B'>('ALL');
  const [campusFilter, setCampusFilter] = useState('ALL');
  const [shiftFilter, setShiftFilter] = useState('ALL');
  const [yearLevelFilter, setYearLevelFilter] = useState('ALL');

  const [formOpen, setFormOpen] = useState(false);
  const [editingClass, setEditingClass] = useState<AcademicClass | null>(null);
  const [deletingClass, setDeletingClass] = useState<AcademicClass | null>(null);

  const form = useForm<ClassFormValues>({
    resolver: zodResolver(classSchema),
    defaultValues: {
      code: '',
      section: 'A',
      batchId: batches[0]?.id ?? '',
      majorId: majors[0]?.id ?? '',
      campusId: campuses[0]?.id ?? '',
      shiftId: shifts[0]?.id ?? '',
      academicYearId: academicYears.find((y) => y.isCurrent)?.id ?? academicYears[0]?.id ?? '',
      semesterId: semesters.find((s) => s.isCurrent)?.id ?? semesters[0]?.id ?? '',
      yearLevel: 1,
      defaultRoomId: rooms[0]?.id ?? '',
    },
  });

  const watchedCampusId = form.watch('campusId');
  const campusRooms = useMemo(
    () => rooms.filter((r) => r.campusId === watchedCampusId),
    [rooms, watchedCampusId]
  );

  const filteredClasses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return classes.filter((c) => {
      if (currentUser.role === 'DEAN' && currentUser.facultyId && c.facultyId !== currentUser.facultyId) {
        return false;
      }
      const matchesSection = sectionFilter === 'ALL' || c.section === sectionFilter;
      const matchesCampus = campusFilter === 'ALL' || c.campusId === campusFilter;
      const matchesShift = shiftFilter === 'ALL' || c.shiftId === shiftFilter;
      const matchesYear =
        yearLevelFilter === 'ALL' || c.yearLevel === Number(yearLevelFilter);
      const majorName = majors.find((m) => m.id === c.majorId)?.name.toLowerCase() ?? '';
      const matchesQuery =
        !q || c.code.toLowerCase().includes(q) || majorName.includes(q);

      return matchesSection && matchesCampus && matchesShift && matchesYear && matchesQuery;
    });
  }, [classes, currentUser, sectionFilter, campusFilter, shiftFilter, yearLevelFilter, search, majors]);

  const openCreate = () => {
    setEditingClass(null);
    const defaultCampusId = campuses[0]?.id ?? '';
    const firstRoom = rooms.find((r) => r.campusId === defaultCampusId) ?? rooms[0];
    form.reset({
      code: '',
      section: 'A',
      batchId: batches[0]?.id ?? '',
      majorId: majors[0]?.id ?? '',
      campusId: defaultCampusId,
      shiftId: shifts[0]?.id ?? '',
      academicYearId: academicYears.find((y) => y.isCurrent)?.id ?? academicYears[0]?.id ?? '',
      semesterId: semesters.find((s) => s.isCurrent)?.id ?? semesters[0]?.id ?? '',
      yearLevel: 1,
      defaultRoomId: firstRoom?.id ?? '',
    });
    setFormOpen(true);
  };

  const openEdit = (cls: AcademicClass) => {
    setEditingClass(cls);
    form.reset({
      code: cls.code,
      section: cls.section,
      batchId: cls.batchId,
      majorId: cls.majorId,
      campusId: cls.campusId,
      shiftId: cls.shiftId,
      academicYearId: cls.academicYearId,
      semesterId: cls.semesterId,
      yearLevel: cls.yearLevel,
      defaultRoomId: cls.defaultRoomId,
    });
    setFormOpen(true);
  };

  const handleSave = form.handleSubmit((values) => {
    const major = majors.find((m) => m.id === values.majorId);
    const facultyId = major?.facultyId ?? 'fac-cst';
    const payload = {
      ...values,
      yearLevel: values.yearLevel as 1 | 2 | 3 | 4,
      facultyId,
    };

    if (editingClass) {
      setClasses((prev) =>
        prev.map((c) => (c.id === editingClass.id ? { ...c, ...payload } : c))
      );
    } else {
      const newClass: AcademicClass = {
        id: `cls-${Date.now()}`,
        ...payload,
      };
      setClasses((prev) => [newClass, ...prev]);
    }
    setFormOpen(false);
  });

  const handleDelete = () => {
    if (!deletingClass) return;
    setClasses((prev) => prev.filter((c) => c.id !== deletingClass.id));
    setDeletingClass(null);
  };

  const columns: DataTableColumn<AcademicClass>[] = [
    {
      key: 'code',
      header: 'Class Code',
      sortable: true,
      sortValue: (r) => r.code,
      render: (r) => (
        <div>
          <p className="font-mono text-xs font-semibold text-[#2E3192]">{r.code}</p>
          <p className="text-xs text-slate-500">
            Section {r.section} · Year {r.yearLevel}
          </p>
        </div>
      ),
    },
    {
      key: 'major',
      header: 'Major & Batch',
      render: (r) => {
        const major = majors.find((m) => m.id === r.majorId);
        const batch = batches.find((b) => b.id === r.batchId);
        return (
          <div>
            <p className="text-sm font-medium text-slate-900">{major?.name}</p>
            <p className="text-xs text-slate-500">Batch {batch?.batchNumber}</p>
          </div>
        );
      },
    },
    {
      key: 'campusShift',
      header: 'Campus & Shift',
      render: (r) => {
        const campus = campuses.find((c) => c.id === r.campusId);
        const shift = shifts.find((s) => s.id === r.shiftId);
        return (
          <div className="text-xs">
            <p className="font-medium text-slate-800">{campus?.code} · {campus?.name}</p>
            <p className="text-slate-500">{shift?.name}</p>
          </div>
        );
      },
    },
    {
      key: 'term',
      header: 'Academic Term',
      render: (r) => {
        const sem = semesters.find((s) => s.id === r.semesterId);
        return (
          <span className="font-mono text-xs text-slate-700">
            {sem?.code ?? '—'}
          </span>
        );
      },
    },
    {
      key: 'room',
      header: 'Default Room',
      render: (r) => {
        const room = rooms.find((rm) => rm.id === r.defaultRoomId);
        return (
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-700">
            <DoorOpen className="h-3.5 w-3.5 text-slate-400" />
            <span className="font-mono font-medium">{room?.code ?? 'Unassigned'}</span>
          </span>
        );
      },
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
            onClick={() => setDeletingClass(r)}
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
        title="Class Management (Class A & Class B)"
        description="Configure Class A and B sections with major, campus, shift, academic year, semester, year level, and default room."
        actions={
          <Button
            type="button"
            onClick={openCreate}
            className="h-9 bg-[#2E3192] text-white hover:bg-[#2E3192]/90"
          >
            <Plus className="h-4 w-4" />
            <span>Add Class</span>
          </Button>
        }
      />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search class code or major..."
            className="w-full sm:w-56"
          />

          <div className="inline-flex items-center rounded-lg bg-slate-100 p-1">
            {(['ALL', 'A', 'B'] as const).map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => setSectionFilter(sec)}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  sectionFilter === sec
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {sec === 'ALL' ? 'All Sections' : `Class ${sec}`}
              </button>
            ))}
          </div>

          <FilterDropdown
            value={campusFilter}
            onValueChange={setCampusFilter}
            options={[
              { label: 'All Campuses', value: 'ALL' },
              ...campuses.map((c) => ({ label: c.code, value: c.id })),
            ]}
            className="h-9 min-w-[130px] bg-white border-slate-200"
          />

          <FilterDropdown
            value={shiftFilter}
            onValueChange={setShiftFilter}
            options={[
              { label: 'All Shifts', value: 'ALL' },
              ...shifts.map((s) => ({ label: s.name, value: s.id })),
            ]}
            className="h-9 min-w-[140px] bg-white border-slate-200"
          />

          <FilterDropdown
            value={yearLevelFilter}
            onValueChange={setYearLevelFilter}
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
        <p className="text-xs text-slate-500 tabular-nums shrink-0">
          {filteredClasses.length} class sections
        </p>
      </div>

      <DataTable
        data={filteredClasses}
        columns={columns}
        keyExtractor={(r) => r.id}
        pageSize={8}
      />

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {editingClass ? 'Edit Class Section' : 'Create Class Section'}
            </DialogTitle>
            <DialogDescription>
              Assign section (A or B), cohort, campus, shift, term, and default room.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FormField
                label="Class Code"
                htmlFor="cls-code"
                required
                error={form.formState.errors.code?.message}
              >
                <Input id="cls-code" placeholder="B22-CS-Y1A" {...form.register('code')} />
              </FormField>

              <FormField label="Section" required>
                <Controller
                  control={form.control}
                  name="section"
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={(v) => v !== null && field.onChange(v as 'A' | 'B')}
                    >
                      <SelectTrigger className="w-full bg-white">
                        <SelectValue>Class {field.value}</SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="A">Class A</SelectItem>
                        <SelectItem value="B">Class B</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>

              <FormField
                label="Year Level"
                required
                error={form.formState.errors.yearLevel?.message}
              >
                <Controller
                  control={form.control}
                  name="yearLevel"
                  render={({ field }) => (
                    <Select
                      value={String(field.value)}
                      onValueChange={(v) => v !== null && field.onChange(Number(v))}
                    >
                      <SelectTrigger className="w-full bg-white">
                        <SelectValue>Year {field.value}</SelectValue>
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
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Batch" required error={form.formState.errors.batchId?.message}>
                <Controller
                  control={form.control}
                  name="batchId"
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={(v) => v !== null && field.onChange(v)}
                    >
                      <SelectTrigger className="w-full bg-white">
                        <SelectValue>
                          {batches.find((b) => b.id === field.value)?.name ?? 'Select batch'}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {batches.map((b) => (
                          <SelectItem key={b.id} value={b.id}>
                            {b.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>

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
                        {majors.map((m) => (
                          <SelectItem key={m.id} value={m.id}>
                            {m.code} · {m.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Campus" required error={form.formState.errors.campusId?.message}>
                <Controller
                  control={form.control}
                  name="campusId"
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={(v) => {
                        if (v === null) return;
                        field.onChange(v);
                        const first = rooms.find((r) => r.campusId === v);
                        if (first) form.setValue('defaultRoomId', first.id);
                      }}
                    >
                      <SelectTrigger className="w-full bg-white">
                        <SelectValue>
                          {campuses.find((c) => c.id === field.value)?.name ?? 'Select campus'}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {campuses.map((c) => (
                          <SelectItem key={c.id} value={c.id}>
                            {c.code} · {c.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>

              <FormField label="Shift" required error={form.formState.errors.shiftId?.message}>
                <Controller
                  control={form.control}
                  name="shiftId"
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={(v) => v !== null && field.onChange(v)}
                    >
                      <SelectTrigger className="w-full bg-white">
                        <SelectValue>
                          {shifts.find((s) => s.id === field.value)?.name ?? 'Select shift'}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {shifts.map((s) => (
                          <SelectItem key={s.id} value={s.id}>
                            {s.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                label="Academic Year"
                required
                error={form.formState.errors.academicYearId?.message}
              >
                <Controller
                  control={form.control}
                  name="academicYearId"
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={(v) => v !== null && field.onChange(v)}
                    >
                      <SelectTrigger className="w-full bg-white">
                        <SelectValue>
                          {academicYears.find((y) => y.id === field.value)?.name ?? 'Year'}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {academicYears.map((y) => (
                          <SelectItem key={y.id} value={y.id}>
                            {y.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>

              <FormField
                label="Semester"
                required
                error={form.formState.errors.semesterId?.message}
              >
                <Controller
                  control={form.control}
                  name="semesterId"
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={(v) => v !== null && field.onChange(v)}
                    >
                      <SelectTrigger className="w-full bg-white">
                        <SelectValue>
                          {semesters.find((s) => s.id === field.value)?.code ?? 'Semester'}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {semesters.map((s) => (
                          <SelectItem key={s.id} value={s.id}>
                            {s.code}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>
            </div>

            <FormField
              label="Default Classroom"
              required
              error={form.formState.errors.defaultRoomId?.message}
            >
              <Controller
                control={form.control}
                name="defaultRoomId"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={(v) => v !== null && field.onChange(v)}
                  >
                    <SelectTrigger className="w-full bg-white">
                      <SelectValue>
                        {rooms.find((r) => r.id === field.value)?.name ?? 'Select room'}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {(campusRooms.length > 0 ? campusRooms : rooms).map((r) => (
                        <SelectItem key={r.id} value={r.id}>
                          {r.code} · {r.name} ({r.capacity} seats)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>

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
                {editingClass ? 'Save Changes' : 'Create Class'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deletingClass)}
        onOpenChange={(open) => !open && setDeletingClass(null)}
        title="Delete Class Section"
        description={`Remove class ${deletingClass?.code}?`}
        confirmLabel="Delete"
        destructive
        onConfirm={handleDelete}
      />
    </div>
  );
}
