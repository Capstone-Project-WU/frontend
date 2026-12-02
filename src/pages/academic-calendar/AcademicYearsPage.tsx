import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  CalendarRange,
  CheckCircle2,
  Plus,
  Pencil,
  Trash2,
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
  StatusBadge,
  ConfirmDialog,
  FilterDropdown,
} from '@/src/components/common';
import { FormField } from '@/src/components/forms/FormField';
import { useAcademicStore } from '@/src/hooks/useAcademicStore';
import { useAppContext } from '@/src/hooks/useAuth';
import { formatShortDate } from '@/src/utils/formatters';
import type { AcademicYear } from '@/src/types';

const academicYearSchema = z
  .object({
    name: z.string().trim().min(4, 'Academic year label required (e.g. 2027–2028)'),
    startDate: z.string().min(1, 'Start date is required'),
    endDate: z.string().min(1, 'End date is required'),
    status: z.enum(['ACTIVE', 'UPCOMING', 'ARCHIVED']),
  })
  .refine((data) => new Date(data.endDate) > new Date(data.startDate), {
    message: 'End date must be after start date',
    path: ['endDate'],
  });

type AcademicYearFormValues = z.infer<typeof academicYearSchema>;

export function AcademicYearsPage() {
  const {
    academicYears,
    setAcademicYears,
    selectCurrentAcademicYear,
    semesters,
  } = useAcademicStore();
  const { currentUser } = useAppContext();
  const canMutate = currentUser.role === 'SUPER_ADMIN';

  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingYear, setEditingYear] = useState<AcademicYear | null>(null);
  const [deletingYear, setDeletingYear] = useState<AcademicYear | null>(null);

  const currentYear = academicYears.find((y) => y.isCurrent) ?? academicYears[0];

  const form = useForm<AcademicYearFormValues>({
    resolver: zodResolver(academicYearSchema),
    defaultValues: {
      name: '',
      startDate: '',
      endDate: '',
      status: 'UPCOMING',
    },
  });

  const filteredYears = useMemo(() => {
    const q = search.trim().toLowerCase();
    return academicYears.filter((y) => !q || y.name.toLowerCase().includes(q));
  }, [academicYears, search]);

  const openCreate = () => {
    setEditingYear(null);
    form.reset({
      name: '2027–2028',
      startDate: '2027-10-11',
      endDate: '2028-08-11',
      status: 'UPCOMING',
    });
    setFormOpen(true);
  };

  const openEdit = (year: AcademicYear) => {
    setEditingYear(year);
    form.reset({
      name: year.name,
      startDate: year.startDate,
      endDate: year.endDate,
      status: year.status,
    });
    setFormOpen(true);
  };

  const handleSave = form.handleSubmit((values) => {
    if (editingYear) {
      setAcademicYears((prev) =>
        prev.map((y) => (y.id === editingYear.id ? { ...y, ...values } : y))
      );
    } else {
      const newYear: AcademicYear = {
        id: `ay-${Date.now()}`,
        isCurrent: false,
        ...values,
      };
      setAcademicYears((prev) => [newYear, ...prev]);
    }
    setFormOpen(false);
  });

  const handleDelete = () => {
    if (!deletingYear) return;
    setAcademicYears((prev) => prev.filter((y) => y.id !== deletingYear.id));
    setDeletingYear(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Academic Years"
        description="Manage Western University academic year cycles and select the active institutional year."
        actions={
          canMutate && (
            <Button
              type="button"
              onClick={openCreate}
              className="h-9 bg-[#2E3192] text-white hover:bg-[#2E3192]/90"
            >
              <Plus className="h-4 w-4" />
              <span>Add Academic Year</span>
            </Button>
          )
        }
      />

      {/* Current Academic Year Selector Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#2E3192]/10 text-[#2E3192]">
            <CalendarRange className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">
              Current Active Academic Year
            </p>
            <p className="text-lg font-bold text-slate-900 tabular-nums">
              {currentYear?.name ?? '—'}
            </p>
            {currentYear && (
              <p className="text-xs text-slate-500 tabular-nums">
                {formatShortDate(currentYear.startDate)} –{' '}
                {formatShortDate(currentYear.endDate)}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="text-xs font-medium text-slate-600 whitespace-nowrap">
            Switch Active Year:
          </span>
          <FilterDropdown
            value={currentYear?.id ?? ''}
            onValueChange={selectCurrentAcademicYear}
            options={academicYears.map((y) => ({
              label: `AY ${y.name}`,
              value: y.id,
            }))}
            className="h-9 min-w-[170px] bg-white border-slate-200"
          />
        </div>
      </div>

      <div className="flex items-center justify-between gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search academic year..."
          className="w-full sm:w-64"
        />
        <p className="text-xs text-slate-500 tabular-nums">
          {filteredYears.length} academic years configured
        </p>
      </div>

      {/* Chronological Cards */}
      <div className="space-y-3">
        {filteredYears.map((year) => {
          const semCount = semesters.filter(
            (s) => s.academicYearId === year.id
          ).length;
          return (
            <div
              key={year.id}
              className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-slate-200 bg-white p-4 sm:px-5"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h2 className="text-base font-bold text-slate-900 tabular-nums">
                    Academic Year {year.name}
                  </h2>
                  <StatusBadge status={year.status} />
                  {year.isCurrent && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#2E3192]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Current</span>
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 tabular-nums">
                  {formatShortDate(year.startDate)} – {formatShortDate(year.endDate)} ·{' '}
                  {semCount} {semCount === 1 ? 'semester' : 'semesters'} linked
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {!year.isCurrent && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => selectCurrentAcademicYear(year.id)}
                    className="h-8 text-xs bg-white"
                  >
                    Set as Current
                  </Button>
                )}
                {canMutate && (
                  <>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Edit ${year.name}`}
                      onClick={() => openEdit(year)}
                    >
                      <Pencil className="h-4 w-4 text-slate-600" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      disabled={year.isCurrent}
                      aria-label={`Delete ${year.name}`}
                      onClick={() => setDeletingYear(year)}
                    >
                      <Trash2 className="h-4 w-4 text-red-600" />
                    </Button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Create / Edit Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingYear ? 'Edit Academic Year' : 'Add Academic Year'}
            </DialogTitle>
            <DialogDescription>
              Define the institutional start and end dates for the academic cycle.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <FormField
              label="Academic Year Label"
              htmlFor="ay-name"
              required
              error={form.formState.errors.name?.message}
            >
              <Input id="ay-name" placeholder="2027–2028" {...form.register('name')} />
            </FormField>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                label="Start Date"
                htmlFor="ay-start"
                required
                error={form.formState.errors.startDate?.message}
              >
                <Input id="ay-start" type="date" {...form.register('startDate')} />
              </FormField>
              <FormField
                label="End Date"
                htmlFor="ay-end"
                required
                error={form.formState.errors.endDate?.message}
              >
                <Input id="ay-end" type="date" {...form.register('endDate')} />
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
                      field.onChange(v as 'ACTIVE' | 'UPCOMING' | 'ARCHIVED')
                    }
                  >
                    <SelectTrigger className="w-full bg-white">
                      <SelectValue>{field.value}</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ACTIVE">ACTIVE</SelectItem>
                      <SelectItem value="UPCOMING">UPCOMING</SelectItem>
                      <SelectItem value="ARCHIVED">ARCHIVED</SelectItem>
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
                {editingYear ? 'Save Changes' : 'Create Academic Year'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deletingYear)}
        onOpenChange={(open) => !open && setDeletingYear(null)}
        title="Delete Academic Year"
        description={`Remove Academic Year ${deletingYear?.name}?`}
        confirmLabel="Delete"
        destructive
        onConfirm={handleDelete}
      />
    </div>
  );
}
