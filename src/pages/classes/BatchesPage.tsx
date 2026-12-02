import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Eye, Pencil, Trash2 } from 'lucide-react';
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
import type { Batch } from '@/src/types';

const batchSchema = z.object({
  batchNumber: z.number().int().min(1, 'Batch number is required').max(100),
  name: z.string().trim().min(4, 'Batch title is required'),
  academicYearId: z.string().min(1, 'Select academic year'),
  majorId: z.string().min(1, 'Select major'),
  campusId: z.string().min(1, 'Select campus'),
  intakeYear: z.number().int().min(2015).max(2035),
});

type BatchFormValues = z.infer<typeof batchSchema>;

export function BatchesPage() {
  const {
    batches,
    setBatches,
    classes,
    majors,
    campuses,
    academicYears,
  } = useAcademicStore();
  const { currentUser } = useAppContext();

  const [search, setSearch] = useState('');
  const [campusFilter, setCampusFilter] = useState('ALL');
  const [majorFilter, setMajorFilter] = useState('ALL');
  const [formOpen, setFormOpen] = useState(false);
  const [editingBatch, setEditingBatch] = useState<Batch | null>(null);
  const [viewingBatch, setViewingBatch] = useState<Batch | null>(null);
  const [deletingBatch, setDeletingBatch] = useState<Batch | null>(null);

  const form = useForm<BatchFormValues>({
    resolver: zodResolver(batchSchema),
    defaultValues: {
      batchNumber: 23,
      name: '',
      academicYearId: academicYears.find((y) => y.isCurrent)?.id ?? academicYears[0]?.id ?? '',
      majorId: majors[0]?.id ?? '',
      campusId: campuses[0]?.id ?? '',
      intakeYear: 2026,
    },
  });

  const availableMajors = useMemo(() => {
    if (currentUser.role === 'DEAN' && currentUser.facultyId) {
      return majors.filter((m) => m.facultyId === currentUser.facultyId);
    }
    return majors;
  }, [majors, currentUser]);

  const filteredBatches = useMemo(() => {
    const q = search.trim().toLowerCase();
    const allowedMajorIds = new Set(availableMajors.map((m) => m.id));
    return batches.filter((b) => {
      if (!allowedMajorIds.has(b.majorId)) return false;
      const matchesCampus = campusFilter === 'ALL' || b.campusId === campusFilter;
      const matchesMajor = majorFilter === 'ALL' || b.majorId === majorFilter;
      const matchesQuery =
        !q ||
        b.name.toLowerCase().includes(q) ||
        `batch ${b.batchNumber}`.includes(q);
      return matchesCampus && matchesMajor && matchesQuery;
    });
  }, [batches, availableMajors, search, campusFilter, majorFilter]);

  const openCreate = () => {
    setEditingBatch(null);
    const defaultMajor = availableMajors[0] ?? majors[0];
    const defaultCampus = campuses[0];
    form.reset({
      batchNumber: 23,
      name: `Batch 23 – ${defaultMajor?.name ?? 'Program'} (${defaultCampus?.code.replace('WU-', '') ?? 'TK'})`,
      academicYearId: academicYears.find((y) => y.isCurrent)?.id ?? academicYears[0]?.id ?? '',
      majorId: defaultMajor?.id ?? '',
      campusId: defaultCampus?.id ?? '',
      intakeYear: 2026,
    });
    setFormOpen(true);
  };

  const openEdit = (batch: Batch) => {
    setEditingBatch(batch);
    form.reset({
      batchNumber: batch.batchNumber,
      name: batch.name,
      academicYearId: batch.academicYearId,
      majorId: batch.majorId,
      campusId: batch.campusId,
      intakeYear: batch.intakeYear,
    });
    setFormOpen(true);
  };

  const handleSave = form.handleSubmit((values) => {
    if (editingBatch) {
      setBatches((prev) =>
        prev.map((b) => (b.id === editingBatch.id ? { ...b, ...values } : b))
      );
    } else {
      const newBatch: Batch = {
        id: `batch-${Date.now()}`,
        ...values,
      };
      setBatches((prev) => [newBatch, ...prev]);
    }
    setFormOpen(false);
  });

  const handleDelete = () => {
    if (!deletingBatch) return;
    setBatches((prev) => prev.filter((b) => b.id !== deletingBatch.id));
    setDeletingBatch(null);
  };

  const columns: DataTableColumn<Batch>[] = [
    {
      key: 'batchNumber',
      header: 'Batch',
      sortable: true,
      sortValue: (r) => r.batchNumber,
      render: (r) => (
        <span className="font-mono text-xs font-semibold text-[#2E3192] tabular-nums">
          B{r.batchNumber}
        </span>
      ),
    },
    {
      key: 'name',
      header: 'Batch Title',
      sortable: true,
      sortValue: (r) => r.name,
      render: (r) => (
        <div>
          <p className="font-medium text-slate-900">{r.name}</p>
          <p className="text-xs text-slate-500 tabular-nums">
            Intake {r.intakeYear} · AY{' '}
            {academicYears.find((y) => y.id === r.academicYearId)?.name}
          </p>
        </div>
      ),
    },
    {
      key: 'major',
      header: 'Major',
      sortable: true,
      sortValue: (r) => majors.find((m) => m.id === r.majorId)?.name ?? '',
      render: (r) => {
        const major = majors.find((m) => m.id === r.majorId);
        return (
          <span className="text-xs text-slate-700">
            <span className="font-mono font-medium">{major?.code}</span> ·{' '}
            {major?.name}
          </span>
        );
      },
    },
    {
      key: 'campus',
      header: 'Campus',
      render: (r) => {
        const campus = campuses.find((c) => c.id === r.campusId);
        return (
          <span className="text-xs text-slate-700">
            <span className="font-mono font-medium">{campus?.code}</span> ·{' '}
            {campus?.name}
          </span>
        );
      },
    },
    {
      key: 'classes',
      header: 'Sections',
      align: 'right',
      render: (r) => (
        <span className="tabular-nums text-xs font-medium text-slate-700">
          {classes.filter((c) => c.batchId === r.id).length} classes
        </span>
      ),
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
            aria-label={`View ${r.name}`}
            onClick={() => setViewingBatch(r)}
          >
            <Eye className="h-4 w-4 text-slate-600" />
          </Button>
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
            aria-label={`Delete ${r.name}`}
            onClick={() => setDeletingBatch(r)}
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
        title="Batch Management"
        description="Manage academic intake batches across Western University majors and campuses."
        actions={
          <Button
            type="button"
            onClick={openCreate}
            className="h-9 bg-[#2E3192] text-white hover:bg-[#2E3192]/90"
          >
            <Plus className="h-4 w-4" />
            <span>Add Batch</span>
          </Button>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search batch number or title..."
            className="w-full sm:w-64"
          />
          <FilterDropdown
            value={campusFilter}
            onValueChange={setCampusFilter}
            options={[
              { label: 'All Campuses', value: 'ALL' },
              ...campuses.map((c) => ({ label: `${c.code} · ${c.name}`, value: c.id })),
            ]}
            className="h-9 min-w-[180px] bg-white border-slate-200"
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
            className="h-9 min-w-[180px] bg-white border-slate-200"
          />
        </div>
        <p className="text-xs text-slate-500 tabular-nums">
          {filteredBatches.length} batches
        </p>
      </div>

      <DataTable
        data={filteredBatches}
        columns={columns}
        keyExtractor={(r) => r.id}
        pageSize={8}
        emptyTitle="No batches match your filter"
        emptyDescription="Create a new intake batch or clear active filters."
      />

      {/* Create / Edit Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingBatch ? 'Edit Batch' : 'Create Batch'}
            </DialogTitle>
            <DialogDescription>
              Configure batch cohort number, major program, campus, and intake year.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FormField
                label="Batch #"
                htmlFor="batch-num"
                required
                error={form.formState.errors.batchNumber?.message}
              >
                <Input
                  id="batch-num"
                  type="number"
                  min={1}
                  {...form.register('batchNumber', { valueAsNumber: true })}
                />
              </FormField>
              <FormField
                label="Batch Title"
                htmlFor="batch-name"
                required
                error={form.formState.errors.name?.message}
                className="sm:col-span-2"
              >
                <Input
                  id="batch-name"
                  placeholder="Batch 23 – Computer Science (TK)"
                  {...form.register('name')}
                />
              </FormField>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                label="Major"
                required
                error={form.formState.errors.majorId?.message}
              >
                <Controller
                  control={form.control}
                  name="majorId"
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={(v) => v !== null && field.onChange(v)}
                    >
                      <SelectTrigger className="w-full bg-white">
                        <SelectValue placeholder="Select major">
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
                label="Campus"
                required
                error={form.formState.errors.campusId?.message}
              >
                <Controller
                  control={form.control}
                  name="campusId"
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={(v) => v !== null && field.onChange(v)}
                    >
                      <SelectTrigger className="w-full bg-white">
                        <SelectValue placeholder="Select campus">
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
                label="Intake Year"
                htmlFor="batch-intake"
                required
                error={form.formState.errors.intakeYear?.message}
              >
                <Input
                  id="batch-intake"
                  type="number"
                  {...form.register('intakeYear', { valueAsNumber: true })}
                />
              </FormField>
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
                className="bg-[#2E3192] text-white hover:bg-[#2E3192]/90"
              >
                {editingBatch ? 'Save Changes' : 'Create Batch'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* View Batch Dialog */}
      <Dialog
        open={Boolean(viewingBatch)}
        onOpenChange={(open) => !open && setViewingBatch(null)}
      >
        <DialogContent className="sm:max-w-md">
          {viewingBatch && (
            <>
              <DialogHeader>
                <DialogTitle>{viewingBatch.name}</DialogTitle>
                <DialogDescription>
                  Batch {viewingBatch.batchNumber} · Intake {viewingBatch.intakeYear}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Major</span>
                  <span className="font-medium">
                    {majors.find((m) => m.id === viewingBatch.majorId)?.name}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Campus</span>
                  <span className="font-medium">
                    {campuses.find((c) => c.id === viewingBatch.campusId)?.name}
                  </span>
                </div>
                <div className="pt-1">
                  <p className="text-xs font-semibold text-slate-700 mb-1.5">
                    Assigned Classes (Class A / B)
                  </p>
                  <ul className="space-y-1 text-xs text-slate-600">
                    {classes
                      .filter((c) => c.batchId === viewingBatch.id)
                      .map((c) => (
                        <li key={c.id} className="flex justify-between">
                          <span className="font-mono font-medium text-slate-800">
                            {c.code}
                          </span>
                          <span>Section {c.section}</span>
                        </li>
                      ))}
                    {classes.filter((c) => c.batchId === viewingBatch.id).length === 0 && (
                      <li className="text-slate-400">No class sections assigned yet.</li>
                    )}
                  </ul>
                </div>
              </div>
              <DialogFooter showCloseButton />
            </>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deletingBatch)}
        onOpenChange={(open) => !open && setDeletingBatch(null)}
        title="Delete Batch"
        description={`Remove ${deletingBatch?.name}?`}
        confirmLabel="Delete Batch"
        destructive
        onConfirm={handleDelete}
      />
    </div>
  );
}
