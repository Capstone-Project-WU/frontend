import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CheckCircle2, Plus, Pencil, Trash2 } from 'lucide-react';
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
import { formatShortDate } from '@/src/utils/formatters';
import type { Semester } from '@/src/types';

const semesterSchema = z
  .object({
    academicYearId: z.string().min(1, 'Select an academic year'),
    code: z.string().trim().min(3, 'Semester code is required (e.g. 2026-S2)'),
    name: z.string().trim().min(4, 'Semester name is required'),
    startDate: z.string().min(1, 'Start date is required'),
    endDate: z.string().min(1, 'End date is required'),
    registrationDeadline: z.string().min(1, 'Registration deadline is required'),
    status: z.enum(['ACTIVE', 'UPCOMING', 'COMPLETED']),
  })
  .refine((d) => new Date(d.endDate) > new Date(d.startDate), {
    message: 'End date must be after start date',
    path: ['endDate'],
  })
  .refine(
    (d) =>
      new Date(d.registrationDeadline) >= new Date(d.startDate) &&
      new Date(d.registrationDeadline) <= new Date(d.endDate),
    {
      message: 'Registration deadline must fall within semester dates',
      path: ['registrationDeadline'],
    }
  );

type SemesterFormValues = z.infer<typeof semesterSchema>;

