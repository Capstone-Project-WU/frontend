export type UserRole = 'SUPER_ADMIN' | 'DEAN' | 'LECTURER';

export type AvailabilityStatus = 'AVAILABLE' | 'PREFERRED' | 'UNAVAILABLE';

export type RoomType = string;

export interface RoomTypeDefinition {
  id: string;
  code: string;
  name: string;
  description: string;
  defaultCapacity: number;
  isActive: boolean;
}

export type TimetableStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'CHECKED'
  | 'RETURNED'
  | 'APPROVED'
  | 'PUBLISHED';

export type ConflictSeverity = 'ERROR' | 'WARNING';

export type ConflictType =
  | 'LECTURER_DOUBLE_BOOKING'
  | 'ROOM_DOUBLE_BOOKING'
  | 'CLASS_OVERLAP'
  | 'BATCH_OVERLAP'
  | 'WRONG_ROOM_TYPE'
  | 'WRONG_CAMPUS'
  | 'LECTURER_UNAVAILABLE';

export type NotificationCategory =
  | 'REVIEW'
  | 'CONFLICT'
  | 'PUBLICATION'
  | 'SYSTEM'
  | 'AVAILABILITY';

export type DayOfWeek = 'MON' | 'TUE' | 'WED' | 'THU' | 'FRI' | 'SAT' | 'SUN';

export interface Campus {
  id: string;
  code: string;
  name: string;
  address: string;
  district: string;
  phone: string;
  isActive: boolean;
  totalBuildings: number;
}

export interface Faculty {
  id: string;
  code: string;
  name: string;
  deanId: string;
  deanName: string;
  email: string;
  isActive: boolean;
}

export interface Department {
  id: string;
  code: string;
  name: string;
  facultyId: string;
  headName: string;
  isActive: boolean;
}

export interface Major {
  id: string;
  code: string;
  name: string;
  departmentId: string;
  facultyId: string;
  campusIds: string[];
  degreeLevel: 'Bachelor' | 'Associate' | 'Master';
  durationYears: number;
  isActive: boolean;
}

export interface AcademicYear {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  status: 'ACTIVE' | 'UPCOMING' | 'ARCHIVED';
}

export interface Semester {
  id: string;
  academicYearId: string;
  name: string;
  code: string;
  startDate: string;
  endDate: string;
  registrationDeadline: string;
  isCurrent: boolean;
  status: 'ACTIVE' | 'UPCOMING' | 'COMPLETED';
}

export interface Shift {
  id: string;
  name: string;
  code: string;
  days: DayOfWeek[];
  startTime: string;
  endTime: string;
  isActive: boolean;
}

export interface TimeSlot {
  id: string;
  shiftId: string;
  label: string;
  startTime: string;
  endTime: string;
  order: number;
  durationMinutes: number;
}

export interface Room {
  id: string;
  code: string;
  name: string;
  campusId: string;
  building: string;
  floor: number;
  capacity: number;
  roomType: RoomType;
  facilities: string[];
  isActive: boolean;
}

export interface Batch {
  id: string;
  batchNumber: number;
  name: string;
  academicYearId: string;
  majorId: string;
  campusId: string;
  intakeYear: number;
  totalStudents?: number;
}

export interface AcademicClass {
  id: string;
  code: string;
  section: 'A' | 'B';
  batchId: string;
  majorId: string;
  facultyId: string;
  campusId: string;
  shiftId: string;
  academicYearId: string;
  semesterId: string;
  yearLevel: 1 | 2 | 3 | 4;
  studentCount?: number;
  defaultRoomId: string;
}

export interface Lecturer {
  id: string;
  staffCode: string;
  fullName: string;
  title: string;
  email: string;
  phone: string;
  departmentId: string;
  facultyId: string;
  campusIds: string[];
  specialization: string;
  maxWeeklyHours: number;
  employmentType: 'FULL_TIME' | 'PART_TIME';
  isActive: boolean;
}

