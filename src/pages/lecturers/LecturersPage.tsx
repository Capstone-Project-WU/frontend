import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Eye, EyeOff, Pencil, Trash2, MapPin, CheckCircle2, KeyRound } from 'lucide-react';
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
import type { Lecturer, UserAccount } from '@/src/types';

const lecturerSchema = z.object({
  staffCode: z.string().trim().min(4, 'Staff code is required'),
  fullName: z.string().trim().min(3, 'Full name is required'),
  title: z.string().trim().min(2, 'Academic title is required'),
  email: z.string().trim().email('Valid email required'),
  phone: z.string().trim().min(6, 'Phone number required'),
  departmentId: z.string().min(1, 'Select department'),
  specialization: z.string().trim().min(3, 'Specialization required'),
  maxWeeklyHours: z.number().int().min(4).max(40),
  employmentType: z.enum(['FULL_TIME', 'PART_TIME']),
  campusIds: z.array(z.string()).min(1, 'Assign at least one campus'),
  isActive: z.boolean(),
  createLoginAccount: z.boolean(),
  loginPassword: z.string().optional(),
});

type LecturerFormValues = z.infer<typeof lecturerSchema>;

export function LecturersPage() {
  const { lecturers, setLecturers, departments, faculties, campuses } =
    useAcademicStore();
  const { currentUser, allUsers, setAllUsers, setUserPassword } = useAppContext();

  const [search, setSearch] = useState('');
  const [facultyFilter, setFacultyFilter] = useState('ALL');
  const [campusFilter, setCampusFilter] = useState('ALL');
  const [employmentFilter, setEmploymentFilter] = useState('ALL');
  const [notice, setNotice] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingLecturer, setEditingLecturer] = useState<Lecturer | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [assignLecturer, setAssignLecturer] = useState<Lecturer | null>(null);
  const [assignCampusIds, setAssignCampusIds] = useState<string[]>([]);
  const [viewingLecturer, setViewingLecturer] = useState<Lecturer | null>(null);
  const [deletingLecturer, setDeletingLecturer] = useState<Lecturer | null>(null);

  const form = useForm<LecturerFormValues>({
    resolver: zodResolver(lecturerSchema),
    defaultValues: {
      staffCode: '',
      fullName: '',
      title: 'Lecturer',
      email: '',
      phone: '+855 12 ',
      departmentId: departments[0]?.id ?? '',
      specialization: '',
      maxWeeklyHours: 16,
      employmentType: 'FULL_TIME',
      campusIds: campuses[0] ? [campuses[0].id] : [],
      isActive: true,
      createLoginAccount: false,
      loginPassword: 'western2026',
    },
  });

  const watchedCreateLogin = form.watch('createLoginAccount');
  const watchedEmail = form.watch('email');

  const findLinkedUser = (lec: Lecturer): UserAccount | undefined =>
    allUsers.find(
      (u) =>
        u.lecturerId === lec.id ||
        u.email.toLowerCase() === lec.email.toLowerCase()
    );

  const filteredLecturers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return lecturers.filter((l) => {
      if (currentUser.role === 'DEAN' && currentUser.facultyId && l.facultyId !== currentUser.facultyId) {
        return false;
      }
      const matchesFaculty = facultyFilter === 'ALL' || l.facultyId === facultyFilter;
      const matchesCampus = campusFilter === 'ALL' || l.campusIds.includes(campusFilter);
      const matchesEmp =
        employmentFilter === 'ALL' || l.employmentType === employmentFilter;
      const matchesQuery =
        !q ||
        l.fullName.toLowerCase().includes(q) ||
        l.staffCode.toLowerCase().includes(q) ||
        l.specialization.toLowerCase().includes(q);
      return matchesFaculty && matchesCampus && matchesEmp && matchesQuery;
    });
  }, [lecturers, currentUser, facultyFilter, campusFilter, employmentFilter, search]);

  const openCreate = () => {
    setEditingLecturer(null);
    setShowPassword(false);
    form.reset({
      staffCode: `WU-LEC-${Math.floor(100 + Math.random() * 899)}`,
      fullName: '',
      title: 'Lecturer',
      email: '',
      phone: '+855 12 ',
      departmentId: departments[0]?.id ?? '',
      specialization: '',
      maxWeeklyHours: 16,
      employmentType: 'FULL_TIME',
      campusIds: campuses[0] ? [campuses[0].id] : [],
      isActive: true,
      createLoginAccount: false,
      loginPassword: 'western2026',
    });
    setFormOpen(true);
  };

  const openEdit = (lec: Lecturer) => {
    setEditingLecturer(lec);
    setShowPassword(false);
    form.reset({
      staffCode: lec.staffCode,
      fullName: lec.fullName,
      title: lec.title,
      email: lec.email,
      phone: lec.phone,
      departmentId: lec.departmentId,
      specialization: lec.specialization,
      maxWeeklyHours: lec.maxWeeklyHours,
      employmentType: lec.employmentType,
      campusIds: lec.campusIds,
      isActive: lec.isActive,
      createLoginAccount: false,
      loginPassword: 'western2026',
    });
    setFormOpen(true);
  };

  const openAssignCampuses = (lec: Lecturer) => {
    setAssignLecturer(lec);
    setAssignCampusIds(lec.campusIds);
  };

  const saveCampusAssignments = () => {
    if (!assignLecturer || assignCampusIds.length === 0) return;
    setLecturers((prev) =>
      prev.map((l) =>
        l.id === assignLecturer.id ? { ...l, campusIds: assignCampusIds } : l
      )
    );
    setAssignLecturer(null);
  };

  const handleSave = form.handleSubmit((values) => {
    const dept = departments.find((d) => d.id === values.departmentId);
    const facultyId = dept?.facultyId ?? faculties[0]?.id ?? '';
    const isAdmin = currentUser.role === 'SUPER_ADMIN';
    const existingLinkedUser = editingLecturer ? findLinkedUser(editingLecturer) : undefined;
    const shouldCreateLogin =
      isAdmin && values.createLoginAccount && !existingLinkedUser;

    const normalizedEmail = values.email.trim().toLowerCase();
    const passwordVal = values.loginPassword?.trim() ?? '';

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
        form.setError('loginPassword', {
          type: 'manual',
          message: 'Password must be at least 6 characters.',
        });
        return;
      }
    }

    const {
      createLoginAccount: _createLoginAccount,
      loginPassword: _loginPassword,
      ...lecturerFields
    } = values;

    const initials =
      values.fullName
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((s) => s[0]?.toUpperCase())
        .join('') || 'WU';

    const createLinkedUserAccount = (lecturerId: string) => {
      const newUserId = `user-${Date.now()}`;
      const newUser: UserAccount = {
        id: newUserId,
        fullName: values.fullName.trim(),
        email: values.email.trim(),
        phone: values.phone.trim(),
        title: values.title.trim(),
        role: 'LECTURER',
        roleLabel: 'Lecturer',
        facultyId,
        campusId: values.campusIds[0],
        lecturerId,
        avatarInitials: initials,
        isActive: values.isActive,
      };
      setAllUsers((prev) => [newUser, ...prev]);
      setUserPassword(newUserId, passwordVal);
      return newUser;
    };

    if (editingLecturer) {
      setLecturers((prev) =>
        prev.map((l) =>
          l.id === editingLecturer.id ? { ...l, ...lecturerFields, facultyId } : l
        )
      );
      if (shouldCreateLogin) {
        const createdUser = createLinkedUserAccount(editingLecturer.id);
        setNotice(
          `Updated ${values.fullName.trim()} and created login account (${createdUser.email}).`
        );
      } else {
        setNotice(`Updated lecturer profile for ${values.fullName.trim()}.`);
      }
    } else {
      const newLecturerId = `lec-${Date.now()}`;
      const newLecturer: Lecturer = {
        id: newLecturerId,
        facultyId,
        ...lecturerFields,
      };
      setLecturers((prev) => [newLecturer, ...prev]);
      if (shouldCreateLogin) {
        const createdUser = createLinkedUserAccount(newLecturerId);
        setNotice(
          `Added ${newLecturer.fullName} and created login account (${createdUser.email}).`
        );
      } else {
        setNotice(`Added ${newLecturer.fullName} to the lecturer roster.`);
      }
    }
    setFormOpen(false);
  });

  const handleDelete = () => {
    if (!deletingLecturer) return;
    setLecturers((prev) => prev.filter((l) => l.id !== deletingLecturer.id));
    setDeletingLecturer(null);
  };

  const columns: DataTableColumn<Lecturer>[] = [
    {
      key: 'staffCode',
      header: 'Staff ID',
      sortable: true,
      sortValue: (r) => r.staffCode,
      render: (r) => (
        <span className="font-mono text-xs font-semibold text-[#2E3192]">
          {r.staffCode}
        </span>
      ),
    },
    {
      key: 'fullName',
      header: 'Lecturer',
      sortable: true,
      sortValue: (r) => r.fullName,
      render: (r) => {
        const linked = findLinkedUser(r);
        return (
          <div>
            <p className="font-medium text-slate-900">{r.fullName}</p>
            <p className="text-xs text-slate-500">
              {r.title} · {r.employmentType === 'FULL_TIME' ? 'Full-Time' : 'Part-Time'}
              {linked && (
                <span className="text-emerald-700 font-medium"> · Login active</span>
              )}
            </p>
          </div>
        );
      },
    },
    {
      key: 'department',
      header: 'Department & Specialization',
      render: (r) => {
        const dept = departments.find((d) => d.id === r.departmentId);
        return (
          <div className="max-w-xs">
            <p className="text-xs font-medium text-slate-800 truncate">
              {dept?.name}
            </p>
            <p className="text-xs text-slate-500 truncate">{r.specialization}</p>
          </div>
        );
      },
    },
    {
      key: 'campuses',
      header: 'Assigned Campuses',
      render: (r) => {
        const codes = r.campusIds
          .map((cid) => campuses.find((c) => c.id === cid)?.code)
          .filter(Boolean);
        return (
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs text-slate-700">
              {codes.join(', ')}
            </span>
            <button
              type="button"
              onClick={() => openAssignCampuses(r)}
              className="text-xs font-medium text-[#2E3192] hover:underline"
            >
              Assign
            </button>
          </div>
        );
      },
    },
    {
      key: 'maxHours',
      header: 'Max Hrs/Wk',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.maxWeeklyHours,
      render: (r) => (
        <span className="tabular-nums font-medium">{r.maxWeeklyHours}h</span>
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
            aria-label={`View ${r.fullName}`}
            onClick={() => setViewingLecturer(r)}
          >
            <Eye className="h-4 w-4 text-slate-600" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Edit ${r.fullName}`}
            onClick={() => openEdit(r)}
          >
            <Pencil className="h-4 w-4 text-slate-600" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Delete ${r.fullName}`}
            onClick={() => setDeletingLecturer(r)}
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
        title="Lecturer Management"
        description="Manage faculty teaching staff, weekly hour limits, and campus teaching assignments."
        actions={
          <Button
            type="button"
            onClick={openCreate}
            className="h-9 bg-[#2E3192] text-white hover:bg-[#2E3192]/90"
          >
            <Plus className="h-4 w-4" />
            <span>Add Lecturer</span>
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
            placeholder="Search name, staff ID, specialization..."
            className="w-full sm:w-64"
          />
          {currentUser.role === 'SUPER_ADMIN' && (
            <FilterDropdown
              value={facultyFilter}
              onValueChange={setFacultyFilter}
              options={[
                { label: 'All Faculties', value: 'ALL' },
                ...faculties.map((f) => ({ label: f.code, value: f.id })),
              ]}
              className="h-9 min-w-[140px] bg-white border-slate-200"
            />
          )}
          <FilterDropdown
            value={campusFilter}
            onValueChange={setCampusFilter}
            options={[
              { label: 'All Campuses', value: 'ALL' },
              ...campuses.map((c) => ({ label: c.code, value: c.id })),
            ]}
            className="h-9 min-w-[140px] bg-white border-slate-200"
          />
          <FilterDropdown
            value={employmentFilter}
            onValueChange={setEmploymentFilter}
            options={[
              { label: 'All Contract Types', value: 'ALL' },
              { label: 'Full-Time', value: 'FULL_TIME' },
              { label: 'Part-Time', value: 'PART_TIME' },
            ]}
            className="h-9 min-w-[155px] bg-white border-slate-200"
          />
        </div>
        <p className="text-xs text-slate-500 tabular-nums">
          {filteredLecturers.length} lecturers
        </p>
      </div>

      <DataTable
        data={filteredLecturers}
        columns={columns}
        keyExtractor={(r) => r.id}
        pageSize={8}
      />

      {/* Create / Edit Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingLecturer ? 'Edit Lecturer' : 'Add Lecturer'}
            </DialogTitle>
            <DialogDescription>
              Configure academic profile, weekly hour cap, and assigned campuses.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FormField
                label="Staff Code"
                htmlFor="lec-code"
                required
                error={form.formState.errors.staffCode?.message}
              >
                <Input id="lec-code" {...form.register('staffCode')} />
              </FormField>
              <FormField
                label="Full Name"
                htmlFor="lec-name"
                required
                error={form.formState.errors.fullName?.message}
                className="sm:col-span-2"
              >
                <Input id="lec-name" placeholder="Mr. Rithy Sreng" {...form.register('fullName')} />
              </FormField>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FormField
                label="Academic Title"
                htmlFor="lec-title"
                required
                error={form.formState.errors.title?.message}
              >
                <Input id="lec-title" placeholder="Senior Lecturer" {...form.register('title')} />
              </FormField>
              <FormField
                label="Email"
                htmlFor="lec-email"
                required
                error={form.formState.errors.email?.message}
              >
                <Input
                  id="lec-email"
                  type="email"
                  placeholder="name@western.edu.kh"
                  {...form.register('email')}
                />
              </FormField>
              <FormField
                label="Phone"
                htmlFor="lec-phone"
                required
                error={form.formState.errors.phone?.message}
              >
                <Input id="lec-phone" {...form.register('phone')} />
              </FormField>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                        <SelectValue>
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

              <FormField
                label="Specialization"
                htmlFor="lec-spec"
                required
                error={form.formState.errors.specialization?.message}
              >
                <Input
                  id="lec-spec"
                  placeholder="Distributed Systems"
                  {...form.register('specialization')}
                />
              </FormField>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Employment Type" required>
                <Controller
                  control={form.control}
                  name="employmentType"
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={(v) =>
                        v !== null && field.onChange(v as 'FULL_TIME' | 'PART_TIME')
                      }
                    >
                      <SelectTrigger className="w-full bg-white">
                        <SelectValue>
                          {field.value === 'FULL_TIME' ? 'Full-Time' : 'Part-Time'}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="FULL_TIME">Full-Time</SelectItem>
                        <SelectItem value="PART_TIME">Part-Time</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>

              <FormField
                label="Max Weekly Hours"
                htmlFor="lec-hours"
                required
                error={form.formState.errors.maxWeeklyHours?.message}
              >
                <Input
                  id="lec-hours"
                  type="number"
                  min={4}
                  max={40}
                  {...form.register('maxWeeklyHours', { valueAsNumber: true })}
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
                          className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs cursor-pointer ${
                            checked
                              ? 'border-[#2E3192] bg-[#2E3192]/5 font-medium text-slate-900'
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

            {currentUser.role === 'SUPER_ADMIN' &&
              (() => {
                const existingLinked = editingLecturer
                  ? findLinkedUser(editingLecturer)
                  : undefined;

                if (existingLinked) {
                  return (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs text-emerald-900 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <KeyRound className="h-4 w-4 text-emerald-700 shrink-0" />
                        <div>
                          <p className="font-semibold">Login account active</p>
                          <p className="text-emerald-800">
                            {existingLinked.email} · Manage password or role in User Management.
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                }

                return (
                  <div className="rounded-lg border border-slate-200 bg-slate-50/80 p-3.5 space-y-3">
                    <Controller
                      control={form.control}
                      name="createLoginAccount"
                      render={({ field }) => (
                        <div className="flex items-center justify-between gap-4">
                          <div className="flex items-start gap-2.5">
                            <KeyRound className="h-4 w-4 text-[#2E3192] mt-0.5 shrink-0" />
                            <div>
                              <p className="text-sm font-medium text-slate-900">
                                Also create login account
                              </p>
                              <p className="text-xs text-slate-500">
                                Grant Lecturer portal access using the email address above.
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={field.value}
                            aria-label="Also create login account"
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

                    {watchedCreateLogin && (
                      <div className="pt-2 border-t border-slate-200 grid grid-cols-1 gap-3 sm:grid-cols-2 items-start">
                        <FormField
                          label="Login Password"
                          htmlFor="lec-login-password"
                          required
                          hint="Min. 6 characters (default: western2026)"
                          error={form.formState.errors.loginPassword?.message}
                        >
                          <div className="relative">
                            <Input
                              id="lec-login-password"
                              type={showPassword ? 'text' : 'password'}
                              placeholder="western2026"
                              className="h-9 pr-9 bg-white"
                              {...form.register('loginPassword')}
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
                        <div className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs">
                          <p className="font-medium text-slate-700">Account Preview</p>
                          <p className="text-slate-500 mt-0.5 truncate">
                            Email:{' '}
                            <span className="font-medium text-slate-800">
                              {watchedEmail?.trim() || 'Enter email above'}
                            </span>
                          </p>
                          <p className="text-slate-500">
                            Role:{' '}
                            <span className="font-medium text-[#2E3192]">Lecturer</span>
                          </p>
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
                {editingLecturer ? 'Save Changes' : 'Add Lecturer'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Assign Campuses Modal */}
      <Dialog
        open={Boolean(assignLecturer)}
        onOpenChange={(open) => !open && setAssignLecturer(null)}
      >
        <DialogContent className="sm:max-w-md">
          {assignLecturer && (
            <>
              <DialogHeader>
                <DialogTitle>Campus Assignment · {assignLecturer.fullName}</DialogTitle>
                <DialogDescription>
                  Select all Western University campuses where this lecturer can teach.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-2 py-1">
                {campuses.map((campus) => {
                  const checked = assignCampusIds.includes(campus.id);
                  return (
                    <label
                      key={campus.id}
                      className={`flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-sm cursor-pointer ${
                        checked
                          ? 'border-[#2E3192] bg-[#2E3192]/5'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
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
                        <div>
                          <p className="font-medium text-slate-900">{campus.name}</p>
                          <p className="text-xs text-slate-500">{campus.code}</p>
                        </div>
                      </div>
                      <MapPin className="h-4 w-4 text-slate-400" />
                    </label>
                  );
                })}
              </div>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setAssignLecturer(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  disabled={assignCampusIds.length === 0}
                  onClick={saveCampusAssignments}
                  className="bg-[#2E3192] text-white hover:bg-[#2E3192]/90"
                >
                  Save Assignment
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* View Lecturer Dialog */}
      <Dialog
        open={Boolean(viewingLecturer)}
        onOpenChange={(open) => !open && setViewingLecturer(null)}
      >
        <DialogContent className="sm:max-w-md">
          {viewingLecturer && (
            <>
              <DialogHeader>
                <DialogTitle>{viewingLecturer.fullName}</DialogTitle>
                <DialogDescription>
                  {viewingLecturer.staffCode} · {viewingLecturer.title}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Email</span>
                  <span className="font-medium">{viewingLecturer.email}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Phone</span>
                  <span className="font-medium tabular-nums">{viewingLecturer.phone}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Specialization</span>
                  <span className="font-medium text-right">{viewingLecturer.specialization}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Weekly Limit</span>
                  <span className="font-medium tabular-nums">
                    {viewingLecturer.maxWeeklyHours} hours / week
                  </span>
                </div>
              </div>
              <DialogFooter showCloseButton />
            </>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deletingLecturer)}
        onOpenChange={(open) => !open && setDeletingLecturer(null)}
        title="Delete Lecturer"
        description={`Remove ${deletingLecturer?.fullName} from faculty roster?`}
        confirmLabel="Delete"
        destructive
        onConfirm={handleDelete}
      />
    </div>
  );
}
