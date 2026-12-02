import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  ClipboardCheck,
  RotateCcw,
  Globe,
  AlertTriangle,
  Eye,
  Send,
  Trash2,
} from 'lucide-react';
import { Button } from '@/src/components/ui/button';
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
  SearchInput,
  FilterDropdown,
  StatusBadge,
  ConflictAlert,
  EmptyState,
  ConfirmDialog,
} from '@/src/components/common';
import { TimetableGrid, type TimetableGridItem } from '@/src/components/timetable/TimetableGrid';
import { useAcademicStore } from '@/src/hooks/useAcademicStore';
import { useAppContext } from '@/src/hooks/useAuth';
import { detectAllConflicts } from '@/src/utils/scheduling';
import { formatShortDate } from '@/src/utils/formatters';
import type { Timetable, TimetableStatus } from '@/src/types';

const WORKFLOW_STEPS: { status: TimetableStatus; label: string }[] = [
  { status: 'DRAFT', label: 'Draft' },
  { status: 'SUBMITTED', label: 'Submitted' },
  { status: 'CHECKED', label: 'Checked' },
  { status: 'APPROVED', label: 'Approved' },
  { status: 'PUBLISHED', label: 'Published' },
];

export function DeanReviewPage() {
  const navigate = useNavigate();
  const { currentUser, addNotification } = useAppContext();
  const {
    timetables,
    placements,
    faculties,
    campuses,
    shifts,
    timeSlots,
    courses,
    lecturers,
    rooms,
    roomTypes,
    classes,
    availability,
    addReviewAction,
    deleteTimetable,
  } = useAcademicStore();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('PENDING');
  const [facultyFilter, setFacultyFilter] = useState(
    currentUser.role === 'DEAN' && currentUser.facultyId ? currentUser.facultyId : 'ALL'
  );
  const [inspectingTimetable, setInspectingTimetable] = useState<Timetable | null>(null);
  const [returnTarget, setReturnTarget] = useState<Timetable | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Timetable | null>(null);
  const [returnComment, setReturnComment] = useState('');
  const [commentError, setCommentError] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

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

  const allLiveConflicts = useMemo(
    () => detectAllConflicts(placements, schedulingCtx),
    [placements, schedulingCtx]
  );

  const scopedTimetables = useMemo(() => {
    const q = search.trim().toLowerCase();
    return timetables.filter((tt) => {
      if (currentUser.role === 'DEAN' && currentUser.facultyId) {
        if (tt.facultyId !== currentUser.facultyId) return false;
      }
      if (facultyFilter !== 'ALL' && tt.facultyId !== facultyFilter) return false;
      if (
        statusFilter === 'PENDING' &&
        tt.status !== 'SUBMITTED' &&
        tt.status !== 'CHECKED'
      ) {
        return false;
      } else if (
        statusFilter !== 'ALL' &&
        statusFilter !== 'PENDING' &&
        tt.status !== statusFilter
      ) {
        return false;
      }

      if (!q) return true;
      return (
        tt.code.toLowerCase().includes(q) ||
        tt.title.toLowerCase().includes(q) ||
        (tt.submittedBy?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [timetables, currentUser, facultyFilter, statusFilter, search]);

  const handleTransition = (
    tt: Timetable,
    nextStatus: Exclude<TimetableStatus, 'DRAFT'>,
    comments?: string
  ) => {
    addReviewAction({
      timetableId: tt.id,
      nextStatus,
      actorName: currentUser.fullName,
      actorRole: currentUser.role,
      comments,
    });

    const category = nextStatus === 'PUBLISHED' ? 'PUBLICATION' : 'REVIEW';
    addNotification({
      title: `Timetable ${nextStatus.toLowerCase()}: ${tt.code}`,
      message: `${currentUser.fullName} marked "${tt.title}" as ${nextStatus}.`,
      category,
      relatedTimetableId: tt.id,
      targetRoles: ['SUPER_ADMIN', 'DEAN', 'LECTURER'],
    });

    setFeedback(`${tt.code} updated to ${nextStatus}.`);
    if (inspectingTimetable?.id === tt.id) {
      setInspectingTimetable({ ...tt, status: nextStatus, reviewComments: comments });
    }
  };

  const handleConfirmReturn = () => {
    if (!returnTarget) return;
    if (returnComment.trim().length < 8) {
      setCommentError('Please enter at least 8 characters explaining requested revisions.');
      return;
    }
    handleTransition(returnTarget, 'RETURNED', returnComment.trim());
    setReturnTarget(null);
    setReturnComment('');
    setCommentError('');
  };

  const inspectingPlacements = useMemo(() => {
    if (!inspectingTimetable) return [];
    return placements.filter((p) => p.timetableId === inspectingTimetable.id);
  }, [inspectingTimetable, placements]);

  const inspectingGridItems: TimetableGridItem[] = useMemo(() => {
    return inspectingPlacements.map((p) => {
      const crs = courses.find((c) => c.id === p.courseId);
      const lec = lecturers.find((l) => l.id === p.lecturerId);
      const room = rooms.find((r) => r.id === p.roomId);
      const clsNames = classes
        .filter((c) => p.classIds.includes(c.id))
        .map((c) => c.section)
        .join('+');
      const hasConflict = allLiveConflicts.some(
        (c) => c.placementId === p.id
      );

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
        isCombined: p.isCombined,
        hasConflict,
      };
    });
  }, [inspectingPlacements, courses, lecturers, rooms, classes, allLiveConflicts]);

  const inspectingSlots = useMemo(() => {
    if (!inspectingTimetable) return timeSlots;
    const shiftSlots = timeSlots.filter((s) => s.shiftId === inspectingTimetable.shiftId);
    const usedIds = new Set(inspectingPlacements.map((p) => p.timeSlotId));
    const extras = timeSlots.filter(
      (s) => s.shiftId !== inspectingTimetable.shiftId && usedIds.has(s.id)
    );
    return [...shiftSlots, ...extras].sort((a, b) => a.order - b.order);
  }, [inspectingTimetable, timeSlots, inspectingPlacements]);

  const inspectingConflicts = useMemo(() => {
    if (!inspectingTimetable) return [];
    return allLiveConflicts.filter((c) => c.timetableId === inspectingTimetable.id);
  }, [inspectingTimetable, allLiveConflicts]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dean Review Workflow"
        description="Verify submitted faculty timetables, return schedules requiring revisions, approve clean schedules, and publish official timetables."
        actions={
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate('/review-history')}
            className="h-9 bg-white"
          >
            <span>View Review History</span>
          </Button>
        }
      />

      {/* Workflow Stage Overview */}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {WORKFLOW_STEPS.map((step, idx) => {
            const count = timetables.filter((t) => {
              if (currentUser.role === 'DEAN' && currentUser.facultyId) {
                return t.facultyId === currentUser.facultyId && t.status === step.status;
              }
              return t.status === step.status;
            }).length;
            return (
              <div key={step.status} className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setStatusFilter(step.status)}
                  className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    statusFilter === step.status
                      ? 'border-[#2E3192] bg-[#2E3192]/10 text-[#2E3192]'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span>{step.label}</span>
                  <span className="font-mono font-bold tabular-nums">{count}</span>
                </button>
                {idx < WORKFLOW_STEPS.length - 1 && (
                  <span className="hidden sm:inline text-slate-300">→</span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {feedback && (
        <div className="flex items-center justify-between rounded-lg border border-[#8FD3EA] bg-[#8FD3EA]/15 px-4 py-2.5 text-xs font-medium text-slate-800">
          <span>{feedback}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-slate-500 hover:text-slate-900"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Search & Filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search timetable code, title, or submitter..."
          className="w-full lg:max-w-xs"
        />
        <div className="flex flex-wrap items-center gap-2.5">
          <FilterDropdown
            placeholder="Review Queue"
            value={statusFilter}
            onValueChange={setStatusFilter}
            options={[
              { value: 'PENDING', label: 'Pending Review (Submitted & Checked)' },
              { value: 'ALL', label: 'All Statuses' },
              { value: 'SUBMITTED', label: 'Submitted' },
              { value: 'CHECKED', label: 'Checked' },
              { value: 'RETURNED', label: 'Returned' },
              { value: 'APPROVED', label: 'Approved' },
              { value: 'PUBLISHED', label: 'Published' },
              { value: 'DRAFT', label: 'Draft' },
            ]}
          />
          {currentUser.role !== 'DEAN' && (
            <FilterDropdown
              placeholder="All Faculties"
              value={facultyFilter}
              onValueChange={setFacultyFilter}
              options={[
                { value: 'ALL', label: 'All Faculties' },
                ...faculties.map((f) => ({ value: f.id, label: f.code })),
              ]}
            />
          )}
        </div>
      </div>

      {/* Review Queue List */}
      {scopedTimetables.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="No timetables in this review filter"
          description="Try switching to All Statuses or another workflow stage."
        />
      ) : (
        <div className="space-y-3">
          {scopedTimetables.map((tt) => {
            const faculty = faculties.find((f) => f.id === tt.facultyId);
            const campus = campuses.find((c) => c.id === tt.campusId);
            const shift = shifts.find((s) => s.id === tt.shiftId);
            const liveConflicts = allLiveConflicts.filter(
              (c) => c.timetableId === tt.id
            );
            const placedCount = placements.filter(
              (p) => p.timetableId === tt.id
            ).length;

            return (
              <div
                key={tt.id}
                className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
              >
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[#2E3192]">
                        {tt.code}
                      </span>
                      <StatusBadge status={tt.status} />
                      <span className="text-xs text-slate-500">
                        {faculty?.code} · {campus?.code} · {shift?.name}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-slate-900">
                      {tt.title}
                    </h3>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 tabular-nums">
                      <span>{placedCount} placed slots</span>
                      {tt.submittedBy && (
                        <span>
                          Submitted by {tt.submittedBy}
                          {tt.submittedAt ? ` · ${formatShortDate(tt.submittedAt)}` : ''}
                        </span>
                      )}
                      {liveConflicts.length > 0 ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-red-600">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          {liveConflicts.length} live conflict
                          {liveConflicts.length > 1 ? 's' : ''}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          0 conflicts
                        </span>
                      )}
                    </div>

                    {tt.reviewComments && (
                      <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-amber-900">
                        <span className="font-semibold">Latest Review Note: </span>
                        {tt.reviewComments}
                      </div>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setInspectingTimetable(tt)}
                      className="h-8 text-xs"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Inspect Schedule</span>
                    </Button>

                    {(tt.status === 'DRAFT' || tt.status === 'RETURNED') && (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() =>
                          handleTransition(
                            tt,
                            'SUBMITTED',
                            'Submitted for Dean review.'
                          )
                        }
                        className="h-8 bg-[#2E3192] text-white hover:bg-[#2E3192]/90 text-xs"
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>Submit</span>
                      </Button>
                    )}

                    {tt.status === 'SUBMITTED' && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          handleTransition(
                            tt,
                            'CHECKED',
                            'Schedule structure verified by reviewer.'
                          )
                        }
                        className="h-8 text-xs border-sky-200 text-sky-700 hover:bg-sky-50"
                      >
                        <ClipboardCheck className="h-3.5 w-3.5" />
                        <span>Mark Checked</span>
                      </Button>
                    )}

                    {(tt.status === 'SUBMITTED' || tt.status === 'CHECKED') && (
                      <>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setReturnTarget(tt);
                            setReturnComment('');
                            setCommentError('');
                          }}
                          className="h-8 text-xs border-amber-200 text-amber-700 hover:bg-amber-50"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Return</span>
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          onClick={() =>
                            handleTransition(
                              tt,
                              'APPROVED',
                              'Approved by Dean for official publication.'
                            )
                          }
                          className="h-8 bg-emerald-600 text-white hover:bg-emerald-700 text-xs"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Approve</span>
                        </Button>
                      </>
                    )}

                    {tt.status === 'APPROVED' && (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() =>
                          handleTransition(
                            tt,
                            'PUBLISHED',
                            'Published officially for campus release.'
                          )
                        }
                        className="h-8 bg-[#2E3192] text-white hover:bg-[#2E3192]/90 text-xs"
                      >
                        <Globe className="h-3.5 w-3.5" />
                        <span>Publish</span>
                      </Button>
                    )}

                    {(currentUser.role === 'SUPER_ADMIN' || currentUser.role === 'DEAN') && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeleteTarget(tt)}
                        aria-label={`Delete ${tt.code}`}
                        className="h-8 w-8 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Inspect Schedule Modal */}
      <Dialog
        open={Boolean(inspectingTimetable)}
        onOpenChange={(open) => !open && setInspectingTimetable(null)}
      >
        <DialogContent className="sm:max-w-5xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <span>{inspectingTimetable?.title}</span>
              {inspectingTimetable && (
                <StatusBadge status={inspectingTimetable.status} />
              )}
            </DialogTitle>
            <DialogDescription>
              {inspectingTimetable?.code} · Inspect placed courses and conflict diagnostics before signing off.
            </DialogDescription>
          </DialogHeader>

          {inspectingConflicts.length > 0 && (
            <div className="space-y-2">
              {inspectingConflicts.map((c) => (
                <ConflictAlert
                  key={c.id}
                  severity={c.severity}
                  title={c.title}
                  description={c.description}
                  suggestedFix={c.suggestedFix}
                />
              ))}
            </div>
          )}

          <TimetableGrid
            timeSlots={inspectingSlots}
            items={inspectingGridItems}
          />

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setInspectingTimetable(null)}
            >
              Close Preview
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Return with Comments Modal */}
      <Dialog
        open={Boolean(returnTarget)}
        onOpenChange={(open) => !open && setReturnTarget(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Return Timetable with Comments</DialogTitle>
            <DialogDescription>
              Specify required room, lecturer, or slot adjustments for{' '}
              <strong>{returnTarget?.code}</strong>.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <label
              htmlFor="return-comment"
              className="text-xs font-medium text-slate-700"
            >
              Review Feedback <span className="text-red-500">*</span>
            </label>
            <textarea
              id="return-comment"
              rows={4}
              value={returnComment}
              onChange={(e) => {
                setReturnComment(e.target.value);
                setCommentError('');
              }}
              placeholder="e.g. Move IT202 to Computer Lab 202 and resolve Wednesday overlap..."
              className="w-full rounded-lg border border-slate-300 p-3 text-sm text-slate-900 focus:border-[#2E3192] focus:outline-none focus:ring-1 focus:ring-[#2E3192]"
            />
            {commentError && (
              <p className="text-xs text-red-600">{commentError}</p>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setReturnTarget(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleConfirmReturn}
              className="bg-amber-600 text-white hover:bg-amber-700"
            >
              Return Timetable
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Timetable"
        description={
          deleteTarget
            ? `Delete "${deleteTarget.code} · ${deleteTarget.title}" and all of its scheduled class slots?`
            : ''
        }
        confirmLabel="Delete Timetable"
        destructive
        onConfirm={() => {
          if (!deleteTarget) return;
          const deletedCode = deleteTarget.code;
          if (inspectingTimetable?.id === deleteTarget.id) {
            setInspectingTimetable(null);
          }
          deleteTimetable(deleteTarget.id);
          setDeleteTarget(null);
          setFeedback(`Deleted timetable ${deletedCode}.`);
        }}
      />
    </div>
  );
}
