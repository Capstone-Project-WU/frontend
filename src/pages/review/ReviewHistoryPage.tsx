import { useMemo, useState } from 'react';
import { History, ArrowRight } from 'lucide-react';
import {
  PageHeader,
  SearchInput,
  FilterDropdown,
  StatusBadge,
} from '@/src/components/common';
import { DataTable, type DataTableColumn } from '@/src/components/tables/DataTable';
import { useAcademicStore } from '@/src/hooks/useAcademicStore';
import { useAppContext } from '@/src/hooks/useAuth';
import { formatShortDate, ROLE_LABELS } from '@/src/utils/formatters';
import type { ReviewLogEntry } from '@/src/types';

export function ReviewHistoryPage() {
  const { currentUser } = useAppContext();
  const { reviewLogs, faculties } = useAcademicStore();

  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');
  const [facultyFilter, setFacultyFilter] = useState(
    currentUser.role === 'DEAN' && currentUser.facultyId ? currentUser.facultyId : 'ALL'
  );

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reviewLogs.filter((log) => {
      if (currentUser.role === 'DEAN' && currentUser.facultyId) {
        if (log.facultyId !== currentUser.facultyId) return false;
      }
      if (facultyFilter !== 'ALL' && log.facultyId !== facultyFilter) return false;
      if (actionFilter !== 'ALL' && log.action !== actionFilter) return false;
      if (!q) return true;
      return (
        log.timetableCode.toLowerCase().includes(q) ||
        log.timetableTitle.toLowerCase().includes(q) ||
        log.actorName.toLowerCase().includes(q) ||
        (log.comments?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [reviewLogs, currentUser, facultyFilter, actionFilter, search]);

  const columns: DataTableColumn<ReviewLogEntry>[] = [
    {
      key: 'timestamp',
      header: 'Date',
      render: (row) => (
        <span className="text-xs text-slate-600 tabular-nums whitespace-nowrap">
          {formatShortDate(row.timestamp)}
        </span>
      ),
    },
    {
      key: 'timetable',
      header: 'Timetable',
      render: (row) => {
        const fac = faculties.find((f) => f.id === row.facultyId);
        return (
          <div className="space-y-0.5">
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-xs font-semibold text-[#2E3192]">
                {row.timetableCode}
              </span>
              {fac && (
                <span className="text-[11px] text-slate-500">· {fac.code}</span>
              )}
            </div>
            <p className="text-xs font-medium text-slate-900">
              {row.timetableTitle}
            </p>
          </div>
        );
      },
    },
    {
      key: 'transition',
      header: 'Status Transition',
      render: (row) => (
        <div className="flex items-center gap-1.5">
          <StatusBadge status={row.fromStatus} />
          <ArrowRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />
          <StatusBadge status={row.toStatus} />
        </div>
      ),
    },
    {
      key: 'actor',
      header: 'Reviewer / Actor',
      render: (row) => (
        <div className="space-y-0.5">
          <p className="text-xs font-medium text-slate-900">{row.actorName}</p>
          <p className="text-[11px] text-slate-500">{ROLE_LABELS[row.actorRole]}</p>
        </div>
      ),
    },
    {
      key: 'comments',
      header: 'Remarks',
      render: (row) => (
        <p className="text-xs text-slate-600 max-w-md leading-relaxed">
          {row.comments || '—'}
        </p>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Review History"
        description="Complete audit log of timetable submissions, verification checks, dean returns, approvals, and official publications."
      />

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search code, reviewer, or comments..."
          className="w-full sm:max-w-xs"
        />
        <div className="flex flex-wrap items-center gap-2.5">
          <FilterDropdown
            placeholder="All Actions"
            value={actionFilter}
            onValueChange={setActionFilter}
            options={[
              { value: 'ALL', label: 'All Actions' },
              { value: 'SUBMITTED', label: 'Submitted' },
              { value: 'CHECKED', label: 'Checked' },
              { value: 'RETURNED', label: 'Returned' },
              { value: 'APPROVED', label: 'Approved' },
              { value: 'PUBLISHED', label: 'Published' },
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

      <DataTable
        data={filteredLogs}
        columns={columns}
        keyExtractor={(row) => row.id}
        pageSize={10}
        emptyTitle="No review logs match your filters"
        emptyDescription="Actions taken in Dean Review will appear here automatically."
      />

      <div className="flex items-center gap-2 text-xs text-slate-500 px-1">
        <History className="h-3.5 w-3.5" />
        <span className="tabular-nums">
          Showing {filteredLogs.length} audit entries
        </span>
      </div>
    </div>
  );
}
