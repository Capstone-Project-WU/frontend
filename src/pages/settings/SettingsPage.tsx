import { useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  UserCog,
  Shield,
  FileSignature,
  Plus,
  CheckCircle2,
  Pencil,
  Upload,
  X,
  ImagePlus,
} from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/src/components/ui/tabs';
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
import { PageHeader, StatusBadge } from '@/src/components/common';
import { DataTable, type DataTableColumn } from '@/src/components/tables/DataTable';
import { FormField } from '@/src/components/forms/FormField';
import { useAppContext } from '@/src/hooks/useAuth';
import { useAcademicStore } from '@/src/hooks/useAcademicStore';
import { ROLE_LABELS } from '@/src/utils/formatters';
import type { UserAccount, UserRole } from '@/src/types';

const profileSchema = z.object({
  fullName: z.string().trim().min(3, 'Name is required'),
  title: z.string().trim().min(2, 'Title is required'),
  email: z.string().trim().email('Valid email required'),
  campusId: z.string().optional(),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

const signatorySchema = z.object({
  institutionName: z.string().trim().min(3, 'Institution name required'),
  officeName: z.string().trim().min(3, 'Office name required'),
  preparedByTitle: z.string().trim().min(2, 'Required'),
  preparedByName: z.string().trim().min(2, 'Required'),
  checkedByTitle: z.string().trim().min(2, 'Required'),
  checkedByName: z.string().trim().min(2, 'Required'),
});

type SignatoryFormValues = z.infer<typeof signatorySchema>;

const userSchema = z.object({
  fullName: z.string().trim().min(3, 'Full name required'),
  email: z.string().trim().email('Valid email required'),
  title: z.string().trim().min(2, 'Job title required'),
  role: z.enum(['SUPER_ADMIN', 'DEAN', 'LECTURER']),
  facultyId: z.string().optional(),
  campusId: z.string().optional(),
  isActive: z.boolean(),
});

type UserFormValues = z.infer<typeof userSchema>;

export function SettingsPage() {
  const {
    currentUser,
    allUsers,
    setAllUsers,
    updateCurrentUserProfile,
    setUserPassword,
    switchToUser,
  } = useAppContext();
  const { campuses, faculties, signatories, setSignatories } = useAcademicStore();

  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [signatureError, setSignatureError] = useState<string | null>(null);
  const [selectedDeanFacultyId, setSelectedDeanFacultyId] = useState<string>(
    currentUser.facultyId ?? faculties[0]?.id ?? ''
  );
  const apdoSigInputRef = useRef<HTMLInputElement | null>(null);
  const deanSigInputRef = useRef<HTMLInputElement | null>(null);
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserAccount | null>(null);

  const profileForm = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    values: {
      fullName: currentUser.fullName,
      title: currentUser.title,
      email: currentUser.email,
      campusId: currentUser.campusId ?? campuses[0]?.id ?? '',
    },
  });

  const signatoryForm = useForm<SignatoryFormValues>({
    resolver: zodResolver(signatorySchema),
    values: {
      institutionName: signatories.institutionName,
      officeName: signatories.officeName,
      preparedByTitle: signatories.preparedByTitle,
      preparedByName: signatories.preparedByName,
      checkedByTitle: signatories.checkedByTitle,
      checkedByName: signatories.checkedByName,
    },
  });

  const userForm = useForm<UserFormValues>({
    resolver: zodResolver(userSchema),
    defaultValues: {
      fullName: '',
      email: '',
      title: '',
      role: 'DEAN',
      facultyId: faculties[0]?.id ?? '',
      campusId: campuses[0]?.id ?? '',
      isActive: true,
    },
  });

  const handleSaveProfile = profileForm.handleSubmit((values) => {
    const initials = values.fullName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase())
      .join('');
    updateCurrentUserProfile({
      fullName: values.fullName,
      title: values.title,
      email: values.email,
      campusId: values.campusId,
      avatarInitials: initials || currentUser.avatarInitials,
    });
    setSavedNotice('Profile preferences updated.');
  });

  const handleSaveSignatories = signatoryForm.handleSubmit((values) => {
    setSignatories((prev) => ({
      ...prev,
      ...values,
    }));
    setSavedNotice('Official timetable signatory settings updated.');
  });

  const effectiveDeanFacultyId =
    currentUser.role === 'DEAN' && currentUser.facultyId
      ? currentUser.facultyId
      : selectedDeanFacultyId || faculties[0]?.id || '';

  const selectedDeanFaculty = faculties.find(
    (f) => f.id === effectiveDeanFacultyId
  );

  const deanSignaturePreview = effectiveDeanFacultyId
    ? signatories.deanSignatureUrlsByFaculty?.[effectiveDeanFacultyId] ||
      signatories.deanSignatureUrl
    : signatories.deanSignatureUrl;

  const canUploadApdoSignature = currentUser.role === 'SUPER_ADMIN';
  const canUploadDeanSignature =
    currentUser.role === 'SUPER_ADMIN' ||
    (currentUser.role === 'DEAN' &&
      (!currentUser.facultyId ||
        currentUser.facultyId === effectiveDeanFacultyId));

  const handleSignatoryImageUpload = (
    role: 'APDO' | 'DEAN',
    file: File | undefined
  ) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setSignatureError('Please select a valid image file (PNG, JPG, WEBP, or SVG).');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setSignatureError('Signature image must be 2 MB or smaller.');
      return;
    }
    setSignatureError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      if (role === 'APDO') {
        setSignatories((prev) => ({ ...prev, apdoSignatureUrl: dataUrl }));
        setSavedNotice('Director of APDO signature picture updated.');
      } else if (effectiveDeanFacultyId) {
        setSignatories((prev) => ({
          ...prev,
          deanSignatureUrlsByFaculty: {
            ...(prev.deanSignatureUrlsByFaculty ?? {}),
            [effectiveDeanFacultyId]: dataUrl,
          },
        }));
        setSavedNotice(
          `Dean signature picture updated${selectedDeanFaculty ? ` for ${selectedDeanFaculty.code}` : ''}.`
        );
      }
    };
    reader.readAsDataURL(file);
  };

  const clearSignatoryImage = (role: 'APDO' | 'DEAN') => {
    setSignatureError(null);
    if (role === 'APDO') {
      setSignatories((prev) => ({ ...prev, apdoSignatureUrl: undefined }));
      setSavedNotice('Director of APDO signature picture removed.');
    } else if (effectiveDeanFacultyId) {
      setSignatories((prev) => {
        const nextMap = { ...(prev.deanSignatureUrlsByFaculty ?? {}) };
        delete nextMap[effectiveDeanFacultyId];
        return {
          ...prev,
          deanSignatureUrlsByFaculty: nextMap,
        };
      });
      setSavedNotice('Dean signature picture removed.');
    }
  };

  const openCreateUser = () => {
    setEditingUser(null);
    userForm.reset({
      fullName: '',
      email: '',
      title: '',
      role: 'DEAN',
      facultyId: faculties[0]?.id ?? '',
      campusId: campuses[0]?.id ?? '',
      isActive: true,
    });
    setUserModalOpen(true);
  };

  const openEditUser = (u: UserAccount) => {
    setEditingUser(u);
    userForm.reset({
      fullName: u.fullName,
      email: u.email,
      title: u.title,
      role: u.role,
      facultyId: u.facultyId ?? 'NONE',
      campusId: u.campusId ?? campuses[0]?.id ?? '',
      isActive: u.isActive,
    });
    setUserModalOpen(true);
  };

  const handleSaveUser = userForm.handleSubmit((values) => {
    const initials = values.fullName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase())
      .join('');
    const cleanFaculty =
      values.facultyId && values.facultyId !== 'NONE' ? values.facultyId : undefined;

    if (editingUser) {
      setAllUsers((prev) =>
        prev.map((u) =>
          u.id === editingUser.id
            ? {
                ...u,
                fullName: values.fullName,
                email: values.email,
                title: values.title,
                role: values.role,
                roleLabel: ROLE_LABELS[values.role],
                facultyId: cleanFaculty,
                campusId: values.campusId,
                avatarInitials: initials || u.avatarInitials,
                isActive: values.isActive,
              }
            : u
        )
      );
      setSavedNotice(`Updated account for ${values.fullName}.`);
    } else {
      const newUserId = `user-${Date.now()}`;
      const created: UserAccount = {
        id: newUserId,
        fullName: values.fullName,
        email: values.email,
        title: values.title,
        role: values.role,
        roleLabel: ROLE_LABELS[values.role],
        facultyId: cleanFaculty,
        campusId: values.campusId,
        avatarInitials: initials || 'WU',
        isActive: values.isActive,
      };
      setAllUsers((prev) => [...prev, created]);
      setUserPassword(newUserId, 'western2026');
      setSavedNotice(`Added account for ${values.fullName} (default password: western2026).`);
    }
    setUserModalOpen(false);
  });

  const userColumns: DataTableColumn<UserAccount>[] = [
    {
      key: 'user',
      header: 'Account Holder',
      render: (row) => (
        <div className="space-y-0.5">
          <p className="text-xs font-semibold text-slate-900">{row.fullName}</p>
          <p className="text-[11px] text-slate-500">{row.email}</p>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'System Role',
      render: (row) => (
        <div className="space-y-0.5">
          <p className="text-xs font-medium text-[#2E3192]">
            {ROLE_LABELS[row.role]}
          </p>
          <p className="text-[11px] text-slate-500">{row.title}</p>
        </div>
      ),
    },
    {
      key: 'scope',
      header: 'Campus / Faculty',
      render: (row) => {
        const cmp = campuses.find((c) => c.id === row.campusId);
        const fac = faculties.find((f) => f.id === row.facultyId);
        return (
          <span className="text-xs text-slate-600">
            {cmp?.code ?? 'All'} {fac ? `· ${fac.code}` : ''}
          </span>
        );
      },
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
      className: 'text-right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => switchToUser(row.id)}
            className="h-7 text-[11px] text-[#2E3192]"
          >
            Preview Account
          </Button>
          {currentUser.role === 'SUPER_ADMIN' && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => openEditUser(row)}
              aria-label="Edit user"
              className="h-8 w-8 text-slate-500 hover:text-slate-900"
            >
              <Pencil className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="System Settings"
        description="Manage your profile preferences, Western University user roles, and official printed timetable signatories."
      />

      {savedNotice && (
        <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            {savedNotice}
          </span>
          <button
            type="button"
            onClick={() => setSavedNotice(null)}
            className="text-emerald-700 hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      <Tabs defaultValue="profile" className="space-y-4">
        <TabsList>
          <TabsTrigger value="profile" className="gap-1.5">
            <UserCog className="h-3.5 w-3.5" />
            <span>Profile & Campus</span>
          </TabsTrigger>
          <TabsTrigger value="accounts" className="gap-1.5">
            <Shield className="h-3.5 w-3.5" />
            <span>Accounts & Roles</span>
          </TabsTrigger>
          <TabsTrigger value="signatories" className="gap-1.5">
            <FileSignature className="h-3.5 w-3.5" />
            <span>Official Signatories</span>
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Profile & Preferences */}
        <TabsContent value="profile">
          <form
            onSubmit={handleSaveProfile}
            className="rounded-xl border border-slate-200 bg-white p-6 space-y-5 max-w-2xl"
          >
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                User Profile Information
              </h2>
              <p className="text-xs text-slate-500">
                Active role: <strong>{ROLE_LABELS[currentUser.role]}</strong>
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                label="Full Name"
                required
                error={profileForm.formState.errors.fullName?.message}
              >
                <Input
                  className="h-9"
                  {...profileForm.register('fullName')}
                />
              </FormField>

              <FormField
                label="Academic / Operational Title"
                required
                error={profileForm.formState.errors.title?.message}
              >
                <Input className="h-9" {...profileForm.register('title')} />
              </FormField>

              <FormField
                label="University Email"
                required
                error={profileForm.formState.errors.email?.message}
              >
                <Input
                  type="email"
                  className="h-9"
                  {...profileForm.register('email')}
                />
              </FormField>

              <FormField label="Primary Campus">
                <Controller
                  control={profileForm.control}
                  name="campusId"
                  render={({ field }) => {
                    const cmp = campuses.find((c) => c.id === field.value);
                    return (
                      <Select
                        value={field.value ?? ''}
                        onValueChange={(v) => v !== null && field.onChange(v)}
                      >
                        <SelectTrigger className="w-full h-9">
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

            <div className="flex justify-end border-t border-slate-100 pt-4">
              <Button
                type="submit"
                className="h-9 bg-[#2E3192] text-white hover:bg-[#2E3192]/90"
              >
                Save Profile
              </Button>
            </div>
          </form>
        </TabsContent>

        {/* Tab 2: Accounts & Roles */}
        <TabsContent value="accounts" className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                University Accounts & Role Access
              </h2>
              <p className="text-xs text-slate-500">
                Switch active demo role or manage APDO Admin, Dean, and Lecturer accounts.
              </p>
            </div>
            {currentUser.role === 'SUPER_ADMIN' && (
              <Button
                type="button"
                size="sm"
                onClick={openCreateUser}
                className="h-9 bg-[#2E3192] text-white hover:bg-[#2E3192]/90"
              >
                <Plus className="h-4 w-4" />
                <span>Add User Account</span>
              </Button>
            )}
          </div>

          <DataTable
            data={allUsers}
            columns={userColumns}
            keyExtractor={(row) => row.id}
            pageSize={8}
          />
        </TabsContent>

        {/* Tab 3: Official Signatories */}
        <TabsContent value="signatories" className="space-y-4">
          <form
            onSubmit={handleSaveSignatories}
            className="rounded-xl border border-slate-200 bg-white p-6 space-y-6 max-w-3xl"
          >
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Published Timetable Header & Signatories
              </h2>
              <p className="text-xs text-slate-500">
                Configure the official header, Director of APDO &amp; Dean of Faculty signatory labels, and upload signature pictures for printed timetables.
              </p>
            </div>

            {signatureError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-700 flex items-center justify-between">
                <span>{signatureError}</span>
                <button
                  type="button"
                  onClick={() => setSignatureError(null)}
                  className="font-medium hover:underline"
                >
                  Dismiss
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                label="Institution Name"
                required
                error={signatoryForm.formState.errors.institutionName?.message}
              >
                <Input
                  className="h-9"
                  {...signatoryForm.register('institutionName')}
                />
              </FormField>
              <FormField
                label="Issuing Office"
                required
                error={signatoryForm.formState.errors.officeName?.message}
              >
                <Input
                  className="h-9"
                  {...signatoryForm.register('officeName')}
                />
              </FormField>

              <FormField
                label="Director of APDO Title"
                required
                error={signatoryForm.formState.errors.preparedByTitle?.message}
              >
                <Input
                  className="h-9"
                  {...signatoryForm.register('preparedByTitle')}
                />
              </FormField>
              <FormField
                label="Director of APDO Name"
                required
                error={signatoryForm.formState.errors.preparedByName?.message}
              >
                <Input
                  className="h-9"
                  {...signatoryForm.register('preparedByName')}
                />
              </FormField>

              <FormField
                label="Dean of Faculty Title"
                required
                error={signatoryForm.formState.errors.checkedByTitle?.message}
              >
                <Input
                  className="h-9"
                  {...signatoryForm.register('checkedByTitle')}
                />
              </FormField>
              <FormField
                label="Default Dean Fallback Name"
                required
                error={signatoryForm.formState.errors.checkedByName?.message}
              >
                <Input
                  className="h-9"
                  {...signatoryForm.register('checkedByName')}
                />
              </FormField>
            </div>

            {/* Signature Picture Upload Cards */}
            <div className="border-t border-slate-100 pt-5 space-y-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Signature Pictures
                </h3>
                <p className="text-xs text-slate-500">
                  Upload transparent PNG, JPG, WEBP, or SVG signature images (max 2 MB) to appear on Published Timetables.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {/* Director of APDO Signature Upload */}
                <div className="rounded-lg border border-slate-200 bg-slate-50/40 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-slate-900">
                        Director of APDO
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {signatories.preparedByName}
                      </p>
                    </div>
                  </div>

                  <input
                    ref={apdoSigInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    className="hidden"
                    onChange={(e) => {
                      handleSignatoryImageUpload('APDO', e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />

                  <div
                    onClick={() =>
                      canUploadApdoSignature && apdoSigInputRef.current?.click()
                    }
                    className={`h-24 rounded-md border px-3 flex flex-col items-center justify-center bg-white ${
                      signatories.apdoSignatureUrl
                        ? 'border-slate-200'
                        : 'border-dashed border-slate-300'
                    } ${
                      canUploadApdoSignature
                        ? 'cursor-pointer hover:border-[#2E3192]/50'
                        : 'opacity-80'
                    }`}
                  >
                    {signatories.apdoSignatureUrl ? (
                      <img
                        src={signatories.apdoSignatureUrl}
                        alt="Director of APDO signature"
                        className="max-h-20 max-w-full object-contain"
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-1 text-[11px] text-slate-400">
                        <ImagePlus className="h-4 w-4" />
                        <span>No signature picture uploaded</span>
                      </div>
                    )}
                  </div>

                  {canUploadApdoSignature ? (
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => apdoSigInputRef.current?.click()}
                        className="h-8 text-xs whitespace-nowrap"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        <span>
                          {signatories.apdoSignatureUrl
                            ? 'Change Picture'
                            : 'Upload Signature'}
                        </span>
                      </Button>
                      {signatories.apdoSignatureUrl && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => clearSignatoryImage('APDO')}
                          className="h-8 text-xs text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                        >
                          <X className="h-3.5 w-3.5" />
                          <span>Remove</span>
                        </Button>
                      )}
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-400">
                      Managed by APDO Administrator.
                    </p>
                  )}
                </div>

                {/* Dean of Faculty Signature Upload */}
                <div className="rounded-lg border border-slate-200 bg-slate-50/40 p-4 space-y-3">
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold text-slate-900">
                      Dean of Faculty
                    </p>
                    {currentUser.role === 'SUPER_ADMIN' ? (
                      <Select
                        value={effectiveDeanFacultyId}
                        onValueChange={(v) =>
                          v !== null && setSelectedDeanFacultyId(v)
                        }
                      >
                        <SelectTrigger className="h-8 w-full bg-white text-xs">
                          <SelectValue>
                            {selectedDeanFaculty
                              ? `${selectedDeanFaculty.code} · ${selectedDeanFaculty.deanName}`
                              : 'Select faculty'}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {faculties.map((f) => (
                            <SelectItem key={f.id} value={f.id}>
                              {f.code} · {f.deanName}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <p className="text-[11px] text-slate-500">
                        {selectedDeanFaculty
                          ? `${selectedDeanFaculty.deanName} (${selectedDeanFaculty.name})`
                          : signatories.checkedByName}
                      </p>
                    )}
                  </div>

                  <input
                    ref={deanSigInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    className="hidden"
                    onChange={(e) => {
                      handleSignatoryImageUpload('DEAN', e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />

                  <div
                    onClick={() =>
                      canUploadDeanSignature && deanSigInputRef.current?.click()
                    }
                    className={`h-24 rounded-md border px-3 flex flex-col items-center justify-center bg-white ${
                      deanSignaturePreview
                        ? 'border-slate-200'
                        : 'border-dashed border-slate-300'
                    } ${
                      canUploadDeanSignature
                        ? 'cursor-pointer hover:border-[#2E3192]/50'
                        : 'opacity-80'
                    }`}
                  >
                    {deanSignaturePreview ? (
                      <img
                        src={deanSignaturePreview}
                        alt="Dean of Faculty signature"
                        className="max-h-20 max-w-full object-contain"
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-1 text-[11px] text-slate-400">
                        <ImagePlus className="h-4 w-4" />
                        <span>No signature picture uploaded</span>
                      </div>
                    )}
                  </div>

                  {canUploadDeanSignature ? (
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => deanSigInputRef.current?.click()}
                        className="h-8 text-xs whitespace-nowrap"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        <span>
                          {deanSignaturePreview
                            ? 'Change Picture'
                            : 'Upload Signature'}
                        </span>
                      </Button>
                      {deanSignaturePreview && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => clearSignatoryImage('DEAN')}
                          className="h-8 text-xs text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                        >
                          <X className="h-3.5 w-3.5" />
                          <span>Remove</span>
                        </Button>
                      )}
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-400">
                      Only the assigned Faculty Dean or APDO Admin can upload.
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-end border-t border-slate-100 pt-4">
              <Button
                type="submit"
                className="h-9 bg-[#2E3192] text-white hover:bg-[#2E3192]/90"
              >
                Update Signatories
              </Button>
            </div>
          </form>
        </TabsContent>
      </Tabs>

      {/* Add / Edit User Modal */}
      <Dialog open={userModalOpen} onOpenChange={setUserModalOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingUser ? 'Edit User Account' : 'Create User Account'}
            </DialogTitle>
            <DialogDescription>
              Configure Western University APDO role permissions and campus scope.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveUser} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                label="Full Name"
                required
                error={userForm.formState.errors.fullName?.message}
              >
                <Input className="h-9" {...userForm.register('fullName')} />
              </FormField>

              <FormField
                label="Email"
                required
                error={userForm.formState.errors.email?.message}
              >
                <Input
                  type="email"
                  className="h-9"
                  {...userForm.register('email')}
                />
              </FormField>

              <FormField
                label="Position / Title"
                required
                error={userForm.formState.errors.title?.message}
              >
                <Input className="h-9" {...userForm.register('title')} />
              </FormField>

              <FormField
                label="System Role"
                required
                error={userForm.formState.errors.role?.message}
              >
                <Controller
                  control={userForm.control}
                  name="role"
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={(v) =>
                        v !== null && field.onChange(v as UserRole)
                      }
                    >
                      <SelectTrigger className="w-full h-9">
                        <SelectValue>{ROLE_LABELS[field.value]}</SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="SUPER_ADMIN">Super Admin</SelectItem>
                        <SelectItem value="DEAN">Faculty Dean</SelectItem>
                        <SelectItem value="LECTURER">Lecturer</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>

              <FormField label="Faculty Assignment">
                <Controller
                  control={userForm.control}
                  name="facultyId"
                  render={({ field }) => {
                    const label =
                      !field.value || field.value === 'NONE'
                        ? 'University-wide'
                        : faculties.find((f) => f.id === field.value)?.code ??
                          field.value;
                    return (
                      <Select
                        value={field.value ?? 'NONE'}
                        onValueChange={(v) => v !== null && field.onChange(v)}
                      >
                        <SelectTrigger className="w-full h-9">
                          <SelectValue>{label}</SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="NONE">University-wide</SelectItem>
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

              <FormField label="Campus">
                <Controller
                  control={userForm.control}
                  name="campusId"
                  render={({ field }) => {
                    const cmp = campuses.find((c) => c.id === field.value);
                    return (
                      <Select
                        value={field.value ?? ''}
                        onValueChange={(v) => v !== null && field.onChange(v)}
                      >
                        <SelectTrigger className="w-full h-9">
                          <SelectValue>{cmp?.code ?? 'Select campus'}</SelectValue>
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

            <label className="flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={userForm.watch('isActive')}
                onChange={(e) => userForm.setValue('isActive', e.target.checked)}
                className="h-4 w-4 accent-[#2E3192]"
              />
              <span>Account active</span>
            </label>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setUserModalOpen(false)}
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
    </div>
  );
}
