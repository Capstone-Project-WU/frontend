import type { Campus } from '@/src/types';

export const CAMPUSES: Campus[] = [
  {
    id: 'campus-tk',
    code: 'WU-TK',
    name: 'Toul Kork Main Campus',
    address: 'No. 145, Street 608, Sangkat Boeung Kak II',
    district: 'Khan Toul Kork, Phnom Penh',
    phone: '+855 23 998 201',
    isActive: true,
    totalBuildings: 5,
  },
  {
    id: 'campus-sm',
    code: 'WU-SM',
    name: 'Steung Meanchey Campus',
    address: 'No. 48, Street 217, Sangkat Steung Meanchey',
    district: 'Khan Meanchey, Phnom Penh',
    phone: '+855 23 998 202',
    isActive: true,
    totalBuildings: 3,
  },
  {
    id: 'campus-cc',
    code: 'WU-CC',
    name: 'Chroy Changvar Campus',
    address: 'National Road 6A, Sangkat Chroy Changvar',
    district: 'Khan Chroy Changvar, Phnom Penh',
    phone: '+855 23 998 203',
    isActive: true,
    totalBuildings: 3,
  },
  {
    id: 'campus-ss',
    code: 'WU-SS',
    name: 'Sen Sok Campus',
    address: 'Oknha Mong Reththy St (1928), Sangkat Phnom Penh Thmey',
    district: 'Khan Sen Sok, Phnom Penh',
    phone: '+855 23 998 204',
    isActive: true,
    totalBuildings: 2,
  },
];
