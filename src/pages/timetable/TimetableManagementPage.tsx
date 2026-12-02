import { useEffect, useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Plus,
  CalendarPlus,
  AlertTriangle,
  CheckCircle2,
  Trash2,
  Lock,
  Unlock,
  Users,
  Star,
  Ban,
  Sparkles,
  SlidersHorizontal,
  ListChecks,
  X,
} from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/src/components/ui/dialog';
import {
  PageHeader,
  FilterDropdown,
  StatusBadge,
  ConflictAlert,
  ConfirmDialog,
  EmptyState,
} from '@/src/components/common';
import {
  TimetableGrid,
  type CellDragHighlight,
  type TimetableGridItem,
} from '@/src/components/timetable/TimetableGrid';
import { FormField } from '@/src/components/forms/FormField';
import { CombinedClassesPage } from './CombinedClassesPage';
import { useAcademicStore } from '@/src/hooks/useAcademicStore';
import { useAppContext } from '@/src/hooks/useAuth';
import {
  detectPlacementConflicts,
  findBestPlacementForSession,
  getLecturerAvailabilityStatus,
  getLecturerPreferredCount,
  getLecturerSlotOptions,
  getRoomTypeLabel,
} from '@/src/utils/scheduling';
import type { DayOfWeek, Timetable, TimetablePlacement } from '@/src/types';

const DAYS: { value: DayOfWeek; label: string }[] = [
  { value: 'MON', label: 'Monday' },
  { value: 'TUE', label: 'Tuesday' },
  { value: 'WED', label: 'Wednesday' },
  { value: 'THU', label: 'Thursday' },
  { value: 'FRI', label: 'Friday' },
  { value: 'SAT', label: 'Saturday' },
  { value: 'SUN', label: 'Sunday' },
];

const placementSchema = z.object({
  courseId: z.string().min(1, 'Select course'),
  lecturerId: z.string().min(1, 'Select lecturer'),
  roomId: z.string().min(1, 'Select room'),
  classIds: z.array(z.string()).min(1, 'Select at least one class'),
  day: z.enum(['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']),
  timeSlotId: z.string().min(1, 'Select time slot'),
  isLocked: z.boolean(),
});

type PlacementFormValues = z.infer<typeof placementSchema>;

const newTimetableSchema = z.object({
  code: z.string().trim().min(4, 'Code required'),
  title: z.string().trim().min(5, 'Title required'),
  batchId: z.string().min(1, 'Select batch'),
  shiftId: z.string().min(1, 'Select shift'),
  semesterId: z.string().min(1, 'Select semester'),
});

type NewTimetableValues = z.infer<typeof newTimetableSchema>;

interface TimetableManagementPageProps {
  initialTab?: 'schedule' | 'combined';
}

