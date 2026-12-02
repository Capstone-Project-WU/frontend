import type { Semester } from '@/src/types';

export const SEMESTERS: Semester[] = [
  {
    id: 'sem-2526-2',
    academicYearId: 'ay-2025-2026',
    name: 'Semester 2 (2025–2026)',
    code: '2025-S2',
    startDate: '2026-03-16',
    endDate: '2026-07-24',
    registrationDeadline: '2026-03-27',
    isCurrent: false,
    status: 'COMPLETED',
  },
  {
    id: 'sem-2627-1',
    academicYearId: 'ay-2026-2027',
    name: 'Semester 1 (2026–2027)',
    code: '2026-S1',
    startDate: '2026-10-12',
    endDate: '2027-02-19',
    registrationDeadline: '2026-10-23',
    isCurrent: true,
    status: 'ACTIVE',
  },
  {
    id: 'sem-2627-2',
    academicYearId: 'ay-2026-2027',
    name: 'Semester 2 (2026–2027)',
    code: '2026-S2',
    startDate: '2027-03-15',
    endDate: '2027-07-23',
    registrationDeadline: '2027-03-26',
    isCurrent: false,
    status: 'UPCOMING',
  },
];
