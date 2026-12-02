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
  StatusBadge,
  ConfirmDialog,
} from '@/src/components/common';
import { DataTable, type DataTableColumn } from '@/src/components/tables/DataTable';
import { FormField } from '@/src/components/forms/FormField';
import { useAcademicStore } from '@/src/hooks/useAcademicStore';
import type { Department } from '@/src/types';

const departmentSchema = z.object({
  code: z.string().trim().min(2, 'Department code is required').max(10),
  name: z.string().trim().min(4, 'Department name must be at least 4 characters'),
  facultyId: z.string().min(1, 'Please select a parent faculty'),
  headName: z.string().trim().min(3, 'Department head name is required'),
  isActive: z.boolean(),
});

type DepartmentFormValues = z.infer<typeof departmentSchema>;

export function DepartmentsPage() {
  const { departments, setDepartments, faculties, majors } = useAcademicStore();

  const [search, setSearch] = useState('');
  const [facultyFilter, setFacultyFilter] = useState('ALL');
  const [formOpen, setFormOpen] = useState(false);
  const [editingDept, setEditingDept] = useState<Department | null>(null);
  const [viewingDept, setViewingDept] = useState<Department | null>(null);
  const [deletingDept, setDeletingDept] = useState<Department | null>(null);

  const form = useForm<DepartmentFormValues>({
    resolver: zodResolver(departmentSchema),
    defaultValues: {
      code: '',
      name: '',
      facultyId: faculties[0]?.id ?? '',
      headName: '',
      isActive: true,
    },
  });

  const filteredDepartments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return departments.filter((d) => {
      const matchesFaculty =
        facultyFilter === 'ALL' || d.facultyId === facultyFilter;
      const matchesQuery =
        !q ||
        d.code.toLowerCase().includes(q) ||
        d.name.toLowerCase().includes(q) ||
        d.headName.toLowerCase().includes(q);
      return matchesFaculty && matchesQuery;
    });
  }, [departments, search, facultyFilter]);

  const openCreate = () => {
    setEditingDept(null);
    form.reset({
      code: '',
      name: '',
      facultyId: faculties[0]?.id ?? '',
      headName: '',
      isActive: true,
    });
    setFormOpen(true);
  };

  const openEdit = (dept: Department) => {
    setEditingDept(dept);
    form.reset({
      code: dept.code,
      name: dept.name,
      facultyId: dept.facultyId,
      headName: dept.headName,
      isActive: dept.isActive,
    });
    setFormOpen(true);
  };

  const handleSave = form.handleSubmit((values) => {
    if (editingDept) {
      setDepartments((prev) =>
        prev.map((d) => (d.id === editingDept.id ? { ...d, ...values } : d))
      );
    } else {
      const newDept: Department = {
        id: `dept-${Date.now()}`,
        ...values,
      };
      setDepartments((prev) => [newDept, ...prev]);
    }
    setFormOpen(false);
  });

  const handleDelete = () => {
    if (!deletingDept) return;
    setDepartments((prev) => prev.filter((d) => d.id !== deletingDept.id));
    setDeletingDept(null);
  };

  const columns: DataTableColumn<Department>[] = [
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
      header: 'Department Name',
      sortable: true,
      sortValue: (r) => r.name,
      render: (r) => <span className="font-medium text-slate-900">{r.name}</span>,
    },
    {
      key: 'faculty',
      header: 'Faculty',
      sortable: true,
      sortValue: (r) =>
        faculties.find((f) => f.id === r.facultyId)?.code ?? '',
      render: (r) => {
        const fac = faculties.find((f) => f.id === r.facultyId);
        return (
          <span className="text-xs text-slate-600">
            <span className="font-mono font-medium text-slate-800">{fac?.code}</span>
            {' · '}
            {fac?.name}
          </span>
        );
      },
    },
    {
      key: 'headName',
      header: 'Department Head',
      sortable: true,
      sortValue: (r) => r.headName,
      render: (r) => <span>{r.headName}</span>,
    },
    {
      key: 'majors',
      header: 'Majors',
      align: 'right',
      render: (r) => (
        <span className="tabular-nums font-medium">
          {majors.filter((m) => m.departmentId === r.id).length}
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
            aria-label={`View ${r.name}`}
            onClick={() => setViewingDept(r)}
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
            onClick={() => setDeletingDept(r)}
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
        title="Department Management"
        description="Manage academic departments, department heads, and faculty hierarchy."
        actions={
          <Button
            type="button"
            onClick={openCreate}
            className="h-9 bg-[#2E3192] text-white hover:bg-[#2E3192]/90"
          >
            <Plus className="h-4 w-4" />
            <span>Add Department</span>
          </Button>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search department code, name, or head..."
            className="w-full sm:w-72"
          />
          <FilterDropdown
            value={facultyFilter}
            onValueChange={setFacultyFilter}
            options={[
              { label: 'All Faculties', value: 'ALL' },
              ...faculties.map((f) => ({ label: `${f.code} · ${f.name}`, value: f.id })),
            ]}
            className="h-9 min-w-[200px] bg-white border-slate-200"
          />
        </div>
        <p className="text-xs text-slate-500 tabular-nums">
          {filteredDepartments.length} of {departments.length} departments
        </p>
      </div>

      <DataTable
        data={filteredDepartments}
        columns={columns}
        keyExtractor={(r) => r.id}
        pageSize={8}
        emptyTitle="No departments match your criteria"
        emptyDescription="Try selecting another faculty filter or add a new department."
      />

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingDept ? 'Edit Department' : 'Create Department'}
            </DialogTitle>
            <DialogDescription>
              Assign the department to a parent faculty and specify its head.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FormField
                label="Code"
                htmlFor="dept-code"
                required
                error={form.formState.errors.code?.message}
              >
                <Input id="dept-code" placeholder="DCS" {...form.register('code')} />
              </FormField>
              <FormField
                label="Department Name"
                htmlFor="dept-name"
                required
                error={form.formState.errors.name?.message}
                className="sm:col-span-2"
              >
                <Input
                  id="dept-name"
                  placeholder="Department of Computer Science"
                  {...form.register('name')}
                />
              </FormField>
            </div>

            <FormField
              label="Parent Faculty"
              required
              error={form.formState.errors.facultyId?.message}
            >
              <Controller
                control={form.control}
                name="facultyId"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={(v) => v !== null && field.onChange(v)}
                  >
                    <SelectTrigger className="w-full bg-white">
                      <SelectValue placeholder="Select faculty">
                        {faculties.find((f) => f.id === field.value)?.name ??
                          'Select faculty'}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {faculties.map((f) => (
                        <SelectItem key={f.id} value={f.id}>
                          {f.code} · {f.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>

            <FormField
              label="Department Head"
              htmlFor="dept-head"
              required
              error={form.formState.errors.headName?.message}
            >
              <Input
                id="dept-head"
                placeholder="Mr. Rithy Sreng"
                {...form.register('headName')}
              />
            </FormField>

            <label className="flex items-center gap-2.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                className="h-4 w-4 accent-[#2E3192]"
                {...form.register('isActive')}
              />
              <span>Department is Active</span>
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
                {editingDept ? 'Save Changes' : 'Create Department'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(viewingDept)}
        onOpenChange={(open) => !open && setViewingDept(null)}
      >
        <DialogContent className="sm:max-w-md">
          {viewingDept && (
            <>
              <DialogHeader>
                <DialogTitle>{viewingDept.name}</DialogTitle>
                <DialogDescription>
                  {viewingDept.code} · Head: {viewingDept.headName}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Faculty</span>
                  <span className="font-medium text-right">
                    {faculties.find((f) => f.id === viewingDept.facultyId)?.name}
                  </span>
                </div>
                <div className="pt-1">
                  <p className="text-xs font-semibold text-slate-700 mb-2">
                    Majors in this Department
                  </p>
                  <ul className="space-y-1 text-xs text-slate-600">
                    {majors
                      .filter((m) => m.departmentId === viewingDept.id)
                      .map((m) => (
                        <li key={m.id} className="flex justify-between">
                          <span>{m.name}</span>
                          <span className="font-mono text-slate-500">{m.code}</span>
                        </li>
                      ))}
                  </ul>
                </div>
              </div>
              <DialogFooter showCloseButton />
            </>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deletingDept)}
        onOpenChange={(open) => !open && setDeletingDept(null)}
        title="Delete Department"
        description={`Are you sure you want to delete ${deletingDept?.name}?`}
        confirmLabel="Delete Department"
        destructive
        onConfirm={handleDelete}
      />
    </div>
  );
}