export interface Course {
  id: string;
  code: string;
  title: string;
  majorId: string;
  departmentId: string;
  credits?: number;
  hoursPerWeek: number;
  requiredRoomType: RoomType;
  yearLevel: 1 | 2 | 3 | 4;
  semesterNumber: 1 | 2;
  isActive: boolean;
}

export interface ClassSession {
  id: string;
  semesterId: string;
  courseId: string;
  lecturerId: string;
  campusId: string;
  shiftId: string;
  classIds: string[];
  meetingsPerWeek: number;
  slotsPerMeeting: number;
  preferredRoomId?: string;
  isCombined: boolean;
}

export interface TimetablePlacement {
  id: string;
  timetableId: string;
  sessionId: string;
  courseId: string;
  lecturerId: string;
  roomId: string;
  classIds: string[];
  day: DayOfWeek;
  timeSlotId: string;
  isLocked: boolean;
  isCombined: boolean;
}

export interface Timetable {
  id: string;
  code: string;
  title: string;
  facultyId: string;
  majorId: string;
  campusId: string;
  shiftId: string;
  batchId: string;
  yearLevel: 1 | 2 | 3 | 4;
  semesterId: string;
  academicYearId: string;
  status: TimetableStatus;
  submittedBy?: string;
  submittedAt?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  reviewComments?: string;
  publishedAt?: string;
  conflictCount: number;
  placementsCount: number;
  updatedAt: string;
}

export interface ScheduleConflict {
  id: string;
  timetableId: string;
  placementId?: string;
  type: ConflictType;
  severity: ConflictSeverity;
  title: string;
  description: string;
  suggestedFix: string;
  affectedEntities: string[];
  day: DayOfWeek;
  timeSlotLabel: string;
  isResolved: boolean;
  detectedAt: string;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  category: NotificationCategory;
  isRead: boolean;
  createdAt: string;
  relatedTimetableId?: string;
  targetRoles: UserRole[];
}

export interface UserAccount {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  roleLabel: string;
  facultyId?: string;
  lecturerId?: string;
  campusId?: string;
  avatarInitials: string;
  avatarUrl?: string;
  title: string;
  phone?: string;
  officeLocation?: string;
  bio?: string;
  isActive: boolean;
}

export interface AcademicEvent {
  id: string;
  title: string;
  date: string;
  timeLabel: string;
  campusName: string;
  category: 'CALENDAR' | 'REVIEW' | 'EXAM' | 'DEADLINE';
}

export interface ActivityLog {
  id: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  target: string;
  timestamp: string;
  category: 'TIMETABLE' | 'CONFLICT' | 'REVIEW' | 'RESOURCE' | 'SYSTEM';
}

export interface LecturerAvailabilityEntry {
  lecturerId: string;
  campusId: string;
  day: DayOfWeek;
  timeSlotId: string;
  status: AvailabilityStatus;
}

export interface GeneratorRun {
  id: string;
  runCode: string;
  semesterId: string;
  campusId: string;
  facultyId: string;
  shiftId: string;
  triggeredBy: string;
  startedAt: string;
  durationSeconds: number;
  sessionsProcessed: number;
  placementsCreated: number;
  lockedPreserved: number;
  remainingConflicts: number;
  optimizationScore: number;
  status: 'COMPLETED' | 'PARTIAL';
  notes: string;
}

export interface ReviewLogEntry {
  id: string;
  timetableId: string;
  timetableCode: string;
  timetableTitle: string;
  facultyId: string;
  action: 'SUBMITTED' | 'CHECKED' | 'RETURNED' | 'APPROVED' | 'PUBLISHED';
  fromStatus: TimetableStatus;
  toStatus: TimetableStatus;
  actorName: string;
  actorRole: UserRole;
  comments?: string;
  timestamp: string;
}

export interface SignatoryConfig {
  preparedByTitle: string;
  preparedByName: string;
  checkedByTitle: string;
  checkedByName: string;
  approvedByTitle?: string;
  approvedByName?: string;
  institutionName: string;
  officeName: string;
  apdoSignatureUrl?: string;
  deanSignatureUrl?: string;
  deanSignatureUrlsByFaculty?: Record<string, string>;
}


