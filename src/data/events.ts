import type { AcademicEvent, ActivityLog } from '@/src/types';

export const ACADEMIC_EVENTS: AcademicEvent[] = [
  {
    id: 'evt-01',
    title: 'Dean Timetable Sign-Off Deadline (Semester 1)',
    date: '2026-12-04',
    timeLabel: '17:00',
    campusName: 'All Campuses',
    category: 'DEADLINE',
  },
  {
    id: 'evt-02',
    title: 'APDO Scheduling & Room Utilization Board',
    date: '2026-12-07',
    timeLabel: '09:00 – 11:00',
    campusName: 'Toul Kork Main Campus',
    category: 'REVIEW',
  },
  {
    id: 'evt-03',
    title: 'Semester 1 Official Timetable Publication',
    date: '2026-12-11',
    timeLabel: '08:00',
    campusName: 'All Campuses',
    category: 'CALENDAR',
  },
  {
    id: 'evt-04',
    title: 'Midterm Examination Slot Lock',
    date: '2026-12-18',
    timeLabel: '16:30',
    campusName: 'All Campuses',
    category: 'EXAM',
  },
];

export const RECENT_ACTIVITIES: ActivityLog[] = [
  {
    id: 'act-01',
    actorName: 'Arch. Sotheara Lim',
    actorRole: 'LECTURER',
    action: 'Updated studio draft placements for',
    target: 'Batch 20 Architecture (CC)',
    timestamp: '24 mins ago',
    category: 'TIMETABLE',
  },
  {
    id: 'act-02',
    actorName: 'Dr. Piseth Chann',
    actorRole: 'DEAN',
    action: 'Verified & checked schedule for',
    target: 'Batch 22 BBA Year 1 (Morning)',
    timestamp: '2 hours ago',
    category: 'REVIEW',
  },
  {
    id: 'act-03',
    actorName: 'Ms. Chanthou Keo',
    actorRole: 'LECTURER',
    action: 'Submitted for Dean review',
    target: 'Batch 21 Banking & Finance (SM)',
    timestamp: '5 hours ago',
    category: 'REVIEW',
  },
  {
    id: 'act-04',
    actorName: 'Bunthoeun Chan',
    actorRole: 'SUPER_ADMIN',
    action: 'Flagged room capacity conflict on',
    target: 'Computer Lab 202',
    timestamp: 'Yesterday, 16:40',
    category: 'CONFLICT',
  },
  {
    id: 'act-05',
    actorName: 'Prof. Dara Kem',
    actorRole: 'DEAN',
    action: 'Approved timetable for publication',
    target: 'Batch 22 Year 1 TEFL',
    timestamp: '2 days ago',
    category: 'REVIEW',
  },
];
