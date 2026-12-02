import { useNavigate } from 'react-router-dom';
import { ArrowLeft, CalendarDays, Layers } from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import { PageHeader, StatusBadge } from '@/src/components/common';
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
  BATCHES,
  CLASSES,
  LECTURERS,
  COURSES,
  CLASS_SESSIONS,
  TIMETABLES,
  CONFLICTS,
  NOTIFICATIONS,
  USER_ACCOUNTS,
} from '@/src/data';

interface ModuleWorkspacePageProps {
  title: string;
  description: string;
  phase: number;
  dataKey:
    | 'campuses'
    | 'faculties'
    | 'departments'
    | 'majors'
    | 'academicYears'
    | 'semesters'
    | 'shifts'
    | 'timeSlots'
    | 'rooms'
    | 'batches'
    | 'classes'
    | 'lecturers'
    | 'courses'
    | 'availability'
    | 'sessions'
    | 'manualTimetable'
    | 'timetableEditor'
    | 'combinedClasses'
    | 'generator'
    | 'conflicts'
    | 'deanReview'
    | 'reviewHistory'
    | 'published'
    | 'notifications'
    | 'settings';
}

export function ModuleWorkspacePage({
  title,
  description,
  phase,
  dataKey,
}: ModuleWorkspacePageProps) {
  const navigate = useNavigate();

  const summaryMap: Record<
    ModuleWorkspacePageProps['dataKey'],
    { count: number; unit: string; highlights: string[] }
  > = {
    campuses: {
      count: CAMPUSES.length,
      unit: 'Phnom Penh campuses',
      highlights: CAMPUSES.map((c) => `${c.code} · ${c.name} (${c.district})`),
    },
    faculties: {
      count: FACULTIES.length,
      unit: 'academic faculties',
      highlights: FACULTIES.map((f) => `${f.code} · ${f.name} — ${f.deanName}`),
    },
    departments: {
      count: DEPARTMENTS.length,
      unit: 'academic departments',
      highlights: DEPARTMENTS.slice(0, 5).map((d) => `${d.code} · ${d.name}`),
    },
    majors: {
      count: MAJORS.length,
      unit: 'degree majors',
      highlights: MAJORS.slice(0, 5).map((m) => `${m.code} · ${m.name} (${m.campusIds.length} campuses)`),
    },
    academicYears: {
      count: ACADEMIC_YEARS.length,
      unit: 'academic years',
      highlights: ACADEMIC_YEARS.map((y) => `${y.name} (${y.status})`),
    },
    semesters: {
      count: SEMESTERS.length,
      unit: 'configured semesters',
      highlights: SEMESTERS.map((s) => `${s.code} · ${s.name}`),
    },
    shifts: {
      count: SHIFTS.length,
      unit: 'teaching shifts',
      highlights: SHIFTS.map((s) => `${s.name} (${s.startTime}–${s.endTime})`),
    },
    timeSlots: {
      count: TIME_SLOTS.length,
      unit: 'standard time slots',
      highlights: TIME_SLOTS.map((t) => `${t.label} (${t.durationMinutes} mins)`),
    },
    rooms: {
      count: ROOMS.length,
      unit: 'classrooms & labs',
      highlights: ROOMS.slice(0, 5).map((r) => `${r.code} · ${r.name} (Cap: ${r.capacity})`),
    },
    batches: {
      count: BATCHES.length,
      unit: 'intake batches',
      highlights: BATCHES.slice(0, 5).map((b) => `${b.name} (Intake ${b.intakeYear})`),
    },
    classes: {
      count: CLASSES.length,
      unit: 'Class A / B sections',
      highlights: CLASSES.slice(0, 5).map((c) => `${c.code} · Year ${c.yearLevel}`),
    },
    lecturers: {
      count: LECTURERS.length,
      unit: 'active lecturers',
      highlights: LECTURERS.slice(0, 5).map((l) => `${l.fullName} · ${l.specialization}`),
    },
    courses: {
      count: COURSES.length,
      unit: 'catalog courses',
      highlights: COURSES.slice(0, 5).map((c) => `${c.code} · ${c.title} (${c.hoursPerWeek} hrs/wk)`),
    },
    availability: {
      count: LECTURERS.length,
      unit: 'lecturer availability grids',
      highlights: ['Monday – Saturday weekly grid', 'Available / Preferred / Unavailable states', 'Campus-specific slot preferences'],
    },
    sessions: {
      count: CLASS_SESSIONS.length,
      unit: 'configured class sessions',
      highlights: CLASS_SESSIONS.map((s) => `Session ${s.id} · ${s.meetingsPerWeek} meetings/week`),
    },
    manualTimetable: {
      count: TIMETABLES.length,
      unit: 'weekly timetables',
      highlights: TIMETABLES.slice(0, 4).map((t) => `${t.code} · ${t.title}`),
    },
    timetableEditor: {
      count: TIMETABLES.length,
      unit: 'editable timetable grids',
      highlights: ['Drag-and-drop placement cards', 'Lock & unlock placements', 'Live conflict warnings'],
    },
    combinedClasses: {
      count: CLASS_SESSIONS.filter((s) => s.isCombined).length,
      unit: 'combined class groups',
      highlights: ['CS401 · B19-CS-Y4A + B19-CS-Y4B', 'MGT101 · B22-BBA-Y1A + B22-BBA-Y1B'],
    },
    generator: {
      count: TIMETABLES.length,
      unit: 'target schedules',
      highlights: ['Generation modes: Batch, Year, Batch + Year, All', 'Keep locked placements', 'Avoid published timetable conflicts'],
    },
    conflicts: {
      count: CONFLICTS.filter((c) => !c.isResolved).length,
      unit: 'unresolved conflicts',
      highlights: CONFLICTS.slice(0, 4).map((c) => `${c.severity} · ${c.title}`),
    },
    deanReview: {
      count: TIMETABLES.filter((t) => t.status === 'SUBMITTED' || t.status === 'CHECKED').length,
      unit: 'timetables awaiting review',
      highlights: TIMETABLES.filter((t) => t.status === 'SUBMITTED' || t.status === 'CHECKED').map((t) => `${t.code} · ${t.title}`),
    },
    reviewHistory: {
      count: TIMETABLES.filter((t) => t.reviewedAt).length,
      unit: 'reviewed timetables',
      highlights: TIMETABLES.filter((t) => t.reviewedAt).map((t) => `${t.code} · Reviewed by ${t.reviewedBy}`),
    },
    published: {
      count: TIMETABLES.filter((t) => t.status === 'PUBLISHED').length,
      unit: 'published timetables',
      highlights: TIMETABLES.filter((t) => t.status === 'PUBLISHED').map((t) => `${t.code} · ${t.title}`),
    },
    notifications: {
      count: NOTIFICATIONS.length,
      unit: 'system notifications',
      highlights: NOTIFICATIONS.map((n) => `${n.category} · ${n.title}`),
    },
    settings: {
      count: USER_ACCOUNTS.length,
      unit: 'configured user roles',
      highlights: USER_ACCOUNTS.map((u) => `${u.fullName} · ${u.roleLabel}`),
    },
  };

  const summary = summaryMap[dataKey];

  return (
    <div className="space-y-6">
      <PageHeader
        title={title}
        description={description}
        actions={
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => navigate('/')}
            className="bg-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Dashboard</span>
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#2E3192]/10 text-[#2E3192]">
                <Layers className="h-4.5 w-4.5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Phase {phase} Module Ready in Architecture
                </h2>
                <p className="text-xs text-slate-500">
                  Route, role permissions, and centralized Western University dataset wired
                </p>
              </div>
            </div>
            <StatusBadge status="UPCOMING" customLabel={`Scheduled: Phase ${phase}`} />
          </div>

          <p className="text-sm text-slate-600 leading-relaxed">
            This navigation route is active in Phase 1 so all sidebar, search, and breadcrumb links
            function seamlessly. Full interactive CRUD tables, validated forms, and module-specific
            workflows for <span className="font-medium text-slate-900">{title}</span> will be
            implemented in Phase {phase}.
          </p>

          <div className="border-t border-slate-100 pt-4">
            <p className="text-xs font-semibold text-slate-700 mb-2.5">
              Loaded Mock Records ({summary.count} {summary.unit})
            </p>
            <ul className="space-y-2">
              {summary.highlights.map((item, index) => (
                <li
                  key={index}
                  className="flex items-center gap-2 text-xs text-slate-600 border-b border-slate-100 last:border-b-0 pb-2 last:pb-0"
                >
                  <CalendarDays className="h-3.5 w-3.5 shrink-0 text-[#2E3192]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 h-fit">
          <h3 className="text-sm font-semibold text-slate-900">Phase 1 Completion Scope</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Currently verifying Phase 1 foundation: Tailwind CSS, shadcn/ui, collapsible sidebar,
            role-based navigation, global search, notification dropdown, and the Academic Operations
            Dashboard.
          </p>
          <Button
            type="button"
            onClick={() => navigate('/')}
            className="w-full bg-[#2E3192] text-white hover:bg-[#2E3192]/90"
          >
            Return to Dashboard
          </Button>
        </div>
      </div>
    </div>
  );
}