export function SemestersPage() {
  const {
    semesters,
    setSemesters,
    academicYears,
    selectCurrentSemester,
  } = useAcademicStore();
  const { currentUser } = useAppContext();
  const canMutate = currentUser.role === 'SUPER_ADMIN';

  const [search, setSearch] = useState('');
  const [yearFilter, setYearFilter] = useState('ALL');
  const [formOpen, setFormOpen] = useState(false);
  const [editingSemester, setEditingSemester] = useState<Semester | null>(null);
  const [deletingSemester, setDeletingSemester] = useState<Semester | null>(null);

  const form = useForm<SemesterFormValues>({
    resolver: zodResolver(semesterSchema),
    defaultValues: {
      academicYearId: academicYears[0]?.id ?? '',
      code: '',
      name: '',
      startDate: '',
      endDate: '',
      registrationDeadline: '',
      status: 'UPCOMING',
    },
  });

  const filteredSemesters = useMemo(() => {
    const q = search.trim().toLowerCase();
    return semesters.filter((s) => {
      const matchesYear =
        yearFilter === 'ALL' || s.academicYearId === yearFilter;
      const matchesQuery =
        !q ||
        s.code.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q);
      return matchesYear && matchesQuery;
    });
  }, [semesters, search, yearFilter]);

  const openCreate = () => {
    setEditingSemester(null);
    const activeYear = academicYears.find((y) => y.isCurrent) ?? academicYears[0];
    form.reset({
      academicYearId: activeYear?.id ?? '',
      code: '2026-S2',
      name: `Semester 2 (${activeYear?.name ?? '2026–2027'})`,
      startDate: '2027-03-15',
      endDate: '2027-07-23',
      registrationDeadline: '2027-03-26',
      status: 'UPCOMING',
    });
    setFormOpen(true);
  };

  const openEdit = (sem: Semester) => {
    setEditingSemester(sem);
    form.reset({
      academicYearId: sem.academicYearId,
      code: sem.code,
      name: sem.name,
      startDate: sem.startDate,
      endDate: sem.endDate,
      registrationDeadline: sem.registrationDeadline,
      status: sem.status,
    });
    setFormOpen(true);
  };

  const handleSave = form.handleSubmit((values) => {
    if (editingSemester) {
      setSemesters((prev) =>
        prev.map((s) => (s.id === editingSemester.id ? { ...s, ...values } : s))
      );
    } else {
      const newSem: Semester = {
        id: `sem-${Date.now()}`,
        isCurrent: false,
        ...values,
      };
      setSemesters((prev) => [newSem, ...prev]);
    }
    setFormOpen(false);
  });

  const handleDelete = () => {
    if (!deletingSemester) return;
    setSemesters((prev) => prev.filter((s) => s.id !== deletingSemester.id));
    setDeletingSemester(null);
  };

  const columns: DataTableColumn<Semester>[] = [
    {
      key: 'code',
      header: 'Code',
      sortable: true,
      sortValue: (r) => r.code,
      render: (r) => (
        <span className="font-mono text-xs font-semibold text-[#2E3192]">
          {r.code}
        </span>
      ),
    },
    {
      key: 'name',
      header: 'Semester',
      sortable: true,
      sortValue: (r) => r.name,
      render: (r) => (
        <div className="flex items-center gap-2">
          <span className="font-medium text-slate-900">{r.name}</span>
          {r.isCurrent && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#2E3192]">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Current</span>
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'year',
      header: 'Academic Year',
      render: (r) => (
        <span className="tabular-nums text-xs text-slate-600">
          {academicYears.find((y) => y.id === r.academicYearId)?.name ?? '—'}
        </span>
      ),
    },
    {
      key: 'dates',
      header: 'Term Window',
      sortable: true,
      sortValue: (r) => r.startDate,
      render: (r) => (
        <span className="tabular-nums text-xs text-slate-700">
          {formatShortDate(r.startDate)} – {formatShortDate(r.endDate)}
        </span>
      ),
    },
    {
      key: 'regDeadline',
      header: 'Reg. Deadline',
      render: (r) => (
        <span className="tabular-nums text-xs text-slate-600">
          {formatShortDate(r.registrationDeadline)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (r) => (
        <div className="inline-flex items-center justify-end gap-1.5">
          {!r.isCurrent && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => selectCurrentSemester(r.id)}
              className="h-7 text-xs bg-white"
            >
              Set Active
            </Button>
          )}
          {canMutate && (
            <>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`Edit ${r.name}`}
                onClick={() => openEdit(r)}
              >
                <Pencil className="h-4 w-4 text-slate-600" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                disabled={r.isCurrent}
                aria-label={`Delete ${r.name}`}
                onClick={() => setDeletingSemester(r)}
              >
                <Trash2 className="h-4 w-4 text-red-600" />
              </Button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Semester Management"
        description="Configure semester term dates, registration cutoffs, and active scheduling semester."
        actions={
          canMutate && (
            <Button
              type="button"
              onClick={openCreate}
              className="h-9 bg-[#2E3192] text-white hover:bg-[#2E3192]/90"
            >
              <Plus className="h-4 w-4" />
              <span>Add Semester</span>
            </Button>
          )
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search semester code or name..."
            className="w-full sm:w-64"
          />
          <FilterDropdown
            value={yearFilter}
            onValueChange={setYearFilter}
            options={[
              { label: 'All Academic Years', value: 'ALL' },
              ...academicYears.map((y) => ({ label: `AY ${y.name}`, value: y.id })),
            ]}
            className="h-9 min-w-[180px] bg-white border-slate-200"
          />
        </div>
        <p className="text-xs text-slate-500 tabular-nums">
          {filteredSemesters.length} semesters
        </p>
      </div>

      <DataTable
        data={filteredSemesters}
        columns={columns}
        keyExtractor={(r) => r.id}
        pageSize={8}
      />

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingSemester ? 'Edit Semester' : 'Create Semester'}
            </DialogTitle>
            <DialogDescription>
              Configure semester dates and add/drop registration deadline.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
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
                      <SelectValue placeholder="Select year">
                        {academicYears.find((y) => y.id === field.value)?.name ??
                          'Select academic year'}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {academicYears.map((y) => (
                        <SelectItem key={y.id} value={y.id}>
                          AY {y.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FormField
                label="Code"
                htmlFor="sem-code"
                required
                error={form.formState.errors.code?.message}
              >
                <Input id="sem-code" placeholder="2026-S2" {...form.register('code')} />
              </FormField>
              <FormField
                label="Semester Title"
                htmlFor="sem-name"
                required
                error={form.formState.errors.name?.message}
                className="sm:col-span-2"
              >
                <Input
                  id="sem-name"
                  placeholder="Semester 2 (2026–2027)"
                  {...form.register('name')}
                />
              </FormField>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FormField
                label="Start Date"
                htmlFor="sem-start"
                required
                error={form.formState.errors.startDate?.message}
              >
                <Input id="sem-start" type="date" {...form.register('startDate')} />
              </FormField>
              <FormField
                label="End Date"
                htmlFor="sem-end"
                required
                error={form.formState.errors.endDate?.message}
              >
                <Input id="sem-end" type="date" {...form.register('endDate')} />
              </FormField>
              <FormField
                label="Reg. Deadline"
                htmlFor="sem-reg"
                required
                error={form.formState.errors.registrationDeadline?.message}
              >
                <Input
                  id="sem-reg"
                  type="date"
                  {...form.register('registrationDeadline')}
                />
              </FormField>
            </div>

            <FormField
              label="Status"
              required
              error={form.formState.errors.status?.message}
            >
              <Controller
                control={form.control}
                name="status"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={(v) =>
                      v !== null &&
                      field.onChange(v as 'ACTIVE' | 'UPCOMING' | 'COMPLETED')
                    }
                  >
                    <SelectTrigger className="w-full bg-white">
                      <SelectValue>{field.value}</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ACTIVE">ACTIVE</SelectItem>
                      <SelectItem value="UPCOMING">UPCOMING</SelectItem>
                      <SelectItem value="COMPLETED">COMPLETED</SelectItem>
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
                {editingSemester ? 'Save Changes' : 'Create Semester'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deletingSemester)}
        onOpenChange={(open) => !open && setDeletingSemester(null)}
        title="Delete Semester"
        description={`Remove ${deletingSemester?.name}?`}
        confirmLabel="Delete"
        destructive
        onConfirm={handleDelete}
      />
    </div>
  );
}
