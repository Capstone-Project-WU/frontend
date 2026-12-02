import type { AcademicYear } from '@/src/types';

export const ACADEMIC_YEARS: AcademicYear[] = [
  {
    id: 'ay-2024-2025',
    name: '2024–2025',
    startDate: '2024-10-14',
    endDate: '2025-08-15',
    isCurrent: false,
    status: 'ARCHIVED',
  },
  {
    id: 'ay-2025-2026',
    name: '2025–2026',
    startDate: '2025-10-13',
    endDate: '2026-08-14',
    isCurrent: false,
    status: 'ARCHIVED',
  },
  {
    id: 'ay-2026-2027',
    name: '2026–2027',
    startDate: '2026-10-12',
    endDate: '2027-08-13',
    isCurrent: true,
    status: 'ACTIVE',
  },
];
