import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Eye, Pencil, Trash2, MapPin } from 'lucide-react';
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
import type { Major } from '@/src/types';

const majorSchema = z.object({
  code: z.string().trim().min(2, 'Major code is required').max(10),
  name: z.string().trim().min(3, 'Major name is required'),
  departmentId: z.string().min(1, 'Select a department'),
  degreeLevel: z.enum(['Bachelor', 'Associate', 'Master']),
  durationYears: z.number().int().min(1).max(6),
  campusIds: z.array(z.string()).min(1, 'Assign at least one campus'),
  isActive: z.boolean(),
});

type MajorFormValues = z.infer<typeof majorSchema>;

export function MajorsPage() {
  const { majors, setMajors, departments, faculties, campuses } = useAcademicStore();

  const [search, setSearch] = useState('');
  const [facultyFilter, setFacultyFilter] = useState('ALL');
  const [campusFilter, setCampusFilter] = useState('ALL');

  const [formOpen, setFormOpen] = useState(false);
  const [editingMajor, setEditingMajor] = useState<Major | null>(null);
  const [assignMajor, setAssignMajor] = useState<Major | null>(null);
  const [assignCampusIds, setAssignCampusIds] = useState<string[]>([]);
  const [viewingMajor, setViewingMajor] = useState<Major | null>(null);
  const [deletingMajor, setDeletingMajor] = useState<Major | null>(null);

  const form = useForm<MajorFormValues>({
    resolver: zodResolver(majorSchema),
    defaultValues: {
      code: '',
      name: '',
      departmentId: departments[0]?.id ?? '',
      degreeLevel: 'Bachelor',
      durationYears: 4,
      campusIds: campuses[0] ? [campuses[0].id] : [],
      isActive: true,
    },
  });

  const filteredMajors = useMemo(() => {
    const q = search.trim().toLowerCase();
    return majors.filter((m) => {
      const matchesFaculty =
        facultyFilter === 'ALL' || m.facultyId === facultyFilter;
      const matchesCampus =
        campusFilter === 'ALL' || m.campusIds.includes(campusFilter);
      const matchesQuery =
        !q ||
        m.code.toLowerCase().includes(q) ||
        m.name.toLowerCase().includes(q);
      return matchesFaculty && matchesCampus && matchesQuery;
    });
  }, [majors, search, facultyFilter, campusFilter]);

  const openCreate = () => {
    setEditingMajor(null);
    form.reset({
      code: '',
      name: '',
      departmentId: departments[0]?.id ?? '',
      degreeLevel: 'Bachelor',
      durationYears: 4,
      campusIds: campuses[0] ? [campuses[0].id] : [],
      isActive: true,
    });
    setFormOpen(true);
  };

  const openEdit = (major: Major) => {
    setEditingMajor(major);
    form.reset({
      code: major.code,
      name: major.name,
      departmentId: major.departmentId,
      degreeLevel: major.degreeLevel,
      durationYears: major.durationYears,
      campusIds: major.campusIds,
      isActive: major.isActive,
    });
    setFormOpen(true);
  };

  const openAssignCampuses = (major: Major) => {
    setAssignMajor(major);
    setAssignCampusIds(major.campusIds);
  };

  const saveCampusAssignments = () => {
    if (!assignMajor || assignCampusIds.length === 0) return;
    setMajors((prev) =>
      prev.map((m) =>
        m.id === assignMajor.id ? { ...m, campusIds: assignCampusIds } : m
      )
    );
    setAssignMajor(null);
  };

  const handleSave = form.handleSubmit((values) => {
    const dept = departments.find((d) => d.id === values.departmentId);
    const facultyId = dept?.facultyId ?? faculties[0]?.id ?? '';

    if (editingMajor) {
      setMajors((prev) =>
        prev.map((m) =>
          m.id === editingMajor.id ? { ...m, ...values, facultyId } : m
        )
      );
    } else {
      const newMajor: Major = {
        id: `maj-${Date.now()}`,
        facultyId,
        ...values,
      };
      setMajors((prev) => [newMajor, ...prev]);
    }
    setFormOpen(false);
  });

  const handleDelete = () => {
    if (!deletingMajor) return;
    setMajors((prev) => prev.filter((m) => m.id !== deletingMajor.id));
    setDeletingMajor(null);
  };

  const columns: DataTableColumn<Major>[] = [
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
      header: 'Major',
      sortable: true,
      sortValue: (r) => r.name,
      render: (r) => (
        <div>
          <p className="font-medium text-slate-900">{r.name}</p>
          <p className="text-xs text-slate-500">
            {r.degreeLevel} · {r.durationYears} Years
          </p>
        </div>
      ),
    },
    {
      key: 'faculty',
      header: 'Department & Faculty',
      render: (r) => {
        const dept = departments.find((d) => d.id === r.departmentId);
        const fac = faculties.find((f) => f.id === r.facultyId);
        return (
          <div className="text-xs">
            <p className="font-medium text-slate-800">{dept?.name}</p>
            <p className="text-slate-500">{fac?.code}</p>
          </div>
        );
      },
    },
    {
      key: 'campuses',
      header: 'Assigned Campuses',
      render: (r) => {
        const assignedCodes = r.campusIds
          .map((cid) => campuses.find((c) => c.id === cid)?.code)
          .filter(Boolean);
        return (
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs text-slate-700">
              {assignedCodes.join(', ') || 'None'}
            </span>
            <button
              type="button"
              onClick={() => openAssignCampuses(r)}
              className="text-xs font-medium text-[#2E3192] hover:underline whitespace-nowrap"
            >
              Assign
            </button>
          </div>
        );
      },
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
            aria-label={`View ${r.name}`}
            onClick={() => setViewingMajor(r)}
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
            onClick={() => setDeletingMajor(r)}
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
        title="Major Management"
        description="Manage degree majors, academic durations, and assign programs to Western University campuses."
        actions={
          <Button
            type="button"
            onClick={openCreate}
            className="h-9 bg-[#2E3192] text-white hover:bg-[#2E3192]/90"
          >
            <Plus className="h-4 w-4" />
            <span>Add Major</span>
          </Button>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search major code or title..."
            className="w-full sm:w-64"
          />
          <FilterDropdown
            value={facultyFilter}
            onValueChange={setFacultyFilter}
            options={[
              { label: 'All Faculties', value: 'ALL' },
              ...faculties.map((f) => ({ label: `${f.code} · ${f.name}`, value: f.id })),
            ]}
            className="h-9 min-w-[180px] bg-white border-slate-200"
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
        </div>
        <p className="text-xs text-slate-500 tabular-nums">
          {filteredMajors.length} of {majors.length} majors
        </p>
      </div>

      <DataTable
        data={filteredMajors}
        columns={columns}
        keyExtractor={(r) => r.id}
        pageSize={8}
      />

      {/* Create / Edit Major */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingMajor ? 'Edit Major' : 'Create Major'}
            </DialogTitle>
            <DialogDescription>
              Configure major program details and select offered campuses.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FormField
                label="Code"
                htmlFor="maj-code"
                required
                error={form.formState.errors.code?.message}
              >
                <Input id="maj-code" placeholder="CS" {...form.register('code')} />
              </FormField>
              <FormField
                label="Major Name"
                htmlFor="maj-name"
                required
                error={form.formState.errors.name?.message}
                className="sm:col-span-2"
              >
                <Input
                  id="maj-name"
                  placeholder="Computer Science"
                  {...form.register('name')}
                />
              </FormField>
            </div>

            <FormField
              label="Department"
              required
              error={form.formState.errors.departmentId?.message}
            >
              <Controller
                control={form.control}
                name="departmentId"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={(v) => v !== null && field.onChange(v)}
                  >
                    <SelectTrigger className="w-full bg-white">
                      <SelectValue placeholder="Select department">
                        {departments.find((d) => d.id === field.value)?.name ??
                          'Select department'}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {departments.map((d) => (
                        <SelectItem key={d.id} value={d.id}>
                          {d.code} · {d.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                label="Degree Level"
                required
                error={form.formState.errors.degreeLevel?.message}
              >
                <Controller
                  control={form.control}
                  name="degreeLevel"
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={(v) =>
                        v !== null &&
                        field.onChange(v as 'Bachelor' | 'Associate' | 'Master')
                      }
                    >
                      <SelectTrigger className="w-full bg-white">
                        <SelectValue>{field.value}</SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Associate">Associate</SelectItem>
                        <SelectItem value="Bachelor">Bachelor</SelectItem>
                        <SelectItem value="Master">Master</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>

              <FormField
                label="Duration (Years)"
                htmlFor="maj-duration"
                required
                error={form.formState.errors.durationYears?.message}
              >
                <Input
                  id="maj-duration"
                  type="number"
                  min={1}
                  max={6}
                  {...form.register('durationYears', { valueAsNumber: true })}
                />
              </FormField>
            </div>

            <FormField
              label="Assigned Campuses"
              required
              error={form.formState.errors.campusIds?.message}
            >
              <Controller
                control={form.control}
                name="campusIds"
                render={({ field }) => (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {campuses.map((campus) => {
                      const checked = field.value.includes(campus.id);
                      return (
                        <label
                          key={campus.id}
                          className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs cursor-pointer transition-colors ${
                            checked
                              ? 'border-[#2E3192] bg-[#2E3192]/5 text-slate-900 font-medium'
                              : 'border-slate-200 text-slate-600'
                          }`}
                        >
                          <input
                            type="checkbox"
                            className="h-3.5 w-3.5 accent-[#2E3192]"
                            checked={checked}
                            onChange={() => {
                              const next = checked
                                ? field.value.filter((id) => id !== campus.id)
                                : [...field.value, campus.id];
                              field.onChange(next);
                            }}
                          />
                          <span className="truncate">
                            {campus.code} · {campus.name}
                          </span>
                        </label>
                      );
                    })}
                  </div>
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
                {editingMajor ? 'Save Changes' : 'Create Major'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dedicated Assign Campuses Modal */}
      <Dialog
        open={Boolean(assignMajor)}
        onOpenChange={(open) => !open && setAssignMajor(null)}
      >
        <DialogContent className="sm:max-w-md">
          {assignMajor && (
            <>
              <DialogHeader>
                <DialogTitle>Assign Campuses · {assignMajor.code}</DialogTitle>
                <DialogDescription>
                  Select the Western University campuses offering {assignMajor.name}.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-2 py-1">
                {campuses.map((campus) => {
                  const checked = assignCampusIds.includes(campus.id);
                  return (
                    <label
                      key={campus.id}
                      className={`flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-sm cursor-pointer transition-colors ${
                        checked
                          ? 'border-[#2E3192] bg-[#2E3192]/5'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          className="h-4 w-4 accent-[#2E3192]"
                          checked={checked}
                          onChange={() => {
                            setAssignCampusIds((prev) =>
                              checked
                                ? prev.filter((id) => id !== campus.id)
                                : [...prev, campus.id]
                            );
                          }}
                        />
                        <div className="min-w-0">
                          <p className="font-medium text-slate-900 truncate">
                            {campus.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            {campus.code} · {campus.district}
                          </p>
                        </div>
                      </div>
                      <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
                    </label>
                  );
                })}
                {assignCampusIds.length === 0 && (
                  <p className="text-xs font-medium text-red-600">
                    Select at least one campus before saving.
                  </p>
                )}
              </div>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setAssignMajor(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  disabled={assignCampusIds.length === 0}
                  onClick={saveCampusAssignments}
                  className="bg-[#2E3192] text-white hover:bg-[#2E3192]/90"
                >
                  Save Campus Assignment
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* View Major Details */}
      <Dialog
        open={Boolean(viewingMajor)}
        onOpenChange={(open) => !open && setViewingMajor(null)}
      >
        <DialogContent className="sm:max-w-md">
          {viewingMajor && (
            <>
              <DialogHeader>
                <DialogTitle>{viewingMajor.name}</DialogTitle>
                <DialogDescription>
                  {viewingMajor.code} · {viewingMajor.degreeLevel} ({viewingMajor.durationYears} Years)
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Department</span>
                  <span className="font-medium">
                    {departments.find((d) => d.id === viewingMajor.departmentId)?.name}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Faculty</span>
                  <span className="font-medium">
                    {faculties.find((f) => f.id === viewingMajor.facultyId)?.name}
                  </span>
                </div>
                <div className="pt-1">
                  <p className="text-xs font-semibold text-slate-700 mb-1.5">
                    Offered Campuses
                  </p>
                  <ul className="space-y-1 text-xs text-slate-600">
                    {viewingMajor.campusIds.map((cid) => {
                      const c = campuses.find((cam) => cam.id === cid);
                      return (
                        <li key={cid}>
                          {c?.code} · {c?.name}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
              <DialogFooter showCloseButton />
            </>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deletingMajor)}
        onOpenChange={(open) => !open && setDeletingMajor(null)}
        title="Delete Major"
        description={`Remove ${deletingMajor?.name} from the academic catalog?`}
        confirmLabel="Delete Major"
        destructive
        onConfirm={handleDelete}
      />
    </div>
  );
}
