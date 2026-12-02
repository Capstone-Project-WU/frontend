import type {
  AcademicClass,
  AvailabilityStatus,
  ConflictSeverity,
  ConflictType,
  Course,
  DayOfWeek,
  Lecturer,
  LecturerAvailabilityEntry,
  Room,
  RoomTypeDefinition,
  ScheduleConflict,
  TimeSlot,
  Timetable,
  TimetablePlacement,
} from '@/src/types';

export interface SchedulingContext {
  courses: Course[];
  lecturers: Lecturer[];
  rooms: Room[];
  roomTypes?: RoomTypeDefinition[];
  classes: AcademicClass[];
  timetables: Timetable[];
  timeSlots: TimeSlot[];
  availability: LecturerAvailabilityEntry[];
}

export interface PlacementDiagnostic {
  id: string;
  placementId: string;
  type: ConflictType;
  severity: ConflictSeverity;
  title: string;
  description: string;
  suggestedFix: string;
}

const DEFAULT_ROOM_TYPE_LABELS: Record<string, string> = {
  SIMPLE_ROOM: 'Simple Room',
  COMPUTER_LAB: 'Computer Lab',
  LECTURE_HALL: 'Simple Room',
};

export function getRoomTypeLabel(
  roomTypeId: string,
  roomTypes?: RoomTypeDefinition[]
): string {
  const matched = roomTypes?.find((rt) => rt.id === roomTypeId || rt.code === roomTypeId);
  if (matched) return matched.name;
  if (DEFAULT_ROOM_TYPE_LABELS[roomTypeId]) return DEFAULT_ROOM_TYPE_LABELS[roomTypeId];
  return roomTypeId
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function getLecturerAvailabilityStatus(
  lecturerId: string,
  campusId: string,
  day: DayOfWeek,
  timeSlotId: string,
  availability: LecturerAvailabilityEntry[]
): AvailabilityStatus {
  const entry = availability.find(
    (a) =>
      a.lecturerId === lecturerId &&
      a.campusId === campusId &&
      a.day === day &&
      a.timeSlotId === timeSlotId
  );
  return entry?.status ?? 'AVAILABLE';
}

const ORDERED_WEEK_DAYS: DayOfWeek[] = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

export function getLecturerPreferredCount(
  lecturerId: string,
  campusId: string,
  timeSlots: TimeSlot[],
  availability: LecturerAvailabilityEntry[]
): number {
  if (!lecturerId) return 0;
  const slotIds = new Set(timeSlots.map((s) => s.id));
  return availability.filter(
    (a) =>
      a.lecturerId === lecturerId &&
      (!campusId || a.campusId === campusId) &&
      a.status === 'PREFERRED' &&
      (slotIds.size === 0 || slotIds.has(a.timeSlotId))
  ).length;
}

export function getLecturerSlotOptions(
  lecturerId: string,
  campusId: string,
  selectedDay: DayOfWeek,
  timeSlots: TimeSlot[],
  availability: LecturerAvailabilityEntry[],
  includeSunday = false
): {
  hasPreferred: boolean;
  allowedDays: DayOfWeek[];
  allowedSlotsForDay: TimeSlot[];
  firstPreferredSlot?: { day: DayOfWeek; timeSlotId: string };
} {
  const candidateDays = includeSunday
    ? ORDERED_WEEK_DAYS
    : ORDERED_WEEK_DAYS.filter((d) => d !== 'SUN');
  const sortedSlots = [...timeSlots].sort((a, b) => a.order - b.order);

  if (!lecturerId || sortedSlots.length === 0) {
    return {
      hasPreferred: false,
      allowedDays: [],
      allowedSlotsForDay: [],
    };
  }

  const slotIds = new Set(sortedSlots.map((s) => s.id));
  const preferredEntries = availability.filter(
    (a) =>
      a.lecturerId === lecturerId &&
      (!campusId || a.campusId === campusId) &&
      a.status === 'PREFERRED' &&
      slotIds.has(a.timeSlotId)
  );

  const hasPreferred = preferredEntries.length > 0;

  if (!hasPreferred) {
    return {
      hasPreferred: false,
      allowedDays: [],
      allowedSlotsForDay: [],
    };
  }

  const allowedDays = candidateDays.filter((d) =>
    sortedSlots.some(
      (s) =>
        getLecturerAvailabilityStatus(lecturerId, campusId, d, s.id, availability) ===
        'PREFERRED'
    )
  );

  const allowedSlotsForDay = sortedSlots.filter(
    (s) =>
      getLecturerAvailabilityStatus(
        lecturerId,
        campusId,
        selectedDay,
        s.id,
        availability
      ) === 'PREFERRED'
  );

  let firstPreferredSlot: { day: DayOfWeek; timeSlotId: string } | undefined;
  for (const d of allowedDays) {
    const firstSlot = sortedSlots.find(
      (s) =>
        getLecturerAvailabilityStatus(lecturerId, campusId, d, s.id, availability) ===
        'PREFERRED'
    );
    if (firstSlot) {
      firstPreferredSlot = { day: d, timeSlotId: firstSlot.id };
      break;
    }
  }

  return {
    hasPreferred: true,
    allowedDays,
    allowedSlotsForDay,
    firstPreferredSlot,
  };
}

export function detectPlacementConflicts(
  placement: TimetablePlacement,
  allPlacements: TimetablePlacement[],
  ctx: SchedulingContext
): PlacementDiagnostic[] {
  const diagnostics: PlacementDiagnostic[] = [];

  const course = ctx.courses.find((c) => c.id === placement.courseId);
  const lecturer = ctx.lecturers.find((l) => l.id === placement.lecturerId);
  const room = ctx.rooms.find((r) => r.id === placement.roomId);
  const slot = ctx.timeSlots.find((s) => s.id === placement.timeSlotId);
  const timetable = ctx.timetables.find((t) => t.id === placement.timetableId);
  const placedClasses = ctx.classes.filter((c) => placement.classIds.includes(c.id));

  const concurrent = allPlacements.filter(
    (other) =>
      other.id !== placement.id &&
      other.day === placement.day &&
      other.timeSlotId === placement.timeSlotId
  );

  // 1. Lecturer double booking
  const lecturerOverlap = concurrent.find(
    (other) => other.lecturerId === placement.lecturerId
  );
  if (lecturerOverlap) {
    const otherCourse = ctx.courses.find((c) => c.id === lecturerOverlap.courseId);
    const otherRoom = ctx.rooms.find((r) => r.id === lecturerOverlap.roomId);
    diagnostics.push({
      id: `${placement.id}-lec-overlap`,
      placementId: placement.id,
      type: 'LECTURER_DOUBLE_BOOKING',
      severity: 'ERROR',
      title: `Lecturer double-booked on ${placement.day}`,
      description: `${lecturer?.fullName ?? 'Lecturer'} is also scheduled for ${
        otherCourse?.code ?? 'another course'
      } in ${otherRoom?.code ?? 'another room'} during ${slot?.label ?? 'this slot'}.`,
      suggestedFix: 'Move one placement to an open slot or assign an available co-lecturer.',
    });
  }

  // 2. Room double booking
  const roomOverlap = concurrent.find((other) => other.roomId === placement.roomId);
  if (roomOverlap) {
    const otherCourse = ctx.courses.find((c) => c.id === roomOverlap.courseId);
    diagnostics.push({
      id: `${placement.id}-room-overlap`,
      placementId: placement.id,
      type: 'ROOM_DOUBLE_BOOKING',
      severity: 'ERROR',
      title: `Room ${room?.code ?? ''} double-booked`,
      description: `${room?.code ?? 'Room'} is simultaneously occupied by ${
        otherCourse?.code ?? 'another session'
      } on ${placement.day} (${slot?.label ?? ''}).`,
      suggestedFix: 'Select an idle classroom on the same campus or relocate the slot.',
    });
  }

  // 3. Class overlap
  const classOverlap = concurrent.find((other) =>
    other.classIds.some((cid) => placement.classIds.includes(cid))
  );
  if (classOverlap) {
    const sharedIds = classOverlap.classIds.filter((cid) =>
      placement.classIds.includes(cid)
    );
    const sharedNames = ctx.classes
      .filter((c) => sharedIds.includes(c.id))
      .map((c) => c.code)
      .join(', ');
    diagnostics.push({
      id: `${placement.id}-cls-overlap`,
      placementId: placement.id,
      type: 'CLASS_OVERLAP',
      severity: 'ERROR',
      title: 'Class section overlap',
      description: `${sharedNames || 'Class section'} already has a scheduled course on ${
        placement.day
      } at ${slot?.label ?? ''}.`,
      suggestedFix: 'Move one of the overlapping sessions to a non-conflicting day or slot.',
    });
  }

  // 4. Batch overlap (same batch has non-combined concurrent sessions or conflicting batch group)
  const myBatchIds = new Set(placedClasses.map((c) => c.batchId));
  if (myBatchIds.size > 0 && !classOverlap) {
    const batchOverlap = concurrent.find((other) => {
      const otherClasses = ctx.classes.filter((c) => other.classIds.includes(c.id));
      return (
        other.timetableId === placement.timetableId &&
        otherClasses.some((oc) => myBatchIds.has(oc.batchId)) &&
        other.courseId === placement.courseId
      );
    });
    if (batchOverlap) {
      diagnostics.push({
        id: `${placement.id}-batch-overlap`,
        placementId: placement.id,
        type: 'BATCH_OVERLAP',
        severity: 'WARNING',
        title: 'Batch parallel section warning',
        description: `Multiple sections of the same batch are taking ${
          course?.code ?? 'this course'
        } concurrently instead of a combined group.`,
        suggestedFix: 'Consider merging sections in Combined Classes if room capacity allows.',
      });
    }
  }

  // 5. Wrong room type
  if (course && room && course.requiredRoomType !== room.roomType) {
    const requiredLabel = getRoomTypeLabel(course.requiredRoomType, ctx.roomTypes);
    const actualLabel = getRoomTypeLabel(room.roomType, ctx.roomTypes);
    diagnostics.push({
      id: `${placement.id}-room-type`,
      placementId: placement.id,
      type: 'WRONG_ROOM_TYPE',
      severity: 'ERROR',
      title: 'Room type mismatch',
      description: `${course.code} requires a ${requiredLabel}, but ${room.code} is a ${actualLabel}.`,
      suggestedFix: `Reassign to a ${requiredLabel} on the target campus.`,
    });
  }

  // 6. Wrong campus (room campus vs timetable/class campus, or lecturer campus assignment)
  const expectedCampusId = timetable?.campusId ?? placedClasses[0]?.campusId;
  if (room && expectedCampusId && room.campusId !== expectedCampusId) {
    diagnostics.push({
      id: `${placement.id}-campus`,
      placementId: placement.id,
      type: 'WRONG_CAMPUS',
      severity: 'ERROR',
      title: 'Room campus mismatch',
      description: `Room ${room.code} belongs to a different campus than the batch schedule.`,
      suggestedFix: 'Assign a classroom located at the same campus as the batch.',
    });
  } else if (
    lecturer &&
    expectedCampusId &&
    !lecturer.campusIds.includes(expectedCampusId)
  ) {
    diagnostics.push({
      id: `${placement.id}-lec-campus`,
      placementId: placement.id,
      type: 'WRONG_CAMPUS',
      severity: 'WARNING',
      title: 'Lecturer not assigned to campus',
      description: `${lecturer.fullName} does not have this campus in their assigned teaching campuses.`,
      suggestedFix: 'Update lecturer campus assignments or choose a campus-assigned lecturer.',
    });
  }

  // 7. Lecturer unavailable
  if (lecturer && expectedCampusId) {
    const avail = ctx.availability.find(
      (a) =>
        a.lecturerId === lecturer.id &&
        a.campusId === expectedCampusId &&
        a.day === placement.day &&
        a.timeSlotId === placement.timeSlotId
    );
    if (avail?.status === 'UNAVAILABLE') {
      diagnostics.push({
        id: `${placement.id}-unavailable`,
        placementId: placement.id,
        type: 'LECTURER_UNAVAILABLE',
        severity: 'WARNING',
        title: 'Lecturer marked unavailable',
        description: `${lecturer.fullName} marked ${placement.day} (${
          slot?.label ?? ''
        }) as Unavailable at this campus.`,
        suggestedFix: 'Relocate to a Preferred or Available teaching window.',
      });
    }
  }

  return diagnostics;
}

export function detectAllConflicts(
  allPlacements: TimetablePlacement[],
  ctx: SchedulingContext
): ScheduleConflict[] {
  const results: ScheduleConflict[] = [];
  const seenKeys = new Set<string>();

  for (const placement of allPlacements) {
    const diags = detectPlacementConflicts(placement, allPlacements, ctx);
    const course = ctx.courses.find((c) => c.id === placement.courseId);
    const lecturer = ctx.lecturers.find((l) => l.id === placement.lecturerId);
    const room = ctx.rooms.find((r) => r.id === placement.roomId);
    const slot = ctx.timeSlots.find((s) => s.id === placement.timeSlotId);
    const classCodes = ctx.classes
      .filter((c) => placement.classIds.includes(c.id))
      .map((c) => c.code);

    for (const diag of diags) {
      // Deduplicate symmetric double-booking warnings across the same slot & resource
      const dedupeKey =
        diag.type === 'LECTURER_DOUBLE_BOOKING'
          ? `${diag.type}-${placement.lecturerId}-${placement.day}-${placement.timeSlotId}`
          : diag.type === 'ROOM_DOUBLE_BOOKING'
          ? `${diag.type}-${placement.roomId}-${placement.day}-${placement.timeSlotId}`
          : diag.id;

      if (seenKeys.has(dedupeKey)) continue;
      seenKeys.add(dedupeKey);

      results.push({
        id: diag.id,
        timetableId: placement.timetableId,
        placementId: placement.id,
        type: diag.type,
        severity: diag.severity,
        title: diag.title,
        description: diag.description,
        suggestedFix: diag.suggestedFix,
        affectedEntities: [
          course?.code ?? placement.courseId,
          lecturer?.fullName ?? placement.lecturerId,
          room?.code ?? placement.roomId,
          ...classCodes,
        ].filter(Boolean),
        day: placement.day,
        timeSlotLabel: slot?.label ?? placement.timeSlotId,
        isResolved: false,
        detectedAt: new Date().toISOString(),
      });
    }
  }

  return results;
}

export function tryAutoResolvePlacement(
  placementId: string,
  allPlacements: TimetablePlacement[],
  ctx: SchedulingContext
): { updated: TimetablePlacement[]; summary: string } | null {
  const target = allPlacements.find((p) => p.id === placementId);
  if (!target) return null;

  const timetable = ctx.timetables.find((t) => t.id === target.timetableId);
  const course = ctx.courses.find((c) => c.id === target.courseId);
  const targetCampusId =
    timetable?.campusId ??
    ctx.classes.find((c) => target.classIds.includes(c.id))?.campusId;

  const candidateRooms = ctx.rooms.filter(
    (r) =>
      r.isActive &&
      (!targetCampusId || r.campusId === targetCampusId) &&
      (!course || r.roomType === course.requiredRoomType)
  );
  const fallbackRooms = ctx.rooms.filter(
    (r) => r.isActive && (!targetCampusId || r.campusId === targetCampusId)
  );
  const roomPool = candidateRooms.length > 0 ? candidateRooms : fallbackRooms;

  const shiftSlots = timetable
    ? ctx.timeSlots.filter((s) => s.shiftId === timetable.shiftId)
    : ctx.timeSlots;
  const slotPool = shiftSlots.length > 0 ? shiftSlots : ctx.timeSlots;
  const days: TimetablePlacement['day'][] = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

  // Try keeping same day/slot with a valid room first
  for (const r of roomPool) {
    const candidate: TimetablePlacement = { ...target, roomId: r.id };
    const nextAll = allPlacements.map((p) => (p.id === target.id ? candidate : p));
    if (detectPlacementConflicts(candidate, nextAll, ctx).length === 0) {
      return {
        updated: nextAll,
        summary: `Reassigned ${course?.code ?? 'course'} to room ${r.code} (${target.day}).`,
      };
    }
  }

  // Otherwise search across days, slots, and rooms
  for (const d of days) {
    for (const s of slotPool) {
      for (const r of roomPool) {
        const candidate: TimetablePlacement = {
          ...target,
          day: d,
          timeSlotId: s.id,
          roomId: r.id,
        };
        const nextAll = allPlacements.map((p) => (p.id === target.id ? candidate : p));
        if (detectPlacementConflicts(candidate, nextAll, ctx).length === 0) {
          return {
            updated: nextAll,
            summary: `Moved ${course?.code ?? 'course'} to ${d} (${s.label}) in ${r.code}.`,
          };
        }
      }
    }
  }

  return null;
}

export interface GeneratorOptions {
  semesterId: string;
  campusId: string; // 'ALL' or specific id
  facultyId: string; // 'ALL' or specific id
  shiftId: string; // 'ALL' or specific id
  respectLocked: boolean;
  enforceRoomType: boolean;
  enforceAvailability: boolean;
  prioritizePreferred: boolean;
  reoptimizeUnlocked?: boolean;
}

export interface SessionLike {
  id: string;
  semesterId: string;
  courseId: string;
  lecturerId: string;
  campusId: string;
  shiftId: string;
  classIds: string[];
  meetingsPerWeek: number;
  preferredRoomId?: string;
  isCombined: boolean;
}

export function findBestPlacementForSession(
  sess: SessionLike,
  targetTimetable: Timetable,
  existingPlacements: TimetablePlacement[],
  ctx: SchedulingContext,
  options: {
    enforceRoomType?: boolean;
    enforceAvailability?: boolean;
    prioritizePreferred?: boolean;
    idSuffix?: string;
  } = {}
): { placement: TimetablePlacement; availabilityStatus: AvailabilityStatus } | null {
  const {
    enforceRoomType = true,
    enforceAvailability = true,
    prioritizePreferred = true,
    idSuffix = `${Date.now()}`,
  } = options;

  const course = ctx.courses.find((c) => c.id === sess.courseId);
  const shiftSlots = ctx.timeSlots
    .filter((s) => s.shiftId === sess.shiftId)
    .sort((a, b) => a.order - b.order);
  const slotPool =
    shiftSlots.length > 0
      ? shiftSlots
      : [...ctx.timeSlots].sort((a, b) => a.order - b.order);

  const matchingRooms = ctx.rooms.filter(
    (r) =>
      r.isActive &&
      r.campusId === sess.campusId &&
      (!enforceRoomType || !course || r.roomType === course.requiredRoomType)
  );
  const fallbackCampusRooms = ctx.rooms.filter(
    (r) => r.isActive && r.campusId === sess.campusId
  );
  const baseRooms =
    matchingRooms.length > 0
      ? matchingRooms
      : enforceRoomType
      ? []
      : fallbackCampusRooms;
  const preferredRoom = baseRooms.find((r) => r.id === sess.preferredRoomId);
  const orderedRooms = preferredRoom
    ? [preferredRoom, ...baseRooms.filter((r) => r.id !== preferredRoom.id)]
    : baseRooms;

  if (orderedRooms.length === 0 || slotPool.length === 0) {
    return null;
  }

  const preferredCount = getLecturerPreferredCount(
    sess.lecturerId,
    sess.campusId,
    slotPool,
    ctx.availability
  );
  if (enforceAvailability && preferredCount === 0) {
    return null;
  }

  const days: DayOfWeek[] = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  const usedDays = new Set(
    existingPlacements.filter((p) => p.sessionId === sess.id).map((p) => p.day)
  );

  let bestScore = -Infinity;
  let bestCandidate: TimetablePlacement | null = null;
  let bestStatus: AvailabilityStatus = 'AVAILABLE';

  for (const d of days) {
    for (const s of slotPool) {
      const availStatus = getLecturerAvailabilityStatus(
        sess.lecturerId,
        sess.campusId,
        d,
        s.id,
        ctx.availability
      );

      if (enforceAvailability && availStatus !== 'PREFERRED') {
        continue;
      }

      for (const r of orderedRooms) {
        const candidate: TimetablePlacement = {
          id: `plc-gen-${idSuffix}`,
          timetableId: targetTimetable.id,
          sessionId: sess.id,
          courseId: sess.courseId,
          lecturerId: sess.lecturerId,
          roomId: r.id,
          classIds: sess.classIds,
          day: d,
          timeSlotId: s.id,
          isLocked: false,
          isCombined: sess.isCombined,
        };

        const diags = detectPlacementConflicts(candidate, existingPlacements, ctx);
        const blockingErrors = diags.filter((diag) => diag.severity === 'ERROR');
        if (blockingErrors.length > 0) continue;

        let score = 0;
        if (availStatus === 'PREFERRED') {
          score += prioritizePreferred ? 1000 : 200;
        } else if (availStatus === 'AVAILABLE') {
          score += 200;
        } else {
          score -= 1000;
        }

        if (!usedDays.has(d)) score += 100;
        if (r.id === sess.preferredRoomId) score += 25;
        // Prefer fewer warnings (such as lecturer off-campus warning)
        score -= diags.length * 10;

        if (score > bestScore) {
          bestScore = score;
          bestCandidate = candidate;
          bestStatus = availStatus;
        }
      }
    }
  }

  if (!bestCandidate) return null;
  return { placement: bestCandidate, availabilityStatus: bestStatus };
}

export function generateConflictFreePlacements(
  existingPlacements: TimetablePlacement[],
  sessions: SessionLike[],
  ctx: SchedulingContext,
  opts: GeneratorOptions
): {
  nextPlacements: TimetablePlacement[];
  sessionsProcessed: number;
  placementsCreated: number;
  lockedPreserved: number;
  preferredMatchedCount: number;
  availableMatchedCount: number;
} {
  const targetSessions = sessions.filter((sess) => {
    if (sess.semesterId !== opts.semesterId) return false;
    if (opts.campusId !== 'ALL' && sess.campusId !== opts.campusId) return false;
    if (opts.shiftId !== 'ALL' && sess.shiftId !== opts.shiftId) return false;
    if (opts.facultyId !== 'ALL') {
      const sessClasses = ctx.classes.filter((c) => sess.classIds.includes(c.id));
      if (!sessClasses.some((c) => c.facultyId === opts.facultyId)) return false;
    }
    return true;
  });

  const targetSessionIds = new Set(targetSessions.map((s) => s.id));
  let nextPlacements =
    opts.reoptimizeUnlocked || !opts.respectLocked
      ? existingPlacements.filter((p) => {
          if (!targetSessionIds.has(p.sessionId)) return true;
          return opts.respectLocked ? p.isLocked : false;
        })
      : [...existingPlacements];

  const lockedPreserved = nextPlacements.filter((p) => p.isLocked).length;

  let placementsCreated = 0;
  let preferredMatchedCount = 0;
  let availableMatchedCount = 0;

  for (const sess of targetSessions) {
    const existingForSession = nextPlacements.filter((p) => p.sessionId === sess.id);
    const needed = Math.max(0, sess.meetingsPerWeek - existingForSession.length);
    if (needed === 0) continue;

    const sessClass = ctx.classes.find((c) => sess.classIds.includes(c.id));
    const targetTimetable =
      ctx.timetables.find(
        (t) =>
          t.semesterId === sess.semesterId &&
          t.campusId === sess.campusId &&
          t.shiftId === sess.shiftId &&
          (!sessClass || t.batchId === sessClass.batchId)
      ) ??
      ctx.timetables.find(
        (t) =>
          t.semesterId === sess.semesterId &&
          t.campusId === sess.campusId &&
          t.shiftId === sess.shiftId
      ) ??
      ctx.timetables[0];

    if (!targetTimetable) continue;

    for (let k = 0; k < needed; k++) {
      const match = findBestPlacementForSession(
        sess,
        targetTimetable,
        nextPlacements,
        ctx,
        {
          enforceRoomType: opts.enforceRoomType,
          enforceAvailability: opts.enforceAvailability,
          prioritizePreferred: opts.prioritizePreferred,
          idSuffix: `${Date.now()}-${placementsCreated}-${k}`,
        }
      );

      if (match) {
        nextPlacements = [...nextPlacements, match.placement];
        placementsCreated += 1;
        if (match.availabilityStatus === 'PREFERRED') {
          preferredMatchedCount += 1;
        } else {
          availableMatchedCount += 1;
        }
      }
    }
  }

  return {
    nextPlacements,
    sessionsProcessed: targetSessions.length,
    placementsCreated,
    lockedPreserved,
    preferredMatchedCount,
    availableMatchedCount,
  };
}

