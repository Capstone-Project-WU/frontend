import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Plus,
  Eye,
  EyeOff,
  Pencil,
  Trash2,
  Mail,
  CheckCircle2,
  KeyRound,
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
  StatusBadge,
  ConfirmDialog,
} from '@/src/components/common';
import { DataTable, type DataTableColumn } from '@/src/components/tables/DataTable';
import { FormField } from '@/src/components/forms/FormField';
import { useAcademicStore } from '@/src/hooks/useAcademicStore';
import { useAppContext } from '@/src/hooks/useAuth';
import type { Faculty, UserAccount } from '@/src/types';

const facultySchema = z.object({
  code: z.string().trim().min(2, 'Code is required (e.g. FCST)').max(10),
  name: z.string().trim().min(4, 'Faculty name must be at least 4 characters'),
  deanName: z.string().trim().min(3, 'Dean full name is required'),
  email: z.string().trim().email('Enter a valid university email address'),
  isActive: z.boolean(),
  createDeanAccount: z.boolean(),
  deanPassword: z.string().optional(),
  deanCampusId: z.string().optional(),
});

type FacultyFormValues = z.infer<typeof facultySchema>;

export function FacultiesPage() {
  const { faculties, setFaculties, departments, majors, campuses } =
    useAcademicStore();
  const { currentUser, allUsers, setAllUsers, setUserPassword } = useAppContext();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [notice, setNotice] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingFaculty, setEditingFaculty] = useState<Faculty | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [viewingFaculty, setViewingFaculty] = useState<Faculty | null>(null);
  const [deletingFaculty, setDeletingFaculty] = useState<Faculty | null>(null);

  const form = useForm<FacultyFormValues>({
    resolver: zodResolver(facultySchema),
    defaultValues: {
      code: '',
      name: '',
      deanName: '',
      email: '',
      isActive: true,
      createDeanAccount: false,
      deanPassword: 'western2026',
      deanCampusId: campuses[0]?.id ?? '',
    },
  });

  const watchedCreateDeanAccount = form.watch('createDeanAccount');
  const watchedEmail = form.watch('email');
  const watchedCode = form.watch('code');

  const findLinkedDeanUser = (fac: Faculty): UserAccount | undefined =>
    allUsers.find(
      (u) =>
        u.id === fac.deanId ||
        (u.role === 'DEAN' && u.facultyId === fac.id) ||
        u.email.toLowerCase() === fac.email.toLowerCase()
    );

  const filteredFaculties = useMemo(() => {
    const q = search.trim().toLowerCase();
    return faculties.filter((f) => {
      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'ACTIVE' ? f.isActive : !f.isActive);
      const matchesQuery =
        !q ||
        f.code.toLowerCase().includes(q) ||
        f.name.toLowerCase().includes(q) ||
        f.deanName.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [faculties, search, statusFilter]);

  const openCreate = () => {
    setEditingFaculty(null);
    setShowPassword(false);
    form.reset({
      code: '',
      name: '',
      deanName: '',
      email: '',
      isActive: true,
      createDeanAccount: false,
      deanPassword: 'western2026',
      deanCampusId: campuses[0]?.id ?? '',
    });
    setFormOpen(true);
  };

  const openEdit = (faculty: Faculty) => {
    setEditingFaculty(faculty);
    setShowPassword(false);
    form.reset({
      code: faculty.code,
      name: faculty.name,
      deanName: faculty.deanName,
      email: faculty.email,
      isActive: faculty.isActive,
      createDeanAccount: false,
      deanPassword: 'western2026',
      deanCampusId: campuses[0]?.id ?? '',
    });
    setFormOpen(true);
  };

  const handleSave = form.handleSubmit((values) => {
    const isAdmin = currentUser.role === 'SUPER_ADMIN';
    const existingLinked = editingFaculty
      ? findLinkedDeanUser(editingFaculty)
      : undefined;
    const shouldCreateLogin =
      isAdmin && values.createDeanAccount && !existingLinked;

    const normalizedEmail = values.email.trim().toLowerCase();
    const passwordVal = values.deanPassword?.trim() ?? '';

    if (shouldCreateLogin) {
      const emailInUse = allUsers.some(
        (u) => u.email.toLowerCase() === normalizedEmail
      );
      if (emailInUse) {
        form.setError('email', {
          type: 'manual',
          message: 'A login account already exists for this email.',
        });
        return;
      }
      if (passwordVal.length < 6) {
        form.setError('deanPassword', {
          type: 'manual',
          message: 'Password must be at least 6 characters.',
        });
        return;
      }
    }

    const {
      createDeanAccount: _createDeanAccount,
      deanPassword: _deanPassword,
      deanCampusId,
      ...facultyFields
    } = values;

    const cleanCode = facultyFields.code.trim().toUpperCase();
    const initials =
      facultyFields.deanName
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((s) => s[0]?.toUpperCase())
        .join('') || 'DN';

    const createDeanUserAccount = (facultyId: string, userId: string) => {
      const newUser: UserAccount = {
        id: userId,
        fullName: facultyFields.deanName.trim(),
        email: facultyFields.email.trim(),
        role: 'DEAN',
        roleLabel: `Dean · ${cleanCode}`,
        facultyId,
        campusId: deanCampusId || campuses[0]?.id,
        avatarInitials: initials,
        title: `Dean, ${facultyFields.name.trim()}`,
        isActive: facultyFields.isActive,
      };
      setAllUsers((prev) => [newUser, ...prev]);
      setUserPassword(userId, passwordVal);
      return newUser;
    };

    if (editingFaculty) {
      const resolvedDeanId = editingFaculty.deanId || `user-dean-${Date.now()}`;
      setFaculties((prev) =>
        prev.map((f) =>
          f.id === editingFaculty.id
            ? { ...f, ...facultyFields, code: cleanCode, deanId: resolvedDeanId }
            : f
        )
      );
      if (shouldCreateLogin) {
        const createdUser = createDeanUserAccount(
          editingFaculty.id,
          resolvedDeanId
        );
        setNotice(
          `Updated ${facultyFields.name.trim()} and created Dean login account (${createdUser.email}).`
        );
      } else {
        setNotice(`Updated faculty details for ${facultyFields.name.trim()}.`);
      }
    } else {
      const newFacultyId = `fac-${Date.now()}`;
      const newDeanId = `user-dean-${Date.now()}`;
      const newFaculty: Faculty = {
        id: newFacultyId,
        deanId: newDeanId,
        ...facultyFields,
        code: cleanCode,
      };
      setFaculties((prev) => [newFaculty, ...prev]);
      if (shouldCreateLogin) {
        const createdUser = createDeanUserAccount(newFacultyId, newDeanId);
        setNotice(
          `Created ${newFaculty.name} and Dean login account (${createdUser.email}).`
        );
      } else {
        setNotice(`Created ${newFaculty.name}.`);
      }
    }
    setFormOpen(false);
  });

  const handleDelete = () => {
    if (!deletingFaculty) return;
    setFaculties((prev) => prev.filter((f) => f.id !== deletingFaculty.id));
    setDeletingFaculty(null);
  };

  const columns: DataTableColumn<Faculty>[] = [
    {
      key: 'code',
      header: 'Code',
      sortable: true,
      sortValue: (row) => row.code,
      render: (row) => (
        <span className="font-mono text-xs font-semibold text-[#2E3192]">
          {row.code}
        </span>
      ),
    },
    {
      key: 'name',
      header: 'Faculty Name',
      sortable: true,
      sortValue: (row) => row.name,
      render: (row) => (
        <span className="font-medium text-slate-900">{row.name}</span>
      ),
    },
    {
      key: 'deanName',
      header: 'Assigned Dean',
      sortable: true,
      sortValue: (row) => row.deanName,
      render: (row) => {
        const linked = findLinkedDeanUser(row);
        return (
          <div>
            <p className="text-sm text-slate-800">{row.deanName}</p>
            <p className="text-xs text-slate-500">
              {row.email}
              {linked && (
                <span className="text-emerald-700 font-medium"> · Login active</span>
              )}
            </p>
          </div>
        );
      },
    },
    {
      key: 'departments',
      header: 'Depts',
      align: 'right',
      sortable: true,
      sortValue: (row) => departments.filter((d) => d.facultyId === row.id).length,
      render: (row) => (
        <span className="tabular-nums font-medium">
          {departments.filter((d) => d.facultyId === row.id).length}
        </span>
      ),
    },
    {
      key: 'majors',
      header: 'Majors',
      align: 'right',
      sortable: true,
      sortValue: (row) => majors.filter((m) => m.facultyId === row.id).length,
      render: (row) => (
        <span className="tabular-nums font-medium">
          {majors.filter((m) => m.facultyId === row.id).length}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <StatusBadge status={row.isActive ? 'ACTIVE' : 'INACTIVE'} />
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center justify-end gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`View ${row.name}`}
            onClick={() => setViewingFaculty(row)}
          >
            <Eye className="h-4 w-4 text-slate-600" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Edit ${row.name}`}
            onClick={() => openEdit(row)}
          >
            <Pencil className="h-4 w-4 text-slate-600" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Delete ${row.name}`}
            onClick={() => setDeletingFaculty(row)}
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
        title="Faculty Management"
        description="Configure academic faculties, assigned Deans, and structural ownership across Western University."
        actions={
          <Button
            type="button"
            onClick={openCreate}
            className="h-9 bg-[#2E3192] text-white hover:bg-[#2E3192]/90"
          >
            <Plus className="h-4 w-4" />
            <span>Add Faculty</span>
          </Button>
        }
      />

      {notice && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-900">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>{notice}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-xs font-medium text-emerald-700 hover:underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search faculty code, name, or dean..."
            className="w-full sm:w-72"
          />
          <FilterDropdown
            value={statusFilter}
            onValueChange={setStatusFilter}
            options={[
              { label: 'All Statuses', value: 'ALL' },
              { label: 'Active', value: 'ACTIVE' },
              { label: 'Inactive', value: 'INACTIVE' },
            ]}
          />
        </div>
        <p className="text-xs text-slate-500 tabular-nums">
          {filteredFaculties.length} faculties · {departments.length} departments ·{' '}
          {majors.length} majors
        </p>
      </div>

      <DataTable
        data={filteredFaculties}
        columns={columns}
        keyExtractor={(row) => row.id}
        pageSize={8}
        emptyTitle="No faculties found"
        emptyDescription="Try clearing your search or create a new academic faculty."
      />

      {/* Create / Edit Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingFaculty ? 'Edit Faculty' : 'Create Faculty'}
            </DialogTitle>
            <DialogDescription>
              Specify the faculty code, official title, and Dean contact details.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FormField
                label="Faculty Code"
                htmlFor="fac-code"
                required
                error={form.formState.errors.code?.message}
              >
                <Input
                  id="fac-code"
                  placeholder="FCST"
                  {...form.register('code')}
                />
              </FormField>
              <FormField
                label="Faculty Name"
                htmlFor="fac-name"
                required
                error={form.formState.errors.name?.message}
                className="sm:col-span-2"
              >
                <Input
                  id="fac-name"
                  placeholder="Faculty of Computer Science & Technology"
                  {...form.register('name')}
                />
              </FormField>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                label="Dean Name"
                htmlFor="fac-dean"
                required
                error={form.formState.errors.deanName?.message}
              >
                <Input
                  id="fac-dean"
                  placeholder="Dr. Sokha Vann"
                  {...form.register('deanName')}
                />
              </FormField>
              <FormField
                label="Dean Email"
                htmlFor="fac-email"
                required
                error={form.formState.errors.email?.message}
              >
                <Input
                  id="fac-email"
                  type="email"
                  placeholder="fcst.dean@western.edu.kh"
                  {...form.register('email')}
                />
              </FormField>
            </div>

            <label className="flex items-center gap-2.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                className="h-4 w-4 accent-[#2E3192]"
                {...form.register('isActive')}
              />
              <span>Faculty is Active</span>
            </label>

            {currentUser.role === 'SUPER_ADMIN' &&
              (() => {
                const existingLinked = editingFaculty
                  ? findLinkedDeanUser(editingFaculty)
                  : undefined;

                if (existingLinked) {
                  return (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs text-emerald-900 flex items-center gap-2">
                      <KeyRound className="h-4 w-4 text-emerald-700 shrink-0" />
                      <div>
                        <p className="font-semibold">Dean login account active</p>
                        <p className="text-emerald-800">
                          {existingLinked.email} · Manage password or role in User Management.
                        </p>
                      </div>
                    </div>
                  );
                }

                return (
                  <div className="rounded-lg border border-slate-200 bg-slate-50/80 p-3.5 space-y-3">
                    <Controller
                      control={form.control}
                      name="createDeanAccount"
                      render={({ field }) => (
                        <div className="flex items-center justify-between gap-4">
                          <div className="flex items-start gap-2.5">
                            <KeyRound className="h-4 w-4 text-[#2E3192] mt-0.5 shrink-0" />
                            <div>
                              <p className="text-sm font-medium text-slate-900">
                                Also create Dean login account
                              </p>
                              <p className="text-xs text-slate-500">
                                Grant Faculty Dean portal access using the Dean email above.
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={field.value}
                            aria-label="Also create Dean login account"
                            onClick={() => field.onChange(!field.value)}
                            className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus:outline-none focus:ring-2 focus:ring-[#2E3192]/30 ${
                              field.value ? 'bg-[#2E3192]' : 'bg-slate-300'
                            }`}
                          >
                            <span
                              className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                                field.value ? 'translate-x-4' : 'translate-x-0'
                              }`}
                            />
                          </button>
                        </div>
                      )}
                    />

                    {watchedCreateDeanAccount && (
                      <div className="pt-2 border-t border-slate-200 space-y-3">
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <FormField
                            label="Login Password"
                            htmlFor="fac-dean-password"
                            required
                            hint="Min. 6 characters (default: western2026)"
                            error={form.formState.errors.deanPassword?.message}
                          >
                            <div className="relative">
                              <Input
                                id="fac-dean-password"
                                type={showPassword ? 'text' : 'password'}
                                placeholder="western2026"
                                className="h-9 pr-9 bg-white"
                                {...form.register('deanPassword')}
                              />
                              <button
                                type="button"
                                onClick={() => setShowPassword((p) => !p)}
                                aria-label={
                                  showPassword ? 'Hide password' : 'Show password'
                                }
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                              >
                                {showPassword ? (
                                  <EyeOff className="h-3.5 w-3.5" />
                                ) : (
                                  <Eye className="h-3.5 w-3.5" />
                                )}
                              </button>
                            </div>
                          </FormField>

                          <FormField label="Primary Campus">
                            <Controller
                              control={form.control}
                              name="deanCampusId"
                              render={({ field }) => {
                                const cmp = campuses.find(
                                  (c) => c.id === field.value
                                );
                                return (
                                  <Select
                                    value={field.value ?? ''}
                                    onValueChange={(v) =>
                                      v !== null && field.onChange(v)
                                    }
                                  >
                                    <SelectTrigger className="w-full h-9 bg-white">
                                      <SelectValue>
                                        {cmp
                                          ? `${cmp.code} · ${cmp.name}`
                                          : 'Select campus'}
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
                                );
                              }}
                            />
                          </FormField>
                        </div>

                        <div className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs flex flex-wrap items-center justify-between gap-2">
                          <span className="text-slate-600 truncate">
                            Login:{' '}
                            <strong className="text-slate-900">
                              {watchedEmail?.trim() || 'Enter Dean email above'}
                            </strong>
                          </span>
                          <span className="text-slate-600">
                            Role:{' '}
                            <strong className="text-[#2E3192]">
                              Faculty Dean{watchedCode?.trim() ? ` (${watchedCode.trim().toUpperCase()})` : ''}
                            </strong>
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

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
                {editingFaculty ? 'Save Changes' : 'Create Faculty'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* View Faculty Dialog */}
      <Dialog
        open={Boolean(viewingFaculty)}
        onOpenChange={(open) => !open && setViewingFaculty(null)}
      >
        <DialogContent className="sm:max-w-md">
          {viewingFaculty && (
            <>
              <DialogHeader>
                <DialogTitle>{viewingFaculty.name}</DialogTitle>
                <DialogDescription>
                  Code: {viewingFaculty.code} · Dean: {viewingFaculty.deanName}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3 text-sm">
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <Mail className="h-3.5 w-3.5 text-slate-400" />
                  <span>{viewingFaculty.email}</span>
                </div>
                <div className="border-t border-slate-100 pt-3">
                  <p className="text-xs font-semibold text-slate-700 mb-2">
                    Departments under {viewingFaculty.code}
                  </p>
                  <ul className="space-y-1.5 text-xs text-slate-600">
                    {departments
                      .filter((d) => d.facultyId === viewingFaculty.id)
                      .map((d) => (
                        <li key={d.id} className="flex justify-between">
                          <span>{d.name}</span>
                          <span className="font-mono text-slate-500">{d.code}</span>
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
        open={Boolean(deletingFaculty)}
        onOpenChange={(open) => !open && setDeletingFaculty(null)}
        title="Delete Faculty"
        description={`Remove ${deletingFaculty?.name}? Linked departments and majors should be reassigned afterward.`}
        confirmLabel="Delete Faculty"
        destructive
        onConfirm={handleDelete}
      />
    </div>
  );
}
