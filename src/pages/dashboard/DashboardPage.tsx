import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  GraduationCap,
  Layers,
  BookMarked,
  UserCheck,
  BookOpen,
  Users,
  DoorOpen,
  CalendarDays,
  ShieldAlert,
  AlertTriangle,
  Plus,
  Wand2,
  Clock,
  Calendar,
  ArrowUpRight,
  CalendarClock,
  FileCheck2,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { Button } from '@/src/components/ui/button';
import { PageHeader, StatCard, StatusBadge } from '@/src/components/common';
import { useAppContext } from '@/src/hooks/useAuth';
import { useAcademicStore } from '@/src/hooks/useAcademicStore';
import {
  ACADEMIC_EVENTS,
  RECENT_ACTIVITIES,
} from '@/src/data';
import { formatShortDate, ROLE_LABELS } from '@/src/utils/formatters';
import { detectAllConflicts } from '@/src/utils/scheduling';
import type { TimetableStatus } from '@/src/types';

const STATUS_CHART_COLORS: Record<TimetableStatus, string> = {
  PUBLISHED: '#2E3192',
  APPROVED: '#16A34A',
  CHECKED: '#0EA5E9',
  SUBMITTED: '#8FD3EA',
  RETURNED: '#D97706',
  DRAFT: '#94A3B8',
};

const STATUS_NAMES: Record<TimetableStatus, string> = {
  PUBLISHED: 'Published',
  APPROVED: 'Approved',
  CHECKED: 'Checked',
  SUBMITTED: 'Pending Review',
  RETURNED: 'Returned',
  DRAFT: 'Draft',
};

