import type { Shift } from '@/src/types';

export const SHIFTS: Shift[] = [
  {
    id: 'shift-morning',
    name: 'Morning Shift',
    code: 'MRN',
    days: ['MON', 'TUE', 'WED', 'THU', 'FRI'],
    startTime: '07:30',
    endTime: '11:30',
    isActive: true,
  },
  {
    id: 'shift-afternoon',
    name: 'Afternoon Shift',
    code: 'AFT',
    days: ['MON', 'TUE', 'WED', 'THU', 'FRI'],
    startTime: '13:30',
    endTime: '17:00',
    isActive: true,
  },
  {
    id: 'shift-evening',
    name: 'Evening Shift',
    code: 'EVN',
    days: ['MON', 'TUE', 'WED', 'THU', 'FRI'],
    startTime: '17:30',
    endTime: '20:45',
    isActive: true,
  },
  {
    id: 'shift-weekend',
    name: 'Weekend Shift',
    code: 'WKD',
    days: ['SAT', 'SUN'],
    startTime: '07:30',
    endTime: '17:00',
    isActive: true,
  },
];
