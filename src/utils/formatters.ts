import type { TimetableStatus, ConflictSeverity, UserRole } from '@/src/types';

export function formatShortDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function formatRelativeTime(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export const TIMETABLE_STATUS_LABELS: Record<TimetableStatus, string> = {
  DRAFT: 'Draft',
  SUBMITTED: 'Pending Review',
  CHECKED: 'Checked',
  RETURNED: 'Returned',
  APPROVED: 'Approved',
  PUBLISHED: 'Published',
};

export const CONFLICT_SEVERITY_LABELS: Record<ConflictSeverity, string> = {
  ERROR: 'Error',
  WARNING: 'Warning',
};

export const ROLE_LABELS: Record<UserRole, string> = {
  SUPER_ADMIN: 'Super Admin',
  DEAN: 'Dean',
  LECTURER: 'Lecturer',
};
