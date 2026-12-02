import React, { createContext, useContext, useState } from 'react';
import {
  CAMPUSES,
  FACULTIES,
  DEPARTMENTS,
  MAJORS,
  ACADEMIC_YEARS,
  SEMESTERS,
  SHIFTS,
  TIME_SLOTS,
  ROOMS,
  ROOM_TYPES,
  BATCHES,
  CLASSES,
  LECTURERS,
  COURSES,
  CLASS_SESSIONS,
  TIMETABLES,
  TIMETABLE_PLACEMENTS,
  LECTURER_AVAILABILITY,
  GENERATOR_RUNS,
  REVIEW_LOGS,
} from '@/src/data';
import { useAppContext } from '@/src/hooks/useAuth';
import type {
  AcademicClass,
  AcademicYear,
  AvailabilityStatus,
  Batch,
  Campus,
  ClassSession,
  Course,
  DayOfWeek,
  Department,
  Faculty,
  GeneratorRun,
  Lecturer,
  LecturerAvailabilityEntry,
  Major,
  ReviewLogEntry,
  Room,
  RoomTypeDefinition,
  Semester,
  Shift,
  SignatoryConfig,
  TimeSlot,
  Timetable,
  TimetablePlacement,
  TimetableStatus,
  UserRole,
} from '@/src/types';

interface AcademicStoreValue {
  campuses: Campus[];
  setCampuses: React.Dispatch<React.SetStateAction<Campus[]>>;
  faculties: Faculty[];
  setFaculties: React.Dispatch<React.SetStateAction<Faculty[]>>;
  departments: Department[];
  setDepartments: React.Dispatch<React.SetStateAction<Department[]>>;
  majors: Major[];
  setMajors: React.Dispatch<React.SetStateAction<Major[]>>;
  academicYears: AcademicYear[];
  setAcademicYears: React.Dispatch<React.SetStateAction<AcademicYear[]>>;
  selectCurrentAcademicYear: (id: string) => void;
  semesters: Semester[];
  setSemesters: React.Dispatch<React.SetStateAction<Semester[]>>;
  selectCurrentSemester: (id: string) => void;
  shifts: Shift[];
  setShifts: React.Dispatch<React.SetStateAction<Shift[]>>;
  timeSlots: TimeSlot[];
  setTimeSlots: React.Dispatch<React.SetStateAction<TimeSlot[]>>;
  rooms: Room[];
  setRooms: React.Dispatch<React.SetStateAction<Room[]>>;
  roomTypes: RoomTypeDefinition[];
  setRoomTypes: React.Dispatch<React.SetStateAction<RoomTypeDefinition[]>>;
  batches: Batch[];
  setBatches: React.Dispatch<React.SetStateAction<Batch[]>>;
  classes: AcademicClass[];
  setClasses: React.Dispatch<React.SetStateAction<AcademicClass[]>>;
  lecturers: Lecturer[];
  setLecturers: React.Dispatch<React.SetStateAction<Lecturer[]>>;
  courses: Course[];
  setCourses: React.Dispatch<React.SetStateAction<Course[]>>;
  availability: LecturerAvailabilityEntry[];
  setAvailability: React.Dispatch<React.SetStateAction<LecturerAvailabilityEntry[]>>;
  setAvailabilitySlot: (
    lecturerId: string,
    campusId: string,
    day: DayOfWeek,
    timeSlotId: string,
    status: AvailabilityStatus
  ) => void;
  sessions: ClassSession[];
  setSessions: React.Dispatch<React.SetStateAction<ClassSession[]>>;
  timetables: Timetable[];
  setTimetables: React.Dispatch<React.SetStateAction<Timetable[]>>;
  deleteTimetable: (timetableId: string) => void;
  placements: TimetablePlacement[];
  setPlacements: React.Dispatch<React.SetStateAction<TimetablePlacement[]>>;
  movePlacement: (placementId: string, day: DayOfWeek, timeSlotId: string) => boolean;
  togglePlacementLock: (placementId: string) => void;
  resolvedConflictIds: string[];
  resolveConflict: (conflictId: string) => void;
  reopenConflict: (conflictId: string) => void;
  generatorRuns: GeneratorRun[];
  setGeneratorRuns: React.Dispatch<React.SetStateAction<GeneratorRun[]>>;
  reviewLogs: ReviewLogEntry[];
  addReviewAction: (params: {
    timetableId: string;
    nextStatus: Exclude<TimetableStatus, 'DRAFT'>;
    actorName: string;
    actorRole: UserRole;
    comments?: string;
  }) => void;
  signatories: SignatoryConfig;
  setSignatories: React.Dispatch<React.SetStateAction<SignatoryConfig>>;
}

