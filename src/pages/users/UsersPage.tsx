import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Plus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  CheckCircle2,
  UserCheck,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/src/components/ui/avatar';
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
import { useAppContext } from '@/src/hooks/useAuth';
import { useAcademicStore } from '@/src/hooks/useAcademicStore';
import { ROLE_LABELS } from '@/src/utils/formatters';
import type { Lecturer, UserAccount, UserRole } from '@/src/types';

const userAccountSchema = z.object({
  fullName: z.string().trim().min(3, 'Full name must be at least 3 characters'),
  email: z.string().trim().email('Enter a valid university email'),
  phone: z.string().trim().max(32).optional(),
  title: z.string().trim().min(2, 'Position / title is required'),
  role: z.enum(['SUPER_ADMIN', 'DEAN', 'LECTURER']),
  facultyId: z.string().optional(),
  campusId: z.string().optional(),
  lecturerId: z.string().optional(),
  password: z.string().optional(),
  isActive: z.boolean(),
});

type UserAccountFormValues = z.infer<typeof userAccountSchema>;

export function UsersPage() {
  const navigate = useNavigate();
  const {
    currentUser,
    allUsers,
    setAllUsers,
    setUserPassword,
    switchToUser,
  } = useAppContext();
  const {
    campuses,
    faculties,
    departments,
    lecturers,
    setLecturers,
  } = useAcademicStore();

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [notice, setNotice] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserAccount | null>(null);
  const [deletingUser, setDeletingUser] = useState<UserAccount | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const form = useForm<UserAccountFormValues>({
    resolver: zodResolver(userAccountSchema),
    defaultValues: {
      fullName: '',
      email: '',
      phone: '+855 12 ',
      title: 'Faculty Dean',
      role: 'DEAN',
      facultyId: faculties[0]?.id ?? '',
      campusId: campuses[0]?.id ?? '',
      lecturerId: 'AUTO_CREATE',
      password: 'western2026',
      isActive: true,
    },
  });

  const watchedRole = form.watch('role');

  const counts = useMemo(
    () => ({
      total: allUsers.length,
      admins: allUsers.filter((u) => u.role === 'SUPER_ADMIN').length,
      deans: allUsers.filter((u) => u.role === 'DEAN').length,
      lecturers: allUsers.filter((u) => u.role === 'LECTURER').length,
    }),
    [allUsers]
  );

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allUsers.filter((u) => {
      if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
      if (statusFilter === 'ACTIVE' && !u.isActive) return false;
      if (statusFilter === 'INACTIVE' && u.isActive) return false;
      if (!q) return true;
      return (
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.title.toLowerCase().includes(q)
      );
    });
  }, [allUsers, search, roleFilter, statusFilter]);

  const openCreateWithRole = (defaultRole: UserRole) => {
    setEditingUser(null);
    setShowPassword(false);
    form.reset({
      fullName: '',
      email: '',
      phone: '+855 12 ',
      title:
        defaultRole === 'DEAN'
          ? 'Faculty Dean'
          : defaultRole === 'LECTURER'
          ? 'Lecturer'
          : 'APDO Coordinator',
      role: defaultRole,
      facultyId:
        defaultRole === 'SUPER_ADMIN' ? 'NONE' : faculties[0]?.id ?? 'NONE',
      campusId: campuses[0]?.id ?? '',
      lecturerId: 'AUTO_CREATE',
      password: 'western2026',
      isActive: true,
    });
    setModalOpen(true);
  };

  const openEdit = (user: UserAccount) => {
    setEditingUser(user);
    setShowPassword(false);
    form.reset({
      fullName: user.fullName,
      email: user.email,
      phone: user.phone ?? '',
      title: user.title,
      role: user.role,
      facultyId: user.facultyId ?? 'NONE',
      campusId: user.campusId ?? campuses[0]?.id ?? '',
      lecturerId: user.lecturerId ?? 'NONE',
      password: '',
      isActive: user.isActive,
    });
    setModalOpen(true);
  };

  const handleSave = form.handleSubmit((values) => {
    const normalizedEmail = values.email.trim().toLowerCase();
    const duplicateEmail = allUsers.some(
      (u) =>
        u.email.toLowerCase() === normalizedEmail &&
        u.id !== editingUser?.id
    );
    if (duplicateEmail) {
      form.setError('email', {
        type: 'manual',
        message: 'Another account already uses this email address.',
      });
      return;
    }

    if (values.role === 'DEAN' && (!values.facultyId || values.facultyId === 'NONE')) {
      form.setError('facultyId', {
        type: 'manual',
        message: 'Select a faculty for the Dean account.',
      });
      return;
    }

    const passwordVal = values.password?.trim() ?? '';
    if (!editingUser && passwordVal.length < 6) {
      form.setError('password', {
        type: 'manual',
        message: 'Password must be at least 6 characters.',
      });
      return;
    }
    if (editingUser && passwordVal.length > 0 && passwordVal.length < 6) {
      form.setError('password', {
        type: 'manual',
        message: 'New password must be at least 6 characters.',
      });
      return;
    }

    const initials =
      values.fullName
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((s) => s[0]?.toUpperCase())
        .join('') || 'WU';

    const cleanFacultyId =
      values.facultyId && values.facultyId !== 'NONE'
        ? values.facultyId
        : undefined;
    const cleanCampusId = values.campusId || campuses[0]?.id || undefined;

    let resolvedLecturerId: string | undefined;
    if (values.role === 'LECTURER') {
      if (values.lecturerId === 'AUTO_CREATE') {
        const targetFacId = cleanFacultyId ?? faculties[0]?.id ?? 'fac-cst';
        const dept =
          departments.find((d) => d.facultyId === targetFacId) ?? departments[0];
        const newLecId = `lec-${Date.now()}`;
        const newLecturer: Lecturer = {
          id: newLecId,
          staffCode: `WU-LEC-${Math.floor(100 + Math.random() * 899)}`,
          fullName: values.fullName.trim(),
          title: values.title.trim(),
          email: values.email.trim(),
          phone: values.phone?.trim() || '+855 12 000 000',
          departmentId: dept?.id ?? 'dept-cs',
          facultyId: targetFacId,
          campusIds: cleanCampusId ? [cleanCampusId] : ['campus-tk'],
          specialization: 'General Teaching',
          maxWeeklyHours: 16,
          employmentType: 'FULL_TIME',
          isActive: values.isActive,
        };
        setLecturers((prev) => [newLecturer, ...prev]);
        resolvedLecturerId = newLecId;
      } else if (values.lecturerId && values.lecturerId !== 'NONE') {
        resolvedLecturerId = values.lecturerId;
      }
    }

    const facCode = faculties.find((f) => f.id === cleanFacultyId)?.code;
    const roleLabel =
      values.role === 'DEAN' && facCode
        ? `Dean · ${facCode}`
        : ROLE_LABELS[values.role];

    if (editingUser) {
      setAllUsers((prev) =>
        prev.map((u) =>
          u.id === editingUser.id
            ? {
                ...u,
                fullName: values.fullName.trim(),
                email: values.email.trim(),
                phone: values.phone?.trim() || undefined,
                title: values.title.trim(),
                role: values.role,
                roleLabel,
                facultyId: cleanFacultyId,
                campusId: cleanCampusId,
                lecturerId:
                  values.role === 'LECTURER' ? resolvedLecturerId : undefined,
                avatarInitials: initials,
                isActive: values.isActive,
              }
            : u
        )
      );
      if (passwordVal.length >= 6) {
        setUserPassword(editingUser.id, passwordVal);
      }
      setNotice(`Updated user account for ${values.fullName.trim()}.`);
    } else {
      const newUserId = `user-${Date.now()}`;
      const created: UserAccount = {
        id: newUserId,
        fullName: values.fullName.trim(),
        email: values.email.trim(),
        phone: values.phone?.trim() || undefined,
        title: values.title.trim(),
        role: values.role,
        roleLabel,
        facultyId: cleanFacultyId,
        campusId: cleanCampusId,
        lecturerId: resolvedLecturerId,
        avatarInitials: initials,
        isActive: values.isActive,
      };
      setAllUsers((prev) => [created, ...prev]);
      setUserPassword(newUserId, passwordVal);
      setNotice(
        `Created ${ROLE_LABELS[values.role]} account for ${created.fullName} (${created.email}). They can now sign in on the Login page.`
      );
    }

    setModalOpen(false);
  });

  const handleDelete = () => {
    if (!deletingUser || deletingUser.id === currentUser.id) return;
    setAllUsers((prev) => prev.filter((u) => u.id !== deletingUser.id));
    setNotice(`Removed user account for ${deletingUser.fullName}.`);
    setDeletingUser(null);
  };

  const columns: DataTableColumn<UserAccount>[] = [
    {
      key: 'user',
      header: 'User Account',
      sortable: true,
      sortValue: (r) => r.fullName,
      render: (r) => (
        <div className="flex items-center gap-2.5">
          <Avatar className="h-8 w-8 rounded-md shrink-0">
            {r.avatarUrl && (
              <AvatarImage
                src={r.avatarUrl}
                alt={r.fullName}
                className="rounded-md"
              />
            )}
            <AvatarFallback className="rounded-md bg-[#2E3192] text-white text-[11px] font-semibold">
              {r.avatarInitials}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-900 truncate">
              {r.fullName}
              {r.id === currentUser.id && (
                <span className="ml-1.5 text-[11px] font-medium text-[#2E3192]">
                  (You)
                </span>
              )}
            </p>
            <p className="text-[11px] text-slate-500 truncate">{r.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Role & Title',
      sortable: true,
      sortValue: (r) => r.role,
      render: (r) => (
        <div>
          <p className="text-xs font-semibold text-[#2E3192]">
            {ROLE_LABELS[r.role]}
          </p>
          <p className="text-[11px] text-slate-500 truncate max-w-[220px]">
            {r.title}
          </p>
        </div>
      ),
    },
    {
      key: 'scope',
      header: 'Campus & Faculty',
      render: (r) => {
        const cmp = campuses.find((c) => c.id === r.campusId);
        const fac = faculties.find((f) => f.id === r.facultyId);
        return (
          <div className="text-xs text-slate-700">
            <p className="font-medium">{cmp ? `${cmp.code} · ${cmp.name}` : 'All Campuses'}</p>
            <p className="text-[11px] text-slate-500">
              {fac ? fac.name : 'University-wide'}
            </p>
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
          {r.id !== currentUser.id && r.isActive && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                switchToUser(r.id);
                navigate('/');
              }}
              className="h-7 text-[11px] text-[#2E3192]"
            >
              <UserCheck className="h-3.5 w-3.5" />
              <span>Use Account</span>
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Edit ${r.fullName}`}
            onClick={() => openEdit(r)}
          >
            <Pencil className="h-3.5 w-3.5 text-slate-600" />
          </Button>
          {r.id !== currentUser.id && (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={`Delete ${r.fullName}`}
              onClick={() => setDeletingUser(r)}
            >
              <Trash2 className="h-3.5 w-3.5 text-red-600" />
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="User Management"
        description="Create and manage login accounts for Faculty Deans, Lecturers, and APDO Administrators."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => openCreateWithRole('DEAN')}
              className="h-9 bg-white"
            >
              <ShieldCheck className="h-4 w-4 text-[#2E3192]" />
              <span>New Dean</span>
            </Button>
            <Button
              type="button"
              onClick={() => openCreateWithRole('LECTURER')}
              className="h-9 bg-[#2E3192] text-white hover:bg-[#2E3192]/90"
            >
              <Plus className="h-4 w-4" />
              <span>New Lecturer</span>
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Total Users</p>
          <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
            {counts.total}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Faculty Deans</p>
          <p className="mt-1 text-2xl font-bold text-[#2E3192] tabular-nums">
            {counts.deans}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Lecturers</p>
          <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
            {counts.lecturers}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Super Admins</p>
          <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
            {counts.admins}
          </p>
        </div>
      </div>

      {notice && (
        <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{notice}</span>
          </span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-emerald-700 hover:underline shrink-0 ml-4"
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
            placeholder="Search name, email, or title..."
            className="w-full sm:w-64"
          />
          <FilterDropdown
            value={roleFilter}
            onValueChange={setRoleFilter}
            options={[
              { label: 'All Roles', value: 'ALL' },
              { label: 'Faculty Deans', value: 'DEAN' },
              { label: 'Lecturers', value: 'LECTURER' },
              { label: 'Super Admins', value: 'SUPER_ADMIN' },
            ]}
            className="h-9 min-w-[155px] bg-white border-slate-200"
          />
          <FilterDropdown
            value={statusFilter}
            onValueChange={setStatusFilter}
            options={[
              { label: 'All Statuses', value: 'ALL' },
              { label: 'Active Only', value: 'ACTIVE' },
              { label: 'Inactive Only', value: 'INACTIVE' },
            ]}
            className="h-9 min-w-[145px] bg-white border-slate-200"
          />
        </div>
        <p className="text-xs text-slate-500 tabular-nums">
          {filteredUsers.length} of {allUsers.length} users
        </p>
      </div>

      <DataTable
        data={filteredUsers}
        columns={columns}
        keyExtractor={(r) => r.id}
        pageSize={8}
        emptyTitle="No user accounts match your filter"
        emptyDescription="Create a Dean or Lecturer user account to grant login access."
      />

      {/* Create / Edit User Dialog */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingUser ? 'Edit User Account' : 'Create User Account'}
            </DialogTitle>
            <DialogDescription>
              {editingUser
                ? 'Update role permissions, campus/faculty assignment, or reset login password.'
                : 'Create login credentials for a Faculty Dean, Lecturer, or Administrator.'}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                label="Account Role"
                required
                error={form.formState.errors.role?.message}
              >
                <Controller
                  control={form.control}
                  name="role"
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={(v) => {
                        if (v === null) return;
                        const nextRole = v as UserRole;
                        field.onChange(nextRole);
                        if (!editingUser) {
                          if (!form.getFieldState('title').isDirty) {
                            form.setValue(
                              'title',
                              nextRole === 'DEAN'
                                ? 'Faculty Dean'
                                : nextRole === 'LECTURER'
                                ? 'Lecturer'
                                : 'APDO Coordinator'
                            );
                          }
                          if (nextRole === 'SUPER_ADMIN') {
                            form.setValue('facultyId', 'NONE');
                          } else if (form.getValues('facultyId') === 'NONE') {
                            form.setValue('facultyId', faculties[0]?.id ?? 'NONE');
                          }
                        }
                      }}
                    >
                      <SelectTrigger className="w-full h-9 bg-white">
                        <SelectValue>{ROLE_LABELS[field.value]}</SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="DEAN">Faculty Dean</SelectItem>
                        <SelectItem value="LECTURER">Lecturer</SelectItem>
                        <SelectItem value="SUPER_ADMIN">Super Admin</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>

              <FormField
                label="Position / Title"
                htmlFor="usr-title"
                required
                error={form.formState.errors.title?.message}
              >
                <Input
                  id="usr-title"
                  placeholder="e.g. Dean, Faculty of Business"
                  className="h-9"
                  {...form.register('title')}
                />
              </FormField>

              <FormField
                label="Full Name"
                htmlFor="usr-name"
                required
                error={form.formState.errors.fullName?.message}
              >
                <Input
                  id="usr-name"
                  placeholder="e.g. Dr. Piseth Chann"
                  className="h-9"
                  {...form.register('fullName')}
                />
              </FormField>

              <FormField
                label="Login Email"
                htmlFor="usr-email"
                required
                error={form.formState.errors.email?.message}
              >
                <Input
                  id="usr-email"
                  type="email"
                  placeholder="name@western.edu.kh"
                  className="h-9"
                  {...form.register('email')}
                />
              </FormField>

              <FormField
                label={editingUser ? 'Reset Password (optional)' : 'Login Password'}
                htmlFor="usr-password"
                required={!editingUser}
                hint={
                  editingUser
                    ? 'Leave blank to keep existing password'
                    : 'Min. 6 characters (default: western2026)'
                }
                error={form.formState.errors.password?.message}
              >
                <div className="relative">
                  <Input
                    id="usr-password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder={editingUser ? '••••••••' : 'western2026'}
                    className="h-9 pr-9"
                    {...form.register('password')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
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

              <FormField
                label="Phone Number"
                htmlFor="usr-phone"
                error={form.formState.errors.phone?.message}
              >
                <Input
                  id="usr-phone"
                  placeholder="+855 12 000 000"
                  className="h-9"
                  {...form.register('phone')}
                />
              </FormField>

              <FormField
                label="Faculty Assignment"
                required={watchedRole === 'DEAN'}
                error={form.formState.errors.facultyId?.message}
              >
                <Controller
                  control={form.control}
                  name="facultyId"
                  render={({ field }) => {
                    const label =
                      !field.value || field.value === 'NONE'
                        ? 'University-wide'
                        : faculties.find((f) => f.id === field.value)?.name ??
                          field.value;
                    return (
                      <Select
                        value={field.value ?? 'NONE'}
                        onValueChange={(v) => v !== null && field.onChange(v)}
                      >
                        <SelectTrigger className="w-full h-9 bg-white">
                          <SelectValue>{label}</SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {watchedRole !== 'DEAN' && (
                            <SelectItem value="NONE">University-wide</SelectItem>
                          )}
                          {faculties.map((f) => (
                            <SelectItem key={f.id} value={f.id}>
                              {f.code} · {f.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    );
                  }}
                />
              </FormField>

              <FormField label="Primary Campus">
                <Controller
                  control={form.control}
                  name="campusId"
                  render={({ field }) => {
                    const cmp = campuses.find((c) => c.id === field.value);
                    return (
                      <Select
                        value={field.value ?? ''}
                        onValueChange={(v) => v !== null && field.onChange(v)}
                      >
                        <SelectTrigger className="w-full h-9 bg-white">
                          <SelectValue>
                            {cmp ? `${cmp.code} · ${cmp.name}` : 'Select campus'}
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

            {watchedRole === 'LECTURER' && (
              <FormField
                label="Link to Lecturer Directory Record"
                hint="Connects this login to Lecturer Availability & Teaching Timetable"
              >
                <Controller
                  control={form.control}
                  name="lecturerId"
                  render={({ field }) => {
                    const matched = lecturers.find((l) => l.id === field.value);
                    const label =
                      field.value === 'AUTO_CREATE'
                        ? 'Create new Lecturer profile automatically'
                        : matched
                        ? `${matched.fullName} (${matched.staffCode})`
                        : 'No linked lecturer profile';
                    return (
                      <Select
                        value={field.value ?? 'AUTO_CREATE'}
                        onValueChange={(v) => {
                          if (v === null) return;
                          field.onChange(v);
                          const lec = lecturers.find((l) => l.id === v);
                          if (lec && !editingUser) {
                            if (!form.getFieldState('fullName').isDirty) {
                              form.setValue('fullName', lec.fullName);
                            }
                            if (!form.getFieldState('email').isDirty) {
                              form.setValue('email', lec.email);
                            }
                            if (!form.getFieldState('phone').isDirty) {
                              form.setValue('phone', lec.phone);
                            }
                            form.setValue('facultyId', lec.facultyId);
                            if (lec.campusIds[0]) {
                              form.setValue('campusId', lec.campusIds[0]);
                            }
                          }
                        }}
                      >
                        <SelectTrigger className="w-full h-9 bg-white">
                          <SelectValue>{label}</SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {!editingUser && (
                            <SelectItem value="AUTO_CREATE">
                              Create new Lecturer profile automatically
                            </SelectItem>
                          )}
                          {lecturers.map((l) => (
                            <SelectItem key={l.id} value={l.id}>
                              {l.fullName} ({l.staffCode})
                            </SelectItem>
                          ))}
                          <SelectItem value="NONE">No linked lecturer profile</SelectItem>
                        </SelectContent>
                      </Select>
                    );
                  }}
                />
              </FormField>
            )}

            <label className="flex items-center gap-2.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={form.watch('isActive')}
                onChange={(e) => form.setValue('isActive', e.target.checked)}
                className="h-4 w-4 accent-[#2E3192]"
              />
              <span>Account is Active (user can sign in)</span>
            </label>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-[#2E3192] text-white hover:bg-[#2E3192]/90"
              >
                {editingUser ? 'Save Account' : 'Create Account'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deletingUser)}
        onOpenChange={(open) => !open && setDeletingUser(null)}
        title="Delete User Account"
        description={`Remove login access for ${deletingUser?.fullName} (${deletingUser?.email})?`}
        confirmLabel="Delete Account"
        destructive
        onConfirm={handleDelete}
      />
    </div>
  );
}
