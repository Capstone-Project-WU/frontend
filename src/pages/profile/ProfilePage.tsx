import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Building2,
  Camera,
  CheckCircle2,
  KeyRound,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Trash2,
  AlertCircle,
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
import { PageHeader, StatusBadge } from '@/src/components/common';
import { FormField } from '@/src/components/forms/FormField';
import { useAppContext } from '@/src/hooks/useAuth';
import { useAcademicStore } from '@/src/hooks/useAcademicStore';
import { ROLE_LABELS } from '@/src/utils/formatters';

const profileSchema = z.object({
  fullName: z.string().trim().min(3, 'Full name must be at least 3 characters'),
  title: z.string().trim().min(2, 'Title is required'),
  email: z.string().trim().email('Enter a valid university email'),
  phone: z.string().trim().max(32).optional(),
  campusId: z.string().optional(),
  officeLocation: z.string().trim().max(120).optional(),
  bio: z.string().trim().max(320).optional(),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z
      .string()
      .min(6, 'New password must be at least 6 characters')
      .max(64),
    confirmPassword: z.string().min(1, 'Please confirm your new password'),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: 'New passwords do not match',
    path: ['confirmPassword'],
  });

type PasswordFormValues = z.infer<typeof passwordSchema>;

export function ProfilePage() {
  const { currentUser, updateCurrentUserProfile, changePassword, currentSemesterId } =
    useAppContext();
  const {
    campuses,
    faculties,
    semesters,
    rooms,
    timetables,
    placements,
    sessions,
    lecturers,
  } = useAcademicStore();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [profileNotice, setProfileNotice] = useState<string | null>(null);
  const [passwordNotice, setPasswordNotice] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const profileForm = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: currentUser.fullName,
      title: currentUser.title,
      email: currentUser.email,
      phone: currentUser.phone ?? '',
      campusId: currentUser.campusId ?? campuses[0]?.id ?? '',
      officeLocation: currentUser.officeLocation ?? '',
      bio: currentUser.bio ?? '',
    },
  });

  useEffect(() => {
    profileForm.reset({
      fullName: currentUser.fullName,
      title: currentUser.title,
      email: currentUser.email,
      phone: currentUser.phone ?? '',
      campusId: currentUser.campusId ?? campuses[0]?.id ?? '',
      officeLocation: currentUser.officeLocation ?? '',
      bio: currentUser.bio ?? '',
    });
  }, [currentUser, campuses, profileForm]);

  const passwordForm = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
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
      phone: values.phone || undefined,
      campusId: values.campusId || undefined,
      officeLocation: values.officeLocation || undefined,
      bio: values.bio || undefined,
      avatarInitials: initials || currentUser.avatarInitials,
    });
    setProfileNotice('Your profile details have been updated.');
  });

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setProfileNotice('Please choose an image smaller than 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateCurrentUserProfile({ avatarUrl: reader.result });
        setProfileNotice('Profile photo updated.');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleChangePassword = passwordForm.handleSubmit((values) => {
    setPasswordError(null);
    setPasswordNotice(null);
    const result = changePassword(values.currentPassword, values.newPassword);
    if (!result.ok) {
      setPasswordError(result.error ?? 'Could not update password.');
      return;
    }
    passwordForm.reset();
    setPasswordNotice('Password updated for your current session.');
  });

  const activeCampus = campuses.find((c) => c.id === currentUser.campusId);
  const activeFaculty = faculties.find((f) => f.id === currentUser.facultyId);
  const activeSemester = semesters.find((s) => s.id === currentSemesterId);
  const linkedLecturer = lecturers.find((l) => l.id === currentUser.lecturerId);

  const roleSummaryItems = useMemo(() => {
    if (currentUser.role === 'SUPER_ADMIN') {
      return [
        { label: 'Active Term', value: activeSemester?.code ?? '2026-S1' },
        { label: 'Campuses Managed', value: String(campuses.length) },
        { label: 'Classrooms Configured', value: String(rooms.length) },
        {
          label: 'Published Timetables',
          value: String(timetables.filter((t) => t.status === 'PUBLISHED').length),
        },
      ];
    }
    if (currentUser.role === 'DEAN') {
      const facultyTimetables = timetables.filter(
        (t) => t.facultyId === currentUser.facultyId
      );
      const pendingReviews = facultyTimetables.filter(
        (t) => t.status === 'SUBMITTED' || t.status === 'CHECKED'
      ).length;
      return [
        { label: 'Assigned Faculty', value: activeFaculty?.code ?? 'CST' },
        { label: 'Active Term', value: activeSemester?.code ?? '2026-S1' },
        { label: 'Faculty Timetables', value: String(facultyTimetables.length) },
        { label: 'Pending Reviews', value: String(pendingReviews) },
      ];
    }
    const mySessions = sessions.filter(
      (s) => s.lecturerId === currentUser.lecturerId
    );
    const myPlacements = placements.filter(
      (p) => p.lecturerId === currentUser.lecturerId
    );
    return [
      { label: 'Staff Code', value: linkedLecturer?.staffCode ?? 'LEC-001' },
      {
        label: 'Max Weekly Load',
        value: `${linkedLecturer?.maxWeeklyHours ?? 18} hrs`,
      },
      { label: 'Assigned Courses', value: String(mySessions.length) },
      { label: 'Scheduled Slots', value: String(myPlacements.length) },
    ];
  }, [
    currentUser.role,
    currentUser.facultyId,
    currentUser.lecturerId,
    activeSemester?.code,
    activeFaculty?.code,
    campuses.length,
    rooms.length,
    timetables,
    sessions,
    placements,
    linkedLecturer,
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Profile"
        description="Manage your university account details, profile photo, campus assignment, and login password."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Left Identity Summary Card */}
        <aside className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-6 space-y-5">
          <div className="flex flex-col items-center text-center space-y-3">
            <Avatar className="h-20 w-20 rounded-xl border border-slate-200">
              {currentUser.avatarUrl && (
                <AvatarImage
                  src={currentUser.avatarUrl}
                  alt={currentUser.fullName}
                  className="rounded-xl"
                />
              )}
              <AvatarFallback className="rounded-xl bg-[#2E3192] text-white text-xl font-bold">
                {currentUser.avatarInitials}
              </AvatarFallback>
            </Avatar>

            <div className="space-y-1">
              <h2 className="font-heading text-lg font-bold text-slate-900">
                {currentUser.fullName}
              </h2>
              <p className="text-xs font-medium text-[#2E3192]">
                {ROLE_LABELS[currentUser.role]}
              </p>
              <p className="text-xs text-slate-500">{currentUser.title}</p>
            </div>

            <StatusBadge status={currentUser.isActive ? 'ACTIVE' : 'INACTIVE'} />

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarUpload}
              className="hidden"
            />
            <div className="flex items-center gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                className="h-8 text-xs"
              >
                <Camera className="h-3.5 w-3.5" />
                <span>{currentUser.avatarUrl ? 'Change Photo' : 'Upload Photo'}</span>
              </Button>
              {currentUser.avatarUrl && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    updateCurrentUserProfile({ avatarUrl: undefined });
                    setProfileNotice('Profile photo removed.');
                  }}
                  className="h-8 text-xs text-red-600 hover:text-red-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Remove</span>
                </Button>
              )}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4 space-y-3 text-xs">
            <div className="flex items-start gap-2.5">
              <Mail className="h-4 w-4 shrink-0 text-slate-400 mt-0.5" />
              <div className="min-w-0">
                <p className="text-slate-400">University Email</p>
                <p className="font-medium text-slate-800 break-all">
                  {currentUser.email}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Phone className="h-4 w-4 shrink-0 text-slate-400 mt-0.5" />
              <div className="min-w-0">
                <p className="text-slate-400">Phone</p>
                <p className="font-medium text-slate-800 tabular-nums">
                  {currentUser.phone || 'Not provided'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Building2 className="h-4 w-4 shrink-0 text-slate-400 mt-0.5" />
              <div className="min-w-0">
                <p className="text-slate-400">Primary Campus</p>
                <p className="font-medium text-slate-800">
                  {activeCampus
                    ? `${activeCampus.code} · ${activeCampus.name}`
                    : 'All Campuses'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <ShieldCheck className="h-4 w-4 shrink-0 text-slate-400 mt-0.5" />
              <div className="min-w-0">
                <p className="text-slate-400">Faculty Scope</p>
                <p className="font-medium text-slate-800">
                  {activeFaculty ? activeFaculty.name : 'University-Wide (APDO)'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <MapPin className="h-4 w-4 shrink-0 text-slate-400 mt-0.5" />
              <div className="min-w-0">
                <p className="text-slate-400">Office Location</p>
                <p className="font-medium text-slate-800">
                  {currentUser.officeLocation || 'Not specified'}
                </p>
              </div>
            </div>
          </div>
        </aside>

        {/* Right Forms & Operational Summary */}
        <div className="lg:col-span-8 space-y-6">
          {/* Role-Contextual Summary Strip */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {roleSummaryItems.map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-slate-200 bg-white px-4 py-3.5"
              >
                <p className="text-[11px] font-medium text-slate-500">
                  {item.label}
                </p>
                <p className="mt-1 text-lg font-bold text-slate-900 tabular-nums">
                  {item.value}
                </p>
              </div>
            ))}
          </div>

          {/* Personal & Contact Form */}
          <form
            onSubmit={handleSaveProfile}
            className="rounded-xl border border-slate-200 bg-white p-6 space-y-5"
          >
            <div>
              <h3 className="font-heading text-base font-semibold text-slate-900">
                Personal &amp; Contact Information
              </h3>
              <p className="text-xs text-slate-500">
                Keep your contact details and primary campus accurate for timetable
                coordination.
              </p>
            </div>

            {profileNotice && (
              <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4" />
                  {profileNotice}
                </span>
                <button
                  type="button"
                  onClick={() => setProfileNotice(null)}
                  className="text-emerald-700 hover:underline"
                >
                  Dismiss
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                label="Full Name"
                htmlFor="prof-name"
                required
                error={profileForm.formState.errors.fullName?.message}
              >
                <Input
                  id="prof-name"
                  className="h-9"
                  {...profileForm.register('fullName')}
                />
              </FormField>

              <FormField
                label="Academic / Operational Title"
                htmlFor="prof-title"
                required
                error={profileForm.formState.errors.title?.message}
              >
                <Input
                  id="prof-title"
                  className="h-9"
                  {...profileForm.register('title')}
                />
              </FormField>

              <FormField
                label="University Email"
                htmlFor="prof-email"
                required
                error={profileForm.formState.errors.email?.message}
              >
                <Input
                  id="prof-email"
                  type="email"
                  className="h-9"
                  {...profileForm.register('email')}
                />
              </FormField>

              <FormField
                label="Phone Number"
                htmlFor="prof-phone"
                error={profileForm.formState.errors.phone?.message}
              >
                <Input
                  id="prof-phone"
                  placeholder="+855 12 000 000"
                  className="h-9"
                  {...profileForm.register('phone')}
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

              <FormField
                label="Office / Room Location"
                htmlFor="prof-office"
                error={profileForm.formState.errors.officeLocation?.message}
              >
                <Input
                  id="prof-office"
                  placeholder="Building A · Room 104"
                  className="h-9"
                  {...profileForm.register('officeLocation')}
                />
              </FormField>
            </div>

            <FormField
              label="Role Responsibilities & Bio"
              htmlFor="prof-bio"
              error={profileForm.formState.errors.bio?.message}
            >
              <textarea
                id="prof-bio"
                rows={3}
                placeholder="Briefly describe your department or scheduling responsibilities..."
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#2E3192] focus:outline-none focus:ring-1 focus:ring-[#2E3192]"
                {...profileForm.register('bio')}
              />
            </FormField>

            <div className="flex justify-end border-t border-slate-100 pt-4">
              <Button
                type="submit"
                className="h-9 bg-[#2E3192] text-white hover:bg-[#2E3192]/90"
              >
                Save Profile Changes
              </Button>
            </div>
          </form>

          {/* Security & Password Card */}
          <form
            onSubmit={handleChangePassword}
            className="rounded-xl border border-slate-200 bg-white p-6 space-y-4"
          >
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-[#2E3192]" />
              <div>
                <h3 className="font-heading text-base font-semibold text-slate-900">
                  Update Password
                </h3>
                <p className="text-xs text-slate-500">
                  Change the password used to sign in with {currentUser.email}.
                </p>
              </div>
            </div>

            {passwordError && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700"
              >
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{passwordError}</span>
              </div>
            )}

            {passwordNotice && (
              <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{passwordNotice}</span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FormField
                label="Current Password"
                htmlFor="pw-current"
                required
                error={passwordForm.formState.errors.currentPassword?.message}
              >
                <Input
                  id="pw-current"
                  type="password"
                  placeholder="••••••••"
                  className="h-9"
                  {...passwordForm.register('currentPassword')}
                />
              </FormField>

              <FormField
                label="New Password"
                htmlFor="pw-new"
                required
                error={passwordForm.formState.errors.newPassword?.message}
              >
                <Input
                  id="pw-new"
                  type="password"
                  placeholder="Min. 6 characters"
                  className="h-9"
                  {...passwordForm.register('newPassword')}
                />
              </FormField>

              <FormField
                label="Confirm New Password"
                htmlFor="pw-confirm"
                required
                error={passwordForm.formState.errors.confirmPassword?.message}
              >
                <Input
                  id="pw-confirm"
                  type="password"
                  placeholder="Re-enter password"
                  className="h-9"
                  {...passwordForm.register('confirmPassword')}
                />
              </FormField>
            </div>

            <div className="flex justify-end border-t border-slate-100 pt-4">
              <Button type="submit" variant="outline" className="h-9">
                Update Password
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