export function TimetableManagementPage({
  initialTab = 'schedule',
}: TimetableManagementPageProps) {
  const {
    timetables,
    setTimetables,
    deleteTimetable,
    placements,
    setPlacements,
    movePlacement,
    togglePlacementLock,
    sessions,
    campuses,
    faculties,
    majors,
    batches,
    semesters,
    shifts,
    timeSlots,
    courses,
    lecturers,
    rooms,
    roomTypes,
    classes,
    availability,
  } = useAcademicStore();
  const { currentUser, currentSemesterId } = useAppContext();

  const isLecturer = currentUser.role === 'LECTURER';
  const canEdit = currentUser.role === 'SUPER_ADMIN' || currentUser.role === 'DEAN';

  const [activeTab, setActiveTab] = useState<'schedule' | 'combined'>(initialTab);
  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  // Collapsible optional filters so the default view stays clean and effortless
  const [showFilters, setShowFilters] = useState(false);
  const [campusFilter, setCampusFilter] = useState('ALL');
  const [facultyFilter, setFacultyFilter] = useState(
    currentUser.role === 'DEAN' && currentUser.facultyId ? currentUser.facultyId : 'ALL'
  );
  const [majorFilter, setMajorFilter] = useState('ALL');
  const [batchFilter, setBatchFilter] = useState('ALL');
  const [semesterFilter, setSemesterFilter] = useState(currentSemesterId || 'ALL');

  const [showSessionsDrawer, setShowSessionsDrawer] = useState(false);
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);
  const [draggingSource, setDraggingSource] = useState<
    { type: 'placement'; id: string } | { type: 'session'; id: string } | null
  >(null);

  const activeFiltersCount = [
    campusFilter !== 'ALL',
    currentUser.role !== 'DEAN' && facultyFilter !== 'ALL',
    majorFilter !== 'ALL',
    batchFilter !== 'ALL',
    semesterFilter !== (currentSemesterId || 'ALL'),
  ].filter(Boolean).length;

  const filteredTimetables = useMemo(() => {
    return timetables.filter((tt) => {
      if (campusFilter !== 'ALL' && tt.campusId !== campusFilter) return false;
      if (facultyFilter !== 'ALL' && tt.facultyId !== facultyFilter) return false;
      if (majorFilter !== 'ALL' && tt.majorId !== majorFilter) return false;
      if (batchFilter !== 'ALL' && tt.batchId !== batchFilter) return false;
      if (semesterFilter !== 'ALL' && tt.semesterId !== semesterFilter) return false;
      return true;
    });
  }, [
    timetables,
    campusFilter,
    facultyFilter,
    majorFilter,
    batchFilter,
    semesterFilter,
  ]);

  const [selectedTimetableId, setSelectedTimetableId] = useState<string>(
    timetables.find((t) => t.status === 'RETURNED' || t.status === 'DRAFT')?.id ??
      timetables[0]?.id ??
      ''
  );

  const activeTimetable = useMemo(() => {
    return (
      filteredTimetables.find((t) => t.id === selectedTimetableId) ??
      filteredTimetables[0] ??
      null
    );
  }, [filteredTimetables, selectedTimetableId]);

  const [placementDialogOpen, setPlacementDialogOpen] = useState(false);
  const [editingPlacement, setEditingPlacement] =
    useState<TimetablePlacement | null>(null);
  const [createTtOpen, setCreateTtOpen] = useState(false);
  const [deleteTtConfirmOpen, setDeleteTtConfirmOpen] = useState(false);

  const placementForm = useForm<PlacementFormValues>({
    resolver: zodResolver(placementSchema),
    defaultValues: {
      courseId: courses[0]?.id ?? '',
      lecturerId: lecturers[0]?.id ?? '',
      roomId: rooms[0]?.id ?? '',
      classIds: [],
      day: 'MON',
      timeSlotId: timeSlots[0]?.id ?? '',
      isLocked: false,
    },
  });

  const ttForm = useForm<NewTimetableValues>({
    resolver: zodResolver(newTimetableSchema),
    defaultValues: {
      code: '',
      title: '',
      batchId: batches[0]?.id ?? '',
      shiftId: shifts[0]?.id ?? '',
      semesterId: currentSemesterId || semesters[0]?.id || '',
    },
  });

  const scopedPlacements = useMemo(() => {
    if (isLecturer && currentUser.lecturerId) {
      const ttIds = new Set(filteredTimetables.map((t) => t.id));
      return placements.filter(
        (p) =>
          p.lecturerId === currentUser.lecturerId &&
          (ttIds.size === 0 || ttIds.has(p.timetableId))
      );
    }
    if (!activeTimetable) return [];
    return placements.filter((p) => p.timetableId === activeTimetable.id);
  }, [isLecturer, currentUser.lecturerId, filteredTimetables, placements, activeTimetable]);

  const schedulingCtx = useMemo(
    () => ({
      courses,
      lecturers,
      rooms,
      roomTypes,
      classes,
      timetables,
      timeSlots,
      availability,
    }),
    [courses, lecturers, rooms, roomTypes, classes, timetables, timeSlots, availability]
  );

  const diagnosticsByPlacement = useMemo(() => {
    const map = new Map<string, ReturnType<typeof detectPlacementConflicts>>();
    for (const p of scopedPlacements) {
      map.set(p.id, detectPlacementConflicts(p, placements, schedulingCtx));
    }
    return map;
  }, [scopedPlacements, placements, schedulingCtx]);

  const flatConflicts = useMemo(() => {
    const items: ReturnType<typeof detectPlacementConflicts> = [];
    diagnosticsByPlacement.forEach((list) => items.push(...list));
    return items;
  }, [diagnosticsByPlacement]);

  const visibleTimeSlots = useMemo(() => {
    if (isLecturer) return timeSlots;
    if (!activeTimetable) return timeSlots.slice(0, 2);
    const shiftSlots = timeSlots.filter((s) => s.shiftId === activeTimetable.shiftId);
    const usedIds = new Set(scopedPlacements.map((p) => p.timeSlotId));
    const extras = timeSlots.filter(
      (s) => s.shiftId !== activeTimetable.shiftId && usedIds.has(s.id)
    );
    return [...shiftSlots, ...extras].sort((a, b) => a.order - b.order);
  }, [isLecturer, activeTimetable, timeSlots, scopedPlacements]);

  const activeShift = shifts.find((s) => s.id === activeTimetable?.shiftId);
  const includeSunday =
    Boolean(activeShift?.days.includes('SUN')) ||
    scopedPlacements.some((p) => p.day === 'SUN');

  const getCellHighlight = (
    day: DayOfWeek,
    timeSlotId: string
  ): CellDragHighlight => {
    if (!draggingSource || !activeTimetable) return null;

    if (draggingSource.type === 'placement') {
      const plc = placements.find((p) => p.id === draggingSource.id);
      if (!plc) return null;
      if (plc.day === day && plc.timeSlotId === timeSlotId) return null;

      const availStatus = getLecturerAvailabilityStatus(
        plc.lecturerId,
        activeTimetable.campusId,
        day,
        timeSlotId,
        availability
      );
      if (availStatus !== 'PREFERRED') return 'BLOCKED';

      const candidate: TimetablePlacement = { ...plc, day, timeSlotId };
      const diags = detectPlacementConflicts(candidate, placements, schedulingCtx);
      const hasError = diags.some((d) => d.severity === 'ERROR');
      return hasError ? 'WARNING' : 'SUGGESTED';
    }

    const sess = sessions.find((s) => s.id === draggingSource.id);
    if (!sess) return null;
    const availStatus = getLecturerAvailabilityStatus(
      sess.lecturerId,
      activeTimetable.campusId,
      day,
      timeSlotId,
      availability
    );
    if (availStatus !== 'PREFERRED') return 'BLOCKED';

    const concurrent = placements.filter(
      (p) => p.day === day && p.timeSlotId === timeSlotId
    );
    const lecBusy = concurrent.some((p) => p.lecturerId === sess.lecturerId);
    const clsBusy = concurrent.some((p) =>
      p.classIds.some((cid) => sess.classIds.includes(cid))
    );
    const crs = courses.find((c) => c.id === sess.courseId);
    const campusActiveRooms = rooms.filter(
      (r) => r.campusId === activeTimetable.campusId && r.isActive
    );
    const suitableRooms = campusActiveRooms.filter(
      (r) => !crs || r.roomType === crs.requiredRoomType
    );
    const roomPool = suitableRooms.length > 0 ? suitableRooms : campusActiveRooms;
    const freeRoomExists = roomPool.some(
      (r) => !concurrent.some((p) => p.roomId === r.id)
    );

    if (lecBusy || clsBusy || !freeRoomExists) return 'WARNING';
    return 'SUGGESTED';
  };

  const relevantSessions = useMemo(() => {
    if (!activeTimetable) return [];
    return sessions.filter(
      (s) =>
        s.campusId === activeTimetable.campusId &&
        s.shiftId === activeTimetable.shiftId
    );
  }, [sessions, activeTimetable]);

  const unplacedSessionsCount = useMemo(() => {
    return relevantSessions.reduce((count, sess) => {
      const placed = placements.filter((p) => p.sessionId === sess.id).length;
      return count + (placed < sess.meetingsPerWeek ? 1 : 0);
    }, 0);
  }, [relevantSessions, placements]);

  const gridItems: TimetableGridItem[] = useMemo(() => {
    return scopedPlacements.map((p) => {
      const crs = courses.find((c) => c.id === p.courseId);
      const lec = lecturers.find((l) => l.id === p.lecturerId);
      const room = rooms.find((r) => r.id === p.roomId);
      const clsNames = classes
        .filter((c) => p.classIds.includes(c.id))
        .map((c) => c.section)
        .join('+');
      const diags = diagnosticsByPlacement.get(p.id) ?? [];

      return {
        id: p.id,
        day: p.day,
        timeSlotId: p.timeSlotId,
        courseCode: crs?.code ?? p.courseId,
        courseTitle: crs?.title ?? 'Course',
        lecturerName: lec?.fullName ?? 'Unassigned',
        roomCode: room?.code ?? p.roomId,
        classLabel: clsNames ? `Sec ${clsNames}` : `${p.classIds.length} cls`,
        isLocked: p.isLocked,
        isCombined: p.isCombined || p.classIds.length > 1,
        hasConflict: diags.length > 0,
        conflictSummary: diags[0]?.title,
      };
    });
  }, [scopedPlacements, courses, lecturers, rooms, classes, diagnosticsByPlacement]);

  const targetTimetableClasses = useMemo(() => {
    if (!activeTimetable) return classes;
    const batchMatches = classes.filter(
      (c) => c.batchId === activeTimetable.batchId
    );
    return batchMatches.length > 0
      ? batchMatches
      : classes.filter((c) => c.campusId === activeTimetable.campusId);
  }, [activeTimetable, classes]);

  const campusRooms = useMemo(() => {
    if (!activeTimetable) return rooms;
    const matched = rooms.filter(
      (r) => r.campusId === activeTimetable.campusId && r.isActive
    );
    return matched.length > 0 ? matched : rooms;
  }, [activeTimetable, rooms]);

  const openAddPlacement = (day: DayOfWeek = 'MON', slotId?: string) => {
    if (!canEdit || !activeTimetable) return;
    setEditingPlacement(null);

    const slotPool = visibleTimeSlots.length > 0 ? visibleTimeSlots : timeSlots;
    const defaultCampus = activeTimetable.campusId;

    // Prefer a lecturer who has selected Preferred times (matching clicked cell first, if applicable)
    const matchingCellLec = slotId
      ? lecturers.find(
          (l) =>
            getLecturerAvailabilityStatus(
              l.id,
              defaultCampus,
              day,
              slotId,
              availability
            ) === 'PREFERRED'
        )
      : undefined;
    const preferredLec =
      matchingCellLec ??
      lecturers.find(
        (l) =>
          getLecturerPreferredCount(l.id, defaultCampus, slotPool, availability) > 0
      );
    const defaultLecId = preferredLec?.id ?? lecturers[0]?.id ?? '';

    let initialDay: DayOfWeek = day;
    let initialSlotId = slotId ?? slotPool[0]?.id ?? timeSlots[0]?.id ?? '';

    if (defaultLecId) {
      const opts = getLecturerSlotOptions(
        defaultLecId,
        defaultCampus,
        day,
        slotPool,
        availability,
        includeSunday
      );
      if (opts.hasPreferred && opts.firstPreferredSlot) {
        const clickedIsPreferred =
          slotId &&
          opts.allowedDays.includes(day) &&
          getLecturerAvailabilityStatus(
            defaultLecId,
            defaultCampus,
            day,
            slotId,
            availability
          ) === 'PREFERRED';
        if (!clickedIsPreferred) {
          initialDay = opts.firstPreferredSlot.day;
          initialSlotId = opts.firstPreferredSlot.timeSlotId;
        }
      }
    }

    const batchClasses = classes.filter(
      (c) => c.batchId === activeTimetable.batchId
    );
    const defaultRoom =
      campusRooms[0]?.id ?? rooms[0]?.id ?? '';
    const matchingCourse =
      courses.find((c) => c.majorId === activeTimetable.majorId)?.id ??
      courses[0]?.id ??
      '';

    placementForm.reset({
      courseId: matchingCourse,
      lecturerId: defaultLecId,
      roomId: defaultRoom,
      classIds: batchClasses[0] ? [batchClasses[0].id] : [],
      day: initialDay,
      timeSlotId: initialSlotId,
      isLocked: false,
    });
    setPlacementDialogOpen(true);
  };

  const openEditPlacement = (placementId: string) => {
    const found = placements.find((p) => p.id === placementId);
    if (!found) return;
    setEditingPlacement(found);
    placementForm.reset({
      courseId: found.courseId,
      lecturerId: found.lecturerId,
      roomId: found.roomId,
      classIds: found.classIds,
      day: found.day,
      timeSlotId: found.timeSlotId,
      isLocked: found.isLocked,
    });
    setPlacementDialogOpen(true);
  };

  const handleSavePlacement = placementForm.handleSubmit((values) => {
    if (!activeTimetable) return;
    const slotPool = visibleTimeSlots.length > 0 ? visibleTimeSlots : timeSlots;
    const preferredCount = getLecturerPreferredCount(
      values.lecturerId,
      activeTimetable.campusId,
      slotPool,
      availability
    );
    const lecName =
      lecturers.find((l) => l.id === values.lecturerId)?.fullName ?? 'Lecturer';

    if (preferredCount === 0) {
      placementForm.setError('lecturerId', {
        type: 'manual',
        message: `${lecName} has not selected Preferred times. Cannot assign class.`,
      });
      return;
    }

    const chosenStatus = getLecturerAvailabilityStatus(
      values.lecturerId,
      activeTimetable.campusId,
      values.day,
      values.timeSlotId,
      availability
    );
    if (chosenStatus !== 'PREFERRED') {
      placementForm.setError('timeSlotId', {
        type: 'manual',
        message: `Select one of ${lecName}'s Preferred day and time slots.`,
      });
      return;
    }

    if (editingPlacement) {
      setPlacements((prev) =>
        prev.map((p) =>
          p.id === editingPlacement.id
            ? {
                ...p,
                courseId: values.courseId,
                lecturerId: values.lecturerId,
                roomId: values.roomId,
                classIds: values.classIds,
                day: values.day,
                timeSlotId: values.timeSlotId,
                isLocked: values.isLocked,
                isCombined: values.classIds.length > 1,
              }
            : p
        )
      );
      setFeedbackBanner('Class slot updated.');
    } else {
      const newPlacement: TimetablePlacement = {
        id: `plc-${Date.now()}`,
        timetableId: activeTimetable.id,
        sessionId: 'manual',
        courseId: values.courseId,
        lecturerId: values.lecturerId,
        roomId: values.roomId,
        classIds: values.classIds,
        day: values.day,
        timeSlotId: values.timeSlotId,
        isLocked: values.isLocked,
        isCombined: values.classIds.length > 1,
      };
      setPlacements((prev) => [...prev, newPlacement]);
      const crs = courses.find((c) => c.id === values.courseId);
      setFeedbackBanner(`Added ${crs?.code ?? 'class'} on ${values.day}.`);
    }
    setPlacementDialogOpen(false);
  });

  const handleDeletePlacement = () => {
    if (!editingPlacement) return;
    setPlacements((prev) => prev.filter((p) => p.id !== editingPlacement.id));
    setPlacementDialogOpen(false);
    setFeedbackBanner('Class slot removed from schedule.');
  };

  const handleDrop = (
    placementId: string,
    day: DayOfWeek,
    timeSlotId: string
  ) => {
    if (!canEdit || !activeTimetable) return;
    const slotPool = visibleTimeSlots.length > 0 ? visibleTimeSlots : timeSlots;

    if (placementId.startsWith('session:')) {
      const sessId = placementId.replace('session:', '');
      const sess = sessions.find((s) => s.id === sessId);
      if (!sess) return;
      const lec = lecturers.find((l) => l.id === sess.lecturerId);
      const preferredCount = getLecturerPreferredCount(
        sess.lecturerId,
        activeTimetable.campusId,
        slotPool,
        availability
      );
      if (preferredCount === 0) {
        setFeedbackBanner(
          `Cannot assign ${lec?.fullName ?? 'lecturer'}: no Preferred time slots selected.`
        );
        return;
      }
      if (
        getLecturerAvailabilityStatus(
          sess.lecturerId,
          activeTimetable.campusId,
          day,
          timeSlotId,
          availability
        ) !== 'PREFERRED'
      ) {
        setFeedbackBanner(
          `Cannot place on ${day}: only ${lec?.fullName ?? 'lecturer'}'s Preferred time slots are allowed.`
        );
        return;
      }

      const concurrent = placements.filter(
        (p) => p.day === day && p.timeSlotId === timeSlotId
      );
      const crs = courses.find((c) => c.id === sess.courseId);
      const suitableRooms = campusRooms.filter(
        (r) => !crs || r.roomType === crs.requiredRoomType
      );
      const roomCandidates = suitableRooms.length > 0 ? suitableRooms : campusRooms;
      const prefRoom = roomCandidates.find(
        (r) =>
          r.id === sess.preferredRoomId &&
          !concurrent.some((p) => p.roomId === r.id)
      );
      const openRoom = roomCandidates.find(
        (r) => !concurrent.some((p) => p.roomId === r.id)
      );
      const fallbackRoom =
        prefRoom?.id ??
        openRoom?.id ??
        sess.preferredRoomId ??
        campusRooms[0]?.id ??
        rooms[0]?.id ??
        '';
      const newPlacement: TimetablePlacement = {
        id: `plc-${Date.now()}`,
        timetableId: activeTimetable.id,
        sessionId: sess.id,
        courseId: sess.courseId,
        lecturerId: sess.lecturerId,
        roomId: fallbackRoom,
        classIds: sess.classIds,
        day,
        timeSlotId,
        isLocked: false,
        isCombined: sess.isCombined,
      };
      setPlacements((prev) => [...prev, newPlacement]);
      setFeedbackBanner(`Placed ${crs?.code ?? 'session'} on ${day}.`);
      return;
    }

    const target = placements.find((p) => p.id === placementId);
    if (!target) return;
    if (target.isLocked) {
      setFeedbackBanner('This card is locked. Click the lock icon to unlock before moving.');
      return;
    }
    const lec = lecturers.find((l) => l.id === target.lecturerId);
    const preferredCount = getLecturerPreferredCount(
      target.lecturerId,
      activeTimetable.campusId,
      slotPool,
      availability
    );
    if (preferredCount === 0) {
      setFeedbackBanner(
        `Cannot move: ${lec?.fullName ?? 'lecturer'} has not selected any Preferred time slots.`
      );
      return;
    }
    if (
      getLecturerAvailabilityStatus(
        target.lecturerId,
        activeTimetable.campusId,
        day,
        timeSlotId,
        availability
      ) !== 'PREFERRED'
    ) {
      setFeedbackBanner(
        `Cannot move to ${day}: only ${lec?.fullName ?? 'lecturer'}'s Preferred time slots are allowed.`
      );
      return;
    }

    const moved = movePlacement(placementId, day, timeSlotId);
    if (moved) {
      const crs = courses.find((c) => c.id === target.courseId);
      const slot = timeSlots.find((s) => s.id === timeSlotId);
      setFeedbackBanner(`Moved ${crs?.code ?? 'class'} to ${day} (${slot?.label ?? ''}).`);
    }
  };

  const handleQuickPlaceSession = (sessionId: string) => {
    if (!activeTimetable) return;
    const sess = sessions.find((s) => s.id === sessionId);
    if (!sess) return;
    const slotPool = visibleTimeSlots.length > 0 ? visibleTimeSlots : timeSlots;
    const lec = lecturers.find((l) => l.id === sess.lecturerId);
    if (
      getLecturerPreferredCount(
        sess.lecturerId,
        sess.campusId,
        slotPool,
        availability
      ) === 0
    ) {
      setFeedbackBanner(
        `Cannot assign ${lec?.fullName ?? 'lecturer'}: lecturer has not selected any Preferred times for this shift.`
      );
      return;
    }

    const match = findBestPlacementForSession(
      sess,
      activeTimetable,
      placements,
      schedulingCtx,
      {
        enforceRoomType: true,
        enforceAvailability: true,
        prioritizePreferred: true,
        idSuffix: `${Date.now()}`,
      }
    );

    if (!match) {
      setFeedbackBanner(
        'No conflict-free Preferred slot available matching lecturer preferences and room type.'
      );
      return;
    }

    setPlacements((prev) => [...prev, match.placement]);
    const crs = courses.find((c) => c.id === sess.courseId);
    const slot = timeSlots.find((s) => s.id === match.placement.timeSlotId);
    const room = rooms.find((r) => r.id === match.placement.roomId);
    setFeedbackBanner(
      `Placed ${crs?.code ?? 'session'} on ${match.placement.day} (${slot?.label ?? ''}) in ${room?.code ?? ''}.`
    );
  };

  const handleAutoFillSchedule = () => {
    if (!activeTimetable) return;
    let working = [...placements];
    let placedCount = 0;
    let skippedNoPreferred = 0;

    for (const sess of relevantSessions) {
      const existingCount = working.filter((p) => p.sessionId === sess.id).length;
      const needed = Math.max(0, sess.meetingsPerWeek - existingCount);
      if (needed === 0) continue;

      const slotPool = visibleTimeSlots.length > 0 ? visibleTimeSlots : timeSlots;
      if (
        getLecturerPreferredCount(
          sess.lecturerId,
          sess.campusId,
          slotPool,
          availability
        ) === 0
      ) {
        skippedNoPreferred += 1;
        continue;
      }

      for (let k = 0; k < needed; k++) {
        const match = findBestPlacementForSession(
          sess,
          activeTimetable,
          working,
          schedulingCtx,
          {
            enforceRoomType: true,
            enforceAvailability: true,
            prioritizePreferred: true,
            idSuffix: `${Date.now()}-${placedCount}-${k}`,
          }
        );
        if (match) {
          working = [...working, match.placement];
          placedCount += 1;
        }
      }
    }

    if (placedCount === 0) {
      setFeedbackBanner(
        skippedNoPreferred > 0
          ? `No slots added — ${skippedNoPreferred} session(s) skipped because the lecturer has not selected Preferred times.`
          : 'All configured sessions for this shift are already scheduled, or no open Preferred slots remain.'
      );
      return;
    }

    setPlacements(working);
    setFeedbackBanner(
      skippedNoPreferred > 0
        ? `Auto-filled ${placedCount} Preferred class slot(s). Skipped ${skippedNoPreferred} session(s) with no Preferred times set.`
        : `Auto-filled ${placedCount} class slot(s) into Lecturer Preferred times.`
    );
  };

  const handleToggleLockAll = () => {
    if (!activeTimetable || scopedPlacements.length === 0) return;
    const allLocked = scopedPlacements.every((p) => p.isLocked);
    const nextLocked = !allLocked;
    setPlacements((prev) =>
      prev.map((p) =>
        p.timetableId === activeTimetable.id ? { ...p, isLocked: nextLocked } : p
      )
    );
    setFeedbackBanner(
      nextLocked
        ? 'All class cards in this timetable are now locked.'
        : 'All class cards unlocked for moving.'
    );
  };

  const handleCreateTimetable = ttForm.handleSubmit((values) => {
    const batch = batches.find((b) => b.id === values.batchId);
    const major = majors.find((m) => m.id === batch?.majorId);
    const sem = semesters.find((s) => s.id === values.semesterId);
    const newTt: Timetable = {
      id: `tt-${Date.now()}`,
      code: values.code.toUpperCase(),
      title: values.title,
      facultyId: major?.facultyId ?? faculties[0]?.id ?? '',
      majorId: batch?.majorId ?? majors[0]?.id ?? '',
      campusId: batch?.campusId ?? campuses[0]?.id ?? '',
      shiftId: values.shiftId,
      batchId: values.batchId,
      yearLevel: 1,
      semesterId: values.semesterId,
      academicYearId: sem?.academicYearId ?? batch?.academicYearId ?? 'ay-2026-2027',
      status: 'DRAFT',
      conflictCount: 0,
      placementsCount: 0,
      updatedAt: new Date().toISOString(),
    };
    setTimetables((prev) => [newTt, ...prev]);
    setSelectedTimetableId(newTt.id);
    setCreateTtOpen(false);
    setFeedbackBanner(`Created timetable ${newTt.code}. Click any cell to add classes.`);
  });

  const handleConfirmDeleteTimetable = () => {
    if (!activeTimetable) return;
    const deletedCode = activeTimetable.code;
    const deletedId = activeTimetable.id;
    const nextTt = filteredTimetables.find((t) => t.id !== deletedId);
    deleteTimetable(deletedId);
    setSelectedTimetableId(nextTt?.id ?? '');
    setFeedbackBanner(`Deleted timetable ${deletedCode}.`);
  };

  const editingDiags = editingPlacement
    ? diagnosticsByPlacement.get(editingPlacement.id) ?? []
    : [];
  const allLocked =
    scopedPlacements.length > 0 && scopedPlacements.every((p) => p.isLocked);

  return (
    <div className="space-y-5">
      <PageHeader
        title={isLecturer ? 'My Weekly Timetable' : 'Timetable Management'}
        description={
          isLecturer
            ? 'Inspect your assigned weekly teaching sessions across Western University campuses.'
            : 'Click any empty cell to add a class, drag cards to move them, or auto-fill from lecturer preferred hours.'
        }
        actions={
          canEdit && activeTab === 'schedule' ? (
            <div className="flex flex-wrap items-center gap-2">
              {relevantSessions.length > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleAutoFillSchedule}
                  className="h-9 bg-white whitespace-nowrap shrink-0"
                >
                  <Sparkles className="h-4 w-4 text-[#2E3192]" />
                  <span>Auto-Fill Schedule</span>
                </Button>
              )}
              <Button
                type="button"
                disabled={!activeTimetable}
                onClick={() => openAddPlacement()}
                className="h-9 bg-[#2E3192] text-white hover:bg-[#2E3192]/90 whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4" />
                <span>Add Class Slot</span>
              </Button>
            </div>
          ) : undefined
        }
      />

      {/* Clean Mode Tabs (Super Admin & Dean) */}
      {canEdit && (
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-3">
          <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setActiveTab('schedule')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                activeTab === 'schedule'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Weekly Schedule
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('combined')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                activeTab === 'combined'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Combined Classes
            </button>
          </div>
          <p className="hidden sm:block text-xs text-slate-500">
            {activeTab === 'schedule'
              ? 'All manual edits, drag-and-drop moves, and auto-fill work on the active timetable below.'
              : 'Combine 2 or more class sections to share one lecture and room.'}
          </p>
        </div>
      )}

      {activeTab === 'combined' && canEdit ? (
        <CombinedClassesPage
          embedded
          onOpenInSchedule={() => setActiveTab('schedule')}
        />
      ) : (
        <div className="space-y-4">
          {/* Streamlined Schedule Control Bar */}
          <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-3">
            <div className="flex flex-col gap-2.5 xl:flex-row xl:items-center xl:justify-between">
              {/* Left: Active Timetable Selector, Status, New & Delete */}
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                {!isLecturer && (
                  <>
                    {filteredTimetables.length > 0 ? (
                      <Select
                        value={activeTimetable?.id ?? ''}
                        onValueChange={(v) => {
                          if (v !== null) {
                            setSelectedTimetableId(v);
                            setFeedbackBanner(null);
                          }
                        }}
                      >
                        <SelectTrigger className="h-9 w-full sm:w-[290px] lg:w-[320px] bg-slate-50 overflow-hidden">
                          <SelectValue className="block min-w-0 flex-1 truncate text-left">
                            {activeTimetable
                              ? `${activeTimetable.code} · ${activeTimetable.title}`
                              : 'Select timetable'}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent className="w-auto min-w-[320px] max-w-[460px]">
                          {filteredTimetables.map((t) => (
                            <SelectItem key={t.id} value={t.id}>
                              {t.code} · {t.title}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <span className="text-xs text-slate-500 px-1">
                        No timetables match filters
                      </span>
                    )}
                    {activeTimetable && <StatusBadge status={activeTimetable.status} />}
                  </>
                )}

                {canEdit && (
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      title="Create New Timetable"
                      onClick={() => {
                        ttForm.reset({
                          code: `TT-2627-${Date.now().toString().slice(-3)}`,
                          title: '',
                          batchId: batches[0]?.id ?? '',
                          shiftId: shifts[0]?.id ?? '',
                          semesterId: currentSemesterId || semesters[0]?.id || '',
                        });
                        setCreateTtOpen(true);
                      }}
                      className="h-9 px-3 bg-white whitespace-nowrap"
                    >
                      <CalendarPlus className="h-3.5 w-3.5 text-[#2E3192]" />
                      <span>New</span>
                    </Button>

                    {activeTimetable && (
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        title="Delete selected timetable"
                        aria-label="Delete selected timetable"
                        onClick={() => setDeleteTtConfirmOpen(true)}
                        className="h-9 w-9 bg-white text-slate-500 hover:bg-red-50 hover:text-red-600 hover:border-red-200 shrink-0"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                )}
              </div>

              {/* Right: Summary & Workspace Tools */}
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 tabular-nums shrink-0">
                <div className="flex items-center gap-2 pr-1 whitespace-nowrap">
                  <span>
                    <strong className="text-slate-900">{scopedPlacements.length}</strong>{' '}
                    slots
                  </span>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  {flatConflicts.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => setShowSessionsDrawer(true)}
                      className="inline-flex items-center gap-1 font-semibold text-red-600 hover:underline"
                    >
                      <AlertTriangle className="h-3.5 w-3.5" />
                      {flatConflicts.length} conflict{flatConflicts.length > 1 ? 's' : ''}
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      No conflicts
                    </span>
                  )}
                </div>

                <Button
                  type="button"
                  variant={showFilters || activeFiltersCount > 0 ? 'secondary' : 'outline'}
                  size="sm"
                  onClick={() => setShowFilters((p) => !p)}
                  className="h-9 px-3 whitespace-nowrap"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span>
                    Filters{activeFiltersCount > 0 ? ` (${activeFiltersCount})` : ''}
                  </span>
                </Button>

                {canEdit && (
                  <>
                    <Button
                      type="button"
                      variant={showSessionsDrawer ? 'secondary' : 'outline'}
                      size="sm"
                      onClick={() => setShowSessionsDrawer((p) => !p)}
                      className="h-9 px-3 text-xs whitespace-nowrap"
                    >
                      <ListChecks className="h-3.5 w-3.5" />
                      <span>
                        Sessions
                        {unplacedSessionsCount > 0 ? ` (${unplacedSessionsCount})` : ''}
                      </span>
                    </Button>

                    {scopedPlacements.length > 0 && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleToggleLockAll}
                        className="h-9 px-3 text-xs whitespace-nowrap"
                      >
                        {allLocked ? (
                          <>
                            <Unlock className="h-3.5 w-3.5" />
                            <span>Unlock All</span>
                          </>
                        ) : (
                          <>
                            <Lock className="h-3.5 w-3.5" />
                            <span>Lock All</span>
                          </>
                        )}
                      </Button>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Optional Filter Row (hidden by default for simplicity) */}
            {showFilters && (
              <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                <FilterDropdown
                  placeholder="All Campuses"
                  value={campusFilter}
                  onValueChange={setCampusFilter}
                  options={[
                    { value: 'ALL', label: 'All Campuses' },
                    ...campuses.map((c) => ({ value: c.id, label: c.code })),
                  ]}
                />
                <FilterDropdown
                  placeholder="All Faculties"
                  value={facultyFilter}
                  onValueChange={setFacultyFilter}
                  options={[
                    { value: 'ALL', label: 'All Faculties' },
                    ...faculties.map((f) => ({ value: f.id, label: f.code })),
                  ]}
                />
                <FilterDropdown
                  placeholder="All Majors"
                  value={majorFilter}
                  onValueChange={setMajorFilter}
                  options={[
                    { value: 'ALL', label: 'All Majors' },
                    ...majors.map((m) => ({ value: m.id, label: m.code })),
                  ]}
                />
                <FilterDropdown
                  placeholder="All Batches"
                  value={batchFilter}
                  onValueChange={setBatchFilter}
                  options={[
                    { value: 'ALL', label: 'All Batches' },
                    ...batches.map((b) => ({
                      value: b.id,
                      label: `Batch ${b.batchNumber}`,
                    })),
                  ]}
                />
                <FilterDropdown
                  placeholder="All Semesters"
                  value={semesterFilter}
                  onValueChange={setSemesterFilter}
                  options={[
                    { value: 'ALL', label: 'All Semesters' },
                    ...semesters.map((s) => ({ value: s.id, label: s.code })),
                  ]}
                />
                {activeFiltersCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setCampusFilter('ALL');
                      setFacultyFilter(
                        currentUser.role === 'DEAN' && currentUser.facultyId
                          ? currentUser.facultyId
                          : 'ALL'
                      );
                      setMajorFilter('ALL');
                      setBatchFilter('ALL');
                      setSemesterFilter(currentSemesterId || 'ALL');
                    }}
                    className="text-xs font-medium text-[#2E3192] hover:underline px-2"
                  >
                    Reset
                  </button>
                )}
              </div>
            )}
          </div>

          {feedbackBanner && (
            <div className="flex items-center justify-between rounded-lg border border-[#8FD3EA] bg-[#8FD3EA]/15 px-4 py-2.5 text-xs font-medium text-slate-800">
              <span>{feedbackBanner}</span>
              <button
                type="button"
                onClick={() => setFeedbackBanner(null)}
                className="text-slate-500 hover:text-slate-900"
              >
                Dismiss
              </button>
            </div>
          )}

          {flatConflicts.length > 0 && !showSessionsDrawer && (
            <ConflictAlert
              severity="ERROR"
              title={`${flatConflicts.length} schedule issue${
                flatConflicts.length > 1 ? 's' : ''
              } detected`}
              description="Cards highlighted in red indicate lecturer overlaps, room mismatches, or unavailable lecturer times. Click any highlighted card to fix."
            />
          )}

          {/* Main Grid + Optional Collapsible Side Panel */}
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            {showSessionsDrawer && canEdit && (
              <aside className="xl:col-span-3 space-y-4">
                <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                  <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
                    <div>
                      <h2 className="text-sm font-semibold text-slate-900">
                        Class Sessions
                      </h2>
                      <p className="text-[11px] text-slate-500">
                        Drag onto grid or click Place
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowSessionsDrawer(false)}
                      aria-label="Close sessions panel"
                      className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="divide-y divide-slate-100 max-h-[380px] overflow-y-auto">
                    {relevantSessions.length === 0 ? (
                      <div className="p-4 text-xs text-slate-500">
                        No sessions configured for this campus and shift yet. You can still click any cell on the grid to add classes directly.
                      </div>
                    ) : (
                      relevantSessions.map((sess) => {
                        const crs = courses.find((c) => c.id === sess.courseId);
                        const lec = lecturers.find((l) => l.id === sess.lecturerId);
                        const placedCount = placements.filter(
                          (p) => p.sessionId === sess.id
                        ).length;
                        const preferredSlotsCount = availability.filter(
                          (a) =>
                            a.lecturerId === sess.lecturerId &&
                            a.campusId === sess.campusId &&
                            a.status === 'PREFERRED' &&
                            visibleTimeSlots.some((vs) => vs.id === a.timeSlotId)
                        ).length;

                        return (
                          <div
                            key={sess.id}
                            draggable
                            onDragStart={(e) => {
                              e.dataTransfer.setData('text/plain', `session:${sess.id}`);
                              e.dataTransfer.effectAllowed = 'move';
                              setDraggingSource({ type: 'session', id: sess.id });
                            }}
                            onDragEnd={() => setDraggingSource(null)}
                            className="p-3 space-y-1.5 hover:bg-slate-50 cursor-grab active:cursor-grabbing"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-xs font-semibold text-[#2E3192]">
                                {crs?.code ?? sess.courseId}
                              </span>
                              <span className="text-[11px] font-medium text-slate-500 tabular-nums">
                                {placedCount}/{sess.meetingsPerWeek} placed
                              </span>
                            </div>
                            <p className="text-xs font-medium text-slate-900 line-clamp-1">
                              {crs?.title}
                            </p>
                            <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                              <span className="truncate">{lec?.fullName}</span>
                              {preferredSlotsCount > 0 && (
                                <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-[#2E3192] shrink-0">
                                  <Star className="h-2.5 w-2.5" />
                                  {preferredSlotsCount} pref
                                </span>
                              )}
                            </div>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => handleQuickPlaceSession(sess.id)}
                              className="mt-1 h-7 w-full text-[11px]"
                            >
                              <Plus className="h-3 w-3" />
                              <span>Place Best Slot</span>
                            </Button>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {flatConflicts.length > 0 && (
                  <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                    <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2.5">
                      <h2 className="text-xs font-semibold text-slate-900">
                        Conflicts ({flatConflicts.length})
                      </h2>
                    </div>
                    <div className="p-3 space-y-2 max-h-[280px] overflow-y-auto">
                      {flatConflicts.map((c) => (
                        <div
                          key={c.id}
                          onClick={() => openEditPlacement(c.placementId)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              openEditPlacement(c.placementId);
                            }
                          }}
                          className="cursor-pointer transition-opacity hover:opacity-90"
                        >
                          <ConflictAlert
                            severity={c.severity}
                            title={c.title}
                            description={c.description}
                            suggestedFix={c.suggestedFix}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </aside>
            )}

            <div className={showSessionsDrawer && canEdit ? 'xl:col-span-9' : 'xl:col-span-12'}>
              {!isLecturer && !activeTimetable ? (
                <EmptyState
                  icon={CalendarPlus}
                  title="No timetable selected"
                  description={
                    timetables.length === 0
                      ? 'Create a new weekly timetable for a batch and shift to start scheduling classes.'
                      : 'No timetables match the active filters. Reset filters or create a new timetable.'
                  }
                  action={
                    canEdit ? (
                      <Button
                        type="button"
                        onClick={() => {
                          ttForm.reset({
                            code: `TT-2627-${Date.now().toString().slice(-3)}`,
                            title: '',
                            batchId: batches[0]?.id ?? '',
                            shiftId: shifts[0]?.id ?? '',
                            semesterId: currentSemesterId || semesters[0]?.id || '',
                          });
                          setCreateTtOpen(true);
                        }}
                        className="h-9 bg-[#2E3192] text-white hover:bg-[#2E3192]/90"
                      >
                        <CalendarPlus className="h-4 w-4" />
                        <span>Create New Timetable</span>
                      </Button>
                    ) : undefined
                  }
                />
              ) : (
                <TimetableGrid
                  timeSlots={visibleTimeSlots}
                  items={gridItems}
                  includeSunday={includeSunday}
                  draggable={canEdit}
                  getCellHighlight={canEdit ? getCellHighlight : undefined}
                  onCardDragStart={(id) =>
                    setDraggingSource({ type: 'placement', id })
                  }
                  onCardDragEnd={() => setDraggingSource(null)}
                  onCellClick={canEdit && activeTimetable ? openAddPlacement : undefined}
                  onCardDrop={canEdit ? handleDrop : undefined}
                  onToggleLock={canEdit ? togglePlacementLock : undefined}
                  onCardClick={(item) => openEditPlacement(item.id)}
                />
              )}
            </div>
          </div>

          {/* Simple Legend */}
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 px-1">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded border border-slate-300 bg-white" />
              Standard Class
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded border border-[#8FD3EA] bg-[#8FD3EA]/20" />
              <Users className="h-3.5 w-3.5 text-[#2E3192]" />
              Combined Class
            </span>
            {canEdit && (
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded border border-emerald-500 bg-emerald-50" />
                Suggested Slot (on drag)
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded border border-red-300 bg-red-50" />
              Conflict Warning
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5 text-slate-500" />
              Locked Card
            </span>
          </div>
        </div>
      )}

      {/* Add / Edit Class Slot Dialog */}
      <Dialog open={placementDialogOpen} onOpenChange={setPlacementDialogOpen}>
        <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingPlacement
                ? canEdit
                  ? 'Edit Class Slot'
                  : 'Class Slot Details'
                : 'Add Class Slot'}
            </DialogTitle>
            <DialogDescription>
              {activeTimetable
                ? `${activeTimetable.code} · ${activeTimetable.title}`
                : 'Choose course, lecturer, room, and available time.'}
            </DialogDescription>
          </DialogHeader>

          {editingDiags.length > 0 && (
            <div className="space-y-2">
              {editingDiags.map((d) => (
                <ConflictAlert
                  key={d.id}
                  severity={d.severity}
                  title={d.title}
                  description={d.description}
                  suggestedFix={d.suggestedFix}
                />
              ))}
            </div>
          )}

          <form onSubmit={handleSavePlacement} className="space-y-4">
            {(() => {
              const watchedDay = placementForm.watch('day');
              const watchedSlotId = placementForm.watch('timeSlotId');
              const watchedLecId = placementForm.watch('lecturerId');
              const campusId = activeTimetable?.campusId ?? campuses[0]?.id ?? '';
              const slotPoolForSelect =
                visibleTimeSlots.length > 0 ? visibleTimeSlots : timeSlots;
              const lecturerSlotOpts = getLecturerSlotOptions(
                watchedLecId,
                campusId,
                watchedDay,
                slotPoolForSelect,
                availability,
                includeSunday
              );
              const availStatus = watchedLecId
                ? getLecturerAvailabilityStatus(
                    watchedLecId,
                    campusId,
                    watchedDay,
                    watchedSlotId,
                    availability
                  )
                : 'AVAILABLE';
              const lecName =
                lecturers.find((l) => l.id === watchedLecId)?.fullName ?? 'Lecturer';
              const dayChoices = DAYS.filter((d) =>
                lecturerSlotOpts.allowedDays.includes(d.value)
              );

              return (
                <>
                  {/* Step 1: Course, Lecturer, Room */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <FormField
                      label="Course"
                      required
                      error={placementForm.formState.errors.courseId?.message}
                    >
                      <Controller
                        control={placementForm.control}
                        name="courseId"
                        render={({ field }) => {
                          const crs = courses.find((c) => c.id === field.value);
                          return (
                            <Select
                              disabled={!canEdit}
                              value={field.value}
                              onValueChange={(v) => v !== null && field.onChange(v)}
                            >
                              <SelectTrigger className="w-full h-9">
                                <SelectValue>
                                  {crs ? `${crs.code} · ${crs.title}` : 'Select course'}
                                </SelectValue>
                              </SelectTrigger>
                              <SelectContent>
                                {courses.map((c) => (
                                  <SelectItem key={c.id} value={c.id}>
                                    {c.code} · {c.title}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          );
                        }}
                      />
                    </FormField>

                    <FormField
                      label="Lecturer"
                      required
                      error={placementForm.formState.errors.lecturerId?.message}
                    >
                      <Controller
                        control={placementForm.control}
                        name="lecturerId"
                        render={({ field }) => {
                          const lec = lecturers.find((l) => l.id === field.value);
                          return (
                            <Select
                              disabled={!canEdit}
                              value={field.value}
                              onValueChange={(v) => {
                                if (v === null) return;
                                field.onChange(v);
                                const nextOpts = getLecturerSlotOptions(
                                  v,
                                  campusId,
                                  watchedDay,
                                  slotPoolForSelect,
                                  availability,
                                  includeSunday
                                );
                                if (
                                  nextOpts.hasPreferred &&
                                  nextOpts.firstPreferredSlot
                                ) {
                                  const currentIsPreferred =
                                    nextOpts.allowedDays.includes(watchedDay) &&
                                    nextOpts.allowedSlotsForDay.some(
                                      (s) => s.id === watchedSlotId
                                    );
                                  if (!currentIsPreferred) {
                                    placementForm.setValue(
                                      'day',
                                      nextOpts.firstPreferredSlot.day
                                    );
                                    placementForm.setValue(
                                      'timeSlotId',
                                      nextOpts.firstPreferredSlot.timeSlotId
                                    );
                                  }
                                } else if (
                                  nextOpts.allowedDays.length > 0 &&
                                  !nextOpts.allowedDays.includes(watchedDay)
                                ) {
                                  const fallbackDay = nextOpts.allowedDays[0];
                                  const dayOpts = getLecturerSlotOptions(
                                    v,
                                    campusId,
                                    fallbackDay,
                                    slotPoolForSelect,
                                    availability,
                                    includeSunday
                                  );
                                  placementForm.setValue('day', fallbackDay);
                                  if (dayOpts.allowedSlotsForDay[0]) {
                                    placementForm.setValue(
                                      'timeSlotId',
                                      dayOpts.allowedSlotsForDay[0].id
                                    );
                                  }
                                } else if (
                                  nextOpts.allowedSlotsForDay.length > 0 &&
                                  !nextOpts.allowedSlotsForDay.some(
                                    (s) => s.id === watchedSlotId
                                  )
                                ) {
                                  placementForm.setValue(
                                    'timeSlotId',
                                    nextOpts.allowedSlotsForDay[0].id
                                  );
                                }
                              }}
                            >
                              <SelectTrigger className="w-full h-9">
                                <SelectValue>
                                  {lec?.fullName ?? 'Select lecturer'}
                                </SelectValue>
                              </SelectTrigger>
                              <SelectContent>
                                {lecturers.map((l) => {
                                  const prefCount = getLecturerPreferredCount(
                                    l.id,
                                    campusId,
                                    slotPoolForSelect,
                                    availability
                                  );
                                  return (
                                    <SelectItem key={l.id} value={l.id}>
                                      {l.fullName}{' '}
                                      {prefCount > 0
                                        ? `(${prefCount} preferred)`
                                        : '(No preferred)'}
                                    </SelectItem>
                                  );
                                })}
                              </SelectContent>
                            </Select>
                          );
                        }}
                      />
                    </FormField>

                    <FormField
                      label="Day"
                      required
                      error={placementForm.formState.errors.day?.message}
                    >
                      <Controller
                        control={placementForm.control}
                        name="day"
                        render={({ field }) => {
                          const label = lecturerSlotOpts.hasPreferred
                            ? DAYS.find((d) => d.value === field.value)?.label ??
                              field.value
                            : 'No preferred days';
                          return (
                            <Select
                              disabled={!canEdit || !lecturerSlotOpts.hasPreferred}
                              value={lecturerSlotOpts.hasPreferred ? field.value : ''}
                              onValueChange={(v) => {
                                if (v === null) return;
                                const nextDay = v as DayOfWeek;
                                field.onChange(nextDay);
                                const nextOpts = getLecturerSlotOptions(
                                  watchedLecId,
                                  campusId,
                                  nextDay,
                                  slotPoolForSelect,
                                  availability,
                                  includeSunday
                                );
                                if (
                                  nextOpts.allowedSlotsForDay.length > 0 &&
                                  !nextOpts.allowedSlotsForDay.some(
                                    (s) => s.id === watchedSlotId
                                  )
                                ) {
                                  placementForm.setValue(
                                    'timeSlotId',
                                    nextOpts.allowedSlotsForDay[0].id
                                  );
                                }
                              }}
                            >
                              <SelectTrigger className="w-full h-9">
                                <SelectValue>{label}</SelectValue>
                              </SelectTrigger>
                              <SelectContent>
                                {dayChoices.length === 0 ? (
                                  <div className="px-2 py-1.5 text-xs text-slate-500">
                                    No Preferred days selected
                                  </div>
                                ) : (
                                  dayChoices.map((d) => (
                                    <SelectItem key={d.value} value={d.value}>
                                      {d.label} · Preferred
                                    </SelectItem>
                                  ))
                                )}
                              </SelectContent>
                            </Select>
                          );
                        }}
                      />
                    </FormField>

                    <FormField
                      label="Time Slot"
                      required
                      error={placementForm.formState.errors.timeSlotId?.message}
                    >
                      <Controller
                        control={placementForm.control}
                        name="timeSlotId"
                        render={({ field }) => {
                          const slot =
                            slotPoolForSelect.find((s) => s.id === field.value) ??
                            timeSlots.find((s) => s.id === field.value);
                          return (
                            <Select
                              disabled={!canEdit || !lecturerSlotOpts.hasPreferred}
                              value={lecturerSlotOpts.hasPreferred ? field.value : ''}
                              onValueChange={(v) => v !== null && field.onChange(v)}
                            >
                              <SelectTrigger className="w-full h-9">
                                <SelectValue>
                                  {lecturerSlotOpts.hasPreferred
                                    ? slot?.label ?? 'Select time slot'
                                    : 'No preferred slots'}
                                </SelectValue>
                              </SelectTrigger>
                              <SelectContent>
                                {lecturerSlotOpts.allowedSlotsForDay.length === 0 ? (
                                  <div className="px-2 py-1.5 text-xs text-slate-500">
                                    No Preferred slots on selected day
                                  </div>
                                ) : (
                                  lecturerSlotOpts.allowedSlotsForDay.map((s) => (
                                    <SelectItem key={s.id} value={s.id}>
                                      {s.label} · Preferred
                                    </SelectItem>
                                  ))
                                )}
                              </SelectContent>
                            </Select>
                          );
                        }}
                      />
                    </FormField>
                  </div>

                  {/* Lecturer Availability Indicator */}
                  {!lecturerSlotOpts.hasPreferred ? (
                    <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700">
                      <Ban className="h-4 w-4 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold">
                          Cannot assign class to {lecName}
                        </p>
                        <p className="text-[11px] opacity-90">
                          This lecturer has not selected any Preferred time slots for this shift. Ask them to set Preferred times in Lecturer Availability first.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div
                      className={`flex flex-col gap-0.5 rounded-lg border px-3 py-2 text-xs ${
                        availStatus === 'PREFERRED'
                          ? 'border-[#2E3192]/30 bg-[#2E3192]/5 text-[#2E3192]'
                          : 'border-amber-200 bg-amber-50 text-amber-800'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        {availStatus === 'PREFERRED' ? (
                          <Star className="h-3.5 w-3.5 shrink-0" />
                        ) : (
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                        )}
                        <span>
                          {availStatus === 'PREFERRED' ? (
                            <>
                              <strong>{lecName}</strong> marked this time as{' '}
                              <strong>Preferred</strong>.
                            </>
                          ) : (
                            <>
                              Select one of <strong>{lecName}</strong>&apos;s{' '}
                              <strong>Preferred</strong> day and time slots above.
                            </>
                          )}
                        </span>
                      </div>
                    </div>
                  )}
                </>
              );
            })()}

            <FormField
              label="Classroom"
              required
              error={placementForm.formState.errors.roomId?.message}
            >
              <Controller
                control={placementForm.control}
                name="roomId"
                render={({ field }) => {
                  const rm = rooms.find((r) => r.id === field.value);
                  const cmp = campuses.find((c) => c.id === rm?.campusId);
                  return (
                    <Select
                      disabled={!canEdit}
                      value={field.value}
                      onValueChange={(v) => v !== null && field.onChange(v)}
                    >
                      <SelectTrigger className="w-full h-9">
                        <SelectValue>
                          {rm
                            ? `${rm.code} · ${rm.name} (${cmp?.code}, ${getRoomTypeLabel(
                                rm.roomType,
                                roomTypes
                              )})`
                            : 'Select room'}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {campusRooms.map((r) => {
                          const c = campuses.find((cp) => cp.id === r.campusId);
                          return (
                            <SelectItem key={r.id} value={r.id}>
                              {r.code} · {r.name} ({c?.code}, {r.capacity} seats)
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                  );
                }}
              />
            </FormField>

            <FormField
              label="Class Section(s) (Select 2+ to combine)"
              required
              error={placementForm.formState.errors.classIds?.message}
            >
              <div className="grid grid-cols-2 gap-2 max-h-36 overflow-y-auto rounded-lg border border-slate-200 p-2.5 bg-slate-50/50">
                {targetTimetableClasses.map((cls) => {
                  const selected = placementForm.watch('classIds').includes(cls.id);
                  return (
                    <label
                      key={cls.id}
                      className={`flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-xs cursor-pointer ${
                        selected
                          ? 'border-[#2E3192] bg-[#2E3192]/5 text-slate-900'
                          : 'border-slate-200 bg-white text-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <input
                          type="checkbox"
                          disabled={!canEdit}
                          checked={selected}
                          onChange={(e) => {
                            const curr = placementForm.getValues('classIds');
                            const next = e.target.checked
                              ? [...curr, cls.id]
                              : curr.filter((id) => id !== cls.id);
                            placementForm.setValue('classIds', next, {
                              shouldValidate: true,
                            });
                          }}
                          className="h-3.5 w-3.5 accent-[#2E3192]"
                        />
                        <span className="font-mono font-semibold truncate">
                          {cls.code}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-500 shrink-0">
                        Sec {cls.section}
                      </span>
                    </label>
                  );
                })}
              </div>
            </FormField>

            {canEdit && editingPlacement && (
              <label className="flex items-center gap-2.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={placementForm.watch('isLocked')}
                  onChange={(e) => placementForm.setValue('isLocked', e.target.checked)}
                  className="h-4 w-4 accent-[#2E3192]"
                />
                <span>Lock card (prevent accidental drag moves)</span>
              </label>
            )}

            <DialogFooter className="flex items-center justify-between gap-2">
              {canEdit && editingPlacement ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleDeletePlacement}
                  className="text-red-600 border-red-200 hover:bg-red-50 mr-auto"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>Remove</span>
                </Button>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setPlacementDialogOpen(false)}
                >
                  {canEdit ? 'Cancel' : 'Close'}
                </Button>
                {canEdit && (
                  <Button
                    type="submit"
                    disabled={
                      getLecturerPreferredCount(
                        placementForm.watch('lecturerId'),
                        activeTimetable?.campusId ?? '',
                        visibleTimeSlots.length > 0 ? visibleTimeSlots : timeSlots,
                        availability
                      ) === 0
                    }
                    className="bg-[#2E3192] text-white hover:bg-[#2E3192]/90"
                  >
                    {editingPlacement ? 'Save Changes' : 'Add to Schedule'}
                  </Button>
                )}
              </div>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* New Timetable Dialog */}
      <Dialog open={createTtOpen} onOpenChange={setCreateTtOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create New Timetable</DialogTitle>
            <DialogDescription>
              Start a clean weekly schedule for a specific batch, shift, and semester.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateTimetable} className="space-y-4">
            <FormField
              label="Timetable Code"
              required
              error={ttForm.formState.errors.code?.message}
            >
              <Input
                placeholder="TT-2627-IT-Y1-M"
                className="h-9 font-mono"
                {...ttForm.register('code')}
              />
            </FormField>

            <FormField
              label="Title"
              required
              error={ttForm.formState.errors.title?.message}
            >
              <Input
                placeholder="IT Year 1 Morning (Main Campus)"
                className="h-9"
                {...ttForm.register('title')}
              />
            </FormField>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Batch" required>
                <Controller
                  control={ttForm.control}
                  name="batchId"
                  render={({ field }) => {
                    const b = batches.find((item) => item.id === field.value);
                    return (
                      <Select
                        value={field.value}
                        onValueChange={(v) => v !== null && field.onChange(v)}
                      >
                        <SelectTrigger className="w-full h-9">
                          <SelectValue>
                            {b ? `Batch ${b.batchNumber}` : 'Select batch'}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {batches.map((item) => (
                            <SelectItem key={item.id} value={item.id}>
                              Batch {item.batchNumber}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    );
                  }}
                />
              </FormField>

              <FormField label="Shift" required>
                <Controller
                  control={ttForm.control}
                  name="shiftId"
                  render={({ field }) => {
                    const sh = shifts.find((item) => item.id === field.value);
                    return (
                      <Select
                        value={field.value}
                        onValueChange={(v) => v !== null && field.onChange(v)}
                      >
                        <SelectTrigger className="w-full h-9">
                          <SelectValue>{sh?.name ?? 'Select shift'}</SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {shifts.map((item) => (
                            <SelectItem key={item.id} value={item.id}>
                              {item.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    );
                  }}
                />
              </FormField>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateTtOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-[#2E3192] text-white hover:bg-[#2E3192]/90"
              >
                Create Timetable
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteTtConfirmOpen}
        onOpenChange={setDeleteTtConfirmOpen}
        title="Delete Timetable"
        description={
          activeTimetable
            ? `Delete "${activeTimetable.code} · ${activeTimetable.title}"? This will permanently remove the timetable${
                scopedPlacements.length > 0
                  ? ` and its ${scopedPlacements.length} scheduled class slot${
                      scopedPlacements.length > 1 ? 's' : ''
                    }`
                  : ''
              }.`
            : ''
        }
        confirmLabel="Delete Timetable"
        destructive
        onConfirm={handleConfirmDeleteTimetable}
      />
    </div>
  );
}