const AcademicStoreContext = createContext<AcademicStoreValue | null>(null);

export function AcademicStoreProvider({ children }: { children: React.ReactNode }) {
  const { setCurrentAcademicYearId, setCurrentSemesterId } = useAppContext();

  const [campuses, setCampuses] = useState<Campus[]>(CAMPUSES);
  const [faculties, setFaculties] = useState<Faculty[]>(FACULTIES);
  const [departments, setDepartments] = useState<Department[]>(DEPARTMENTS);
  const [majors, setMajors] = useState<Major[]>(MAJORS);
  const [academicYears, setAcademicYears] = useState<AcademicYear[]>(ACADEMIC_YEARS);
  const [semesters, setSemesters] = useState<Semester[]>(SEMESTERS);
  const [shifts, setShifts] = useState<Shift[]>(SHIFTS);
  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>(TIME_SLOTS);
  const [rooms, setRooms] = useState<Room[]>(ROOMS);
  const [roomTypes, setRoomTypes] = useState<RoomTypeDefinition[]>(ROOM_TYPES);
  const [batches, setBatches] = useState<Batch[]>(BATCHES);
  const [classes, setClasses] = useState<AcademicClass[]>(CLASSES);
  const [lecturers, setLecturers] = useState<Lecturer[]>(LECTURERS);
  const [courses, setCourses] = useState<Course[]>(COURSES);
  const [availability, setAvailability] =
    useState<LecturerAvailabilityEntry[]>(LECTURER_AVAILABILITY);
  const [sessions, setSessions] = useState<ClassSession[]>(CLASS_SESSIONS);
  const [timetables, setTimetables] = useState<Timetable[]>(TIMETABLES);
  const [placements, setPlacements] = useState<TimetablePlacement[]>(TIMETABLE_PLACEMENTS);
  const [resolvedConflictIds, setResolvedConflictIds] = useState<string[]>([
    'conf-06',
  ]);
  const [generatorRuns, setGeneratorRuns] = useState<GeneratorRun[]>(GENERATOR_RUNS);
  const [reviewLogs, setReviewLogs] = useState<ReviewLogEntry[]>(REVIEW_LOGS);
  const [signatories, setSignatories] = useState<SignatoryConfig>({
    institutionName: 'Western University Cambodia',
    officeName: 'Academic Planning & Operations Office (APDO)',
    preparedByTitle: 'Director of APDO',
    preparedByName: 'Bunthoeun Chan, Director of APDO',
    checkedByTitle: 'Dean of Faculty',
    checkedByName: 'Faculty Dean',
    deanSignatureUrlsByFaculty: {},
  });

  const selectCurrentAcademicYear = (id: string) => {
    setAcademicYears((prev) =>
      prev.map((year) => ({
        ...year,
        isCurrent: year.id === id,
        status: year.id === id ? 'ACTIVE' : year.status === 'ACTIVE' ? 'ARCHIVED' : year.status,
      }))
    );
    setCurrentAcademicYearId(id);
  };

  const selectCurrentSemester = (id: string) => {
    const matched = semesters.find((s) => s.id === id);
    setSemesters((prev) =>
      prev.map((sem) => ({
        ...sem,
        isCurrent: sem.id === id,
        status: sem.id === id ? 'ACTIVE' : sem.status === 'ACTIVE' ? 'COMPLETED' : sem.status,
      }))
    );
    setCurrentSemesterId(id);
    if (matched) {
      selectCurrentAcademicYear(matched.academicYearId);
    }
  };

  const setAvailabilitySlot = (
    lecturerId: string,
    campusId: string,
    day: DayOfWeek,
    timeSlotId: string,
    status: AvailabilityStatus
  ) => {
    setAvailability((prev) => {
      const idx = prev.findIndex(
        (e) =>
          e.lecturerId === lecturerId &&
          e.campusId === campusId &&
          e.day === day &&
          e.timeSlotId === timeSlotId
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { lecturerId, campusId, day, timeSlotId, status };
        return next;
      }
      return [...prev, { lecturerId, campusId, day, timeSlotId, status }];
    });
  };

  const movePlacement = (
    placementId: string,
    day: DayOfWeek,
    timeSlotId: string
  ): boolean => {
    const target = placements.find((p) => p.id === placementId);
    if (!target || target.isLocked) return false;
    setPlacements((prev) =>
      prev.map((p) => (p.id === placementId ? { ...p, day, timeSlotId } : p))
    );
    return true;
  };

  const togglePlacementLock = (placementId: string) => {
    setPlacements((prev) =>
      prev.map((p) =>
        p.id === placementId ? { ...p, isLocked: !p.isLocked } : p
      )
    );
  };

  const resolveConflict = (conflictId: string) => {
    setResolvedConflictIds((prev) =>
      prev.includes(conflictId) ? prev : [...prev, conflictId]
    );
  };

  const reopenConflict = (conflictId: string) => {
    setResolvedConflictIds((prev) => prev.filter((id) => id !== conflictId));
  };

  const addReviewAction = ({
    timetableId,
    nextStatus,
    actorName,
    actorRole,
    comments,
  }: {
    timetableId: string;
    nextStatus: Exclude<TimetableStatus, 'DRAFT'>;
    actorName: string;
    actorRole: UserRole;
    comments?: string;
  }) => {
    const target = timetables.find((t) => t.id === timetableId);
    if (!target) return;
    const now = new Date().toISOString();

    setTimetables((prev) =>
      prev.map((t) =>
        t.id === timetableId
          ? {
              ...t,
              status: nextStatus,
              reviewedBy: actorName,
              reviewedAt: now,
              reviewComments: comments ?? t.reviewComments,
              publishedAt: nextStatus === 'PUBLISHED' ? now : t.publishedAt,
              updatedAt: now,
            }
          : t
      )
    );

    const newLog: ReviewLogEntry = {
      id: `rev-${Date.now()}`,
      timetableId: target.id,
      timetableCode: target.code,
      timetableTitle: target.title,
      facultyId: target.facultyId,
      action: nextStatus,
      fromStatus: target.status,
      toStatus: nextStatus,
      actorName,
      actorRole,
      comments,
      timestamp: now,
    };
    setReviewLogs((prev) => [newLog, ...prev]);
  };

  const deleteTimetable = (timetableId: string) => {
    setTimetables((prev) => prev.filter((t) => t.id !== timetableId));
    setPlacements((prev) => prev.filter((p) => p.timetableId !== timetableId));
    setReviewLogs((prev) => prev.filter((r) => r.timetableId !== timetableId));
  };

  return (
    <AcademicStoreContext.Provider
      value={{
        campuses,
        setCampuses,
        faculties,
        setFaculties,
        departments,
        setDepartments,
        majors,
        setMajors,
        academicYears,
        setAcademicYears,
        selectCurrentAcademicYear,
        semesters,
        setSemesters,
        selectCurrentSemester,
        shifts,
        setShifts,
        timeSlots,
        setTimeSlots,
        rooms,
        setRooms,
        roomTypes,
        setRoomTypes,
        batches,
        setBatches,
        classes,
        setClasses,
        lecturers,
        setLecturers,
        courses,
        setCourses,
        availability,
        setAvailability,
        setAvailabilitySlot,
        sessions,
        setSessions,
        timetables,
        setTimetables,
        deleteTimetable,
        placements,
        setPlacements,
        movePlacement,
        togglePlacementLock,
        resolvedConflictIds,
        resolveConflict,
        reopenConflict,
        generatorRuns,
        setGeneratorRuns,
        reviewLogs,
        addReviewAction,
        signatories,
        setSignatories,
      }}
    >
      {children}
    </AcademicStoreContext.Provider>
  );
}

export function useAcademicStore() {
  const ctx = useContext(AcademicStoreContext);
  if (!ctx) {
    throw new Error('useAcademicStore must be used inside AcademicStoreProvider');
  }
  return ctx;
}
