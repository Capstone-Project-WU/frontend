import type { LecturerAvailabilityEntry } from '@/src/types';

export const LECTURER_AVAILABILITY: LecturerAvailabilityEntry[] = [
  // Mr. Rithy Sreng - Toul Kork
  { lecturerId: 'lec-rithy', campusId: 'campus-tk', day: 'MON', timeSlotId: 'slot-m1', status: 'PREFERRED' },
  { lecturerId: 'lec-rithy', campusId: 'campus-tk', day: 'MON', timeSlotId: 'slot-m2', status: 'PREFERRED' },
  { lecturerId: 'lec-rithy', campusId: 'campus-tk', day: 'TUE', timeSlotId: 'slot-m1', status: 'AVAILABLE' },
  { lecturerId: 'lec-rithy', campusId: 'campus-tk', day: 'TUE', timeSlotId: 'slot-m2', status: 'AVAILABLE' },
  { lecturerId: 'lec-rithy', campusId: 'campus-tk', day: 'WED', timeSlotId: 'slot-m1', status: 'PREFERRED' },
  { lecturerId: 'lec-rithy', campusId: 'campus-tk', day: 'WED', timeSlotId: 'slot-m2', status: 'AVAILABLE' },
  { lecturerId: 'lec-rithy', campusId: 'campus-tk', day: 'THU', timeSlotId: 'slot-a1', status: 'AVAILABLE' },
  { lecturerId: 'lec-rithy', campusId: 'campus-tk', day: 'FRI', timeSlotId: 'slot-e1', status: 'UNAVAILABLE' },
  { lecturerId: 'lec-rithy', campusId: 'campus-tk', day: 'FRI', timeSlotId: 'slot-e2', status: 'UNAVAILABLE' },
  { lecturerId: 'lec-rithy', campusId: 'campus-tk', day: 'SAT', timeSlotId: 'slot-m1', status: 'AVAILABLE' },
  // Mr. Rithy Sreng - Steung Meanchey
  { lecturerId: 'lec-rithy', campusId: 'campus-sm', day: 'THU', timeSlotId: 'slot-m1', status: 'PREFERRED' },
  { lecturerId: 'lec-rithy', campusId: 'campus-sm', day: 'THU', timeSlotId: 'slot-m2', status: 'AVAILABLE' },
  // Ms. Sreypov Heng - Toul Kork
  { lecturerId: 'lec-sreypov', campusId: 'campus-tk', day: 'MON', timeSlotId: 'slot-a1', status: 'PREFERRED' },
  { lecturerId: 'lec-sreypov', campusId: 'campus-tk', day: 'WED', timeSlotId: 'slot-a1', status: 'PREFERRED' },
  { lecturerId: 'lec-sreypov', campusId: 'campus-tk', day: 'THU', timeSlotId: 'slot-a2', status: 'AVAILABLE' },
  { lecturerId: 'lec-sreypov', campusId: 'campus-tk', day: 'FRI', timeSlotId: 'slot-m1', status: 'UNAVAILABLE' },
  // Dr. Visal Sok - Toul Kork
  { lecturerId: 'lec-visal', campusId: 'campus-tk', day: 'TUE', timeSlotId: 'slot-e1', status: 'PREFERRED' },
  { lecturerId: 'lec-visal', campusId: 'campus-tk', day: 'FRI', timeSlotId: 'slot-e2', status: 'UNAVAILABLE' },
];