export function DashboardPage() {
  const navigate = useNavigate();
  const { currentUser, currentSemesterId } = useAppContext();
  const {
    campuses,
    faculties,
    departments,
    majors,
    rooms,
    roomTypes,
    semesters,
    lecturers,
    courses,
    batches,
    timetables,
    placements,
    classes,
    timeSlots,
    availability,
    resolvedConflictIds,
  } = useAcademicStore();
  const [chartDimension, setChartDimension] = useState<'faculty' | 'campus'>('faculty');

  const activeSemester = semesters.find((s) => s.id === currentSemesterId);

  const scopedTimetables = useMemo(() => {
    if (currentUser.role === 'DEAN' && currentUser.facultyId) {
      return timetables.filter((t) => t.facultyId === currentUser.facultyId);
    }
    return timetables;
  }, [currentUser, timetables]);

  const pendingReviewsCount = useMemo(
    () =>
      scopedTimetables.filter(
        (t) => t.status === 'SUBMITTED' || t.status === 'CHECKED'
      ).length,
    [scopedTimetables]
  );

  const liveUnresolvedConflicts = useMemo(() => {
    const detected = detectAllConflicts(placements, {
      courses,
      lecturers,
      rooms,
      roomTypes,
      classes,
      timetables,
      timeSlots,
      availability,
    });
    return detected.filter((c) => !resolvedConflictIds.includes(c.id));
  }, [
    placements,
    courses,
    lecturers,
    rooms,
    roomTypes,
    classes,
    timetables,
    timeSlots,
    availability,
    resolvedConflictIds,
  ]);

  const unresolvedConflictsCount = liveUnresolvedConflicts.length;

  const timetableStatsData = useMemo(() => {
    if (chartDimension === 'faculty') {
      return faculties.map((fac) => {
        const list = timetables.filter((t) => t.facultyId === fac.id);
        const totalPlacements = list.reduce((sum, t) => sum + t.placementsCount, 0);
        return {
          name: fac.code,
          fullName: fac.name,
          sessions: totalPlacements,
          timetables: list.length,
        };
      });
    }

    return campuses.map((campus) => {
      const list = timetables.filter((t) => t.campusId === campus.id);
      const totalPlacements = list.reduce((sum, t) => sum + t.placementsCount, 0);
      return {
        name: campus.code,
        fullName: campus.name,
        sessions: totalPlacements,
        timetables: list.length,
      };
    });
  }, [chartDimension, faculties, campuses, timetables]);

  const statusDistribution = useMemo(() => {
    const order: TimetableStatus[] = [
      'PUBLISHED',
      'APPROVED',
      'CHECKED',
      'SUBMITTED',
      'RETURNED',
      'DRAFT',
    ];
    return order
      .map((status) => ({
        status,
        name: STATUS_NAMES[status],
        value: scopedTimetables.filter((t) => t.status === status).length,
        color: STATUS_CHART_COLORS[status],
      }))
      .filter((d) => d.value > 0);
  }, [scopedTimetables]);

  const recentSubmissions = useMemo(
    () =>
      [...scopedTimetables]
        .filter((t) => t.submittedAt)
        .sort(
          (a, b) =>
            new Date(b.submittedAt!).getTime() - new Date(a.submittedAt!).getTime()
        )
        .slice(0, 5),
    [scopedTimetables]
  );

  const institutionalMetrics = [
    {
      label: 'Campuses',
      value: campuses.length,
      icon: Building2,
      path: '/organization/campuses',
    },
    {
      label: 'Faculties',
      value: faculties.length,
      icon: GraduationCap,
      path: '/organization/faculties',
    },
    {
      label: 'Departments',
      value: departments.length,
      icon: Layers,
      path: '/organization/departments',
    },
    {
      label: 'Majors',
      value: majors.length,
      icon: BookMarked,
      path: '/organization/majors',
    },
    {
      label: 'Lecturers',
      value: lecturers.length,
      icon: UserCheck,
      path: '/resources/lecturers',
    },
    {
      label: 'Courses',
      value: courses.length,
      icon: BookOpen,
      path: '/resources/courses',
    },
    {
      label: 'Batches',
      value: batches.length,
      icon: Users,
      path: '/classes/batches',
    },
    {
      label: 'Classrooms',
      value: rooms.length,
      icon: DoorOpen,
      path: '/infrastructure/rooms',
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Academic Operations Overview"
        description={`${activeSemester?.name ?? 'Semester 1 (2026–2027)'} · Signed in as ${currentUser.fullName} (${ROLE_LABELS[currentUser.role]})`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {currentUser.role === 'SUPER_ADMIN' && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => navigate('/conflicts')}
                  className="h-9 bg-white"
                >
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                  <span>Conflict Center</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => navigate('/timetable/manual')}
                  className="h-9 bg-white"
                >
                  <Plus className="h-4 w-4" />
                  <span>New Timetable</span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => navigate('/generator')}
                  className="h-9 bg-[#2E3192] text-white hover:bg-[#2E3192]/90"
                >
                  <Wand2 className="h-4 w-4" />
                  <span>Auto Generator</span>
                </Button>
              </>
            )}
            {currentUser.role === 'DEAN' && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => navigate('/published')}
                  className="h-9 bg-white"
                >
                  <FileCheck2 className="h-4 w-4" />
                  <span>Published Schedules</span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => navigate('/dean-review')}
                  className="h-9 bg-[#2E3192] text-white hover:bg-[#2E3192]/90"
                >
                  <ShieldAlert className="h-4 w-4" />
                  <span>Review Submissions</span>
                </Button>
              </>
            )}
            {currentUser.role === 'LECTURER' && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => navigate('/timetable/manual')}
                  className="h-9 bg-white"
                >
                  <CalendarDays className="h-4 w-4" />
                  <span>My Timetable</span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => navigate('/availability')}
                  className="h-9 bg-[#2E3192] text-white hover:bg-[#2E3192]/90"
                >
                  <CalendarClock className="h-4 w-4" />
                  <span>Submit Availability</span>
                </Button>
              </>
            )}
          </div>
        }
      />

      {/* Primary Scheduling & Review KPIs */}
      <section aria-label="Scheduling key indicators" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Timetables"
          value={scopedTimetables.length}
          subtext={`${scopedTimetables.filter((t) => t.status === 'PUBLISHED').length} published for active semester`}
          icon={CalendarDays}
          tone="primary"
          to="/published"
        />
        <StatCard
          label="Pending Dean Reviews"
          value={pendingReviewsCount}
          subtext="Submitted or checked awaiting sign-off"
          icon={ShieldAlert}
          tone="warning"
          to={currentUser.role === 'LECTURER' ? '/published' : '/dean-review'}
        />
        <StatCard
          label="Unresolved Conflicts"
          value={unresolvedConflictsCount}
          subtext={`${liveUnresolvedConflicts.filter((c) => c.severity === 'ERROR').length} critical errors · ${liveUnresolvedConflicts.filter((c) => c.severity === 'WARNING').length} warnings`}
          icon={AlertTriangle}
          tone="danger"
          to={currentUser.role === 'LECTURER' ? '/notifications' : '/conflicts'}
        />
        <StatCard
          label="Total Classrooms"
          value={rooms.length}
          subtext={`Across ${campuses.length} Phnom Penh campuses`}
          icon={DoorOpen}
          tone="success"
          to={currentUser.role === 'SUPER_ADMIN' ? '/infrastructure/rooms' : '/published'}
        />
      </section>

      {/* Institutional Academic Inventory Strip (8 Metrics) */}
      <section aria-label="University academic inventory" className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <h2 className="text-sm font-semibold text-slate-900">
            Western University Academic Inventory
          </h2>
          <span className="text-xs text-slate-500">Phnom Penh Campuses</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 divide-y sm:divide-y-0 divide-x divide-slate-100">
          {institutionalMetrics.map((metric) => {
            const Icon = metric.icon;
            const clickable = currentUser.role === 'SUPER_ADMIN';
            return (
              <button
                key={metric.label}
                type="button"
                disabled={!clickable}
                onClick={() => clickable && navigate(metric.path)}
                className={`flex flex-col items-start gap-1.5 px-4 py-3.5 text-left transition-colors ${
                  clickable
                    ? 'hover:bg-slate-50 cursor-pointer'
                    : 'cursor-default'
                }`}
              >
                <div className="flex w-full items-center justify-between text-slate-400">
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {clickable && <ArrowUpRight className="h-3 w-3 opacity-60" />}
                </div>
                <span className="text-xl font-bold tracking-tight text-slate-900 tabular-nums">
                  {metric.value}
                </span>
                <span className="text-xs font-medium text-slate-500">
                  {metric.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Charts Section: Timetable Statistics + Timetable Status */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5 flex flex-col">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between pb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Timetable Coverage Statistics
              </h2>
              <p className="text-xs text-slate-500">
                Scheduled weekly sessions compared across {chartDimension === 'faculty' ? 'academic faculties' : 'Phnom Penh campuses'}
              </p>
            </div>
            <div className="inline-flex items-center rounded-lg bg-slate-100 p-1 self-start">
              <button
                type="button"
                onClick={() => setChartDimension('faculty')}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  chartDimension === 'faculty'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                By Faculty
              </button>
              <button
                type="button"
                onClick={() => setChartDimension('campus')}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  chartDimension === 'campus'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                By Campus
              </button>
            </div>
          </div>

          <div className="h-68 w-full mt-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={timetableStatsData}
                margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 12, fill: '#64748B' }}
                  axisLine={{ stroke: '#E2E8F0' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 12, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <RechartsTooltip
                  cursor={{ fill: '#F8FAFC' }}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Bar
                  dataKey="sessions"
                  name="Scheduled Slots"
                  fill="#2E3192"
                  radius={[5, 5, 0, 0]}
                  barSize={28}
                />
                <Bar
                  dataKey="timetables"
                  name="Timetables"
                  fill="#8FD3EA"
                  radius={[5, 5, 0, 0]}
                  barSize={28}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-5 flex flex-col">
          <div className="pb-3">
            <h2 className="text-base font-semibold text-slate-900">
              Timetable Approval Status
            </h2>
            <p className="text-xs text-slate-500">
              Workflow breakdown across {scopedTimetables.length} active schedules
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 items-center gap-4 flex-1">
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusDistribution}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={78}
                    paddingAngle={2}
                  >
                    {statusDistribution.map((entry) => (
                      <Cell key={entry.status} fill={entry.color} />
                    ))}
                  </Pie>
                  <RechartsTooltip
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #E2E8F0',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-2.5">
              {statusDistribution.map((item) => (
                <div
                  key={item.status}
                  className="flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-xs"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-slate-700 truncate">{item.name}</span>
                  </div>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {item.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Operational Grid: Submissions, Activities, Upcoming Events */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Recent Timetable Submissions */}
        <div className="xl:col-span-6 rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Recent Timetable Submissions
              </h2>
              <p className="text-xs text-slate-500">
                Latest schedules routed through faculty review
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() =>
                navigate(currentUser.role === 'LECTURER' ? '/published' : '/dean-review')
              }
              className="text-xs text-[#2E3192]"
            >
              View all
            </Button>
          </div>
          <div className="divide-y divide-slate-100 flex-1">
            {recentSubmissions.map((tt) => {
              const faculty = faculties.find((f) => f.id === tt.facultyId);
              return (
                <div
                  key={tt.id}
                  className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {tt.title}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      <span className="font-mono">{tt.code}</span> · {faculty?.code} ·{' '}
                      {tt.submittedBy}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <StatusBadge status={tt.status} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recent Activities */}
        <div className="xl:col-span-3 rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col">
          <div className="border-b border-slate-200 px-4 py-3.5">
            <h2 className="text-sm font-semibold text-slate-900">Recent Activities</h2>
            <p className="text-xs text-slate-500">Operational audit stream</p>
          </div>
          <div className="divide-y divide-slate-100 flex-1">
            {RECENT_ACTIVITIES.map((act) => (
              <div key={act.id} className="px-4 py-3 space-y-1">
                <p className="text-xs text-slate-700 leading-relaxed">
                  <span className="font-semibold text-slate-900">{act.actorName}</span>{' '}
                  {act.action}{' '}
                  <span className="font-medium text-[#2E3192]">{act.target}</span>
                </p>
                <p className="flex items-center gap-1 text-[11px] text-slate-400">
                  <Clock className="h-3 w-3" />
                  <span>{act.timestamp}</span>
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Upcoming Academic Events */}
        <div className="xl:col-span-3 rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Upcoming Academic Events
              </h2>
              <p className="text-xs text-slate-500">Key scheduling dates</p>
            </div>
            <Calendar className="h-4 w-4 text-slate-400" />
          </div>
          <div className="divide-y divide-slate-100 flex-1">
            {ACADEMIC_EVENTS.map((evt) => (
              <div key={evt.id} className="px-4 py-3 space-y-1">
                <p className="text-xs font-semibold text-slate-900 leading-snug">
                  {evt.title}
                </p>
                <p className="text-[11px] text-slate-500 tabular-nums">
                  {formatShortDate(evt.date)} · {evt.timeLabel}
                </p>
                <p className="text-[11px] text-slate-400">{evt.campusName}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
