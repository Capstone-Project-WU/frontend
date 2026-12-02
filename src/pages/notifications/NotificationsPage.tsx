import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  AlertTriangle,
  FileCheck2,
  ShieldCheck,
  CalendarClock,
  Trash2,
  MailOpen,
  Mail,
  ArrowUpRight,
} from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import {
  PageHeader,
  SearchInput,
  FilterDropdown,
  EmptyState,
} from '@/src/components/common';
import { useAppContext } from '@/src/hooks/useAuth';
import { formatRelativeTime } from '@/src/utils/formatters';
import type { AppNotification, NotificationCategory } from '@/src/types';

const CATEGORY_META: Record<
  NotificationCategory,
  { label: string; Icon: typeof Bell; badgeClass: string }
> = {
  REVIEW: {
    label: 'Dean Review',
    Icon: ShieldCheck,
    badgeClass: 'bg-[#2E3192]/10 text-[#2E3192]',
  },
  CONFLICT: {
    label: 'Conflict Alert',
    Icon: AlertTriangle,
    badgeClass: 'bg-red-50 text-red-700',
  },
  PUBLICATION: {
    label: 'Publication',
    Icon: FileCheck2,
    badgeClass: 'bg-emerald-50 text-emerald-700',
  },
  AVAILABILITY: {
    label: 'Availability',
    Icon: CalendarClock,
    badgeClass: 'bg-sky-50 text-sky-700',
  },
  SYSTEM: {
    label: 'System',
    Icon: Bell,
    badgeClass: 'bg-slate-100 text-slate-700',
  },
};

export function NotificationsPage() {
  const navigate = useNavigate();
  const {
    currentUser,
    notifications,
    unreadCount,
    markNotificationRead,
    toggleNotificationRead,
    markAllNotificationsRead,
    dismissNotification,
  } = useAppContext();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [readFilter, setReadFilter] = useState('ALL');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notifications.filter((n) => {
      if (categoryFilter !== 'ALL' && n.category !== categoryFilter) return false;
      if (readFilter === 'UNREAD' && n.isRead) return false;
      if (readFilter === 'READ' && !n.isRead) return false;
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        n.message.toLowerCase().includes(q)
      );
    });
  }, [notifications, search, categoryFilter, readFilter]);

  const handleOpenDestination = (item: AppNotification) => {
    markNotificationRead(item.id);
    if (item.category === 'CONFLICT') {
      navigate(currentUser.role === 'LECTURER' ? '/timetable/manual' : '/conflicts');
    } else if (item.category === 'PUBLICATION') {
      navigate('/published');
    } else if (item.category === 'AVAILABILITY') {
      navigate(currentUser.role === 'DEAN' ? '/resources/lecturers' : '/availability');
    } else {
      navigate(currentUser.role === 'LECTURER' ? '/published' : '/dean-review');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        description={`Role-scoped academic alerts for ${currentUser.fullName} · ${unreadCount} unread`}
        actions={
          <Button
            type="button"
            variant="outline"
            disabled={unreadCount === 0}
            onClick={markAllNotificationsRead}
            className="h-9 bg-white"
          >
            <CheckCheck className="h-4 w-4" />
            <span>Mark All as Read</span>
          </Button>
        }
      />

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search notifications..."
          className="w-full sm:max-w-xs"
        />
        <div className="flex flex-wrap items-center gap-2.5">
          <FilterDropdown
            placeholder="All Categories"
            value={categoryFilter}
            onValueChange={setCategoryFilter}
            options={[
              { value: 'ALL', label: 'All Categories' },
              { value: 'REVIEW', label: 'Dean Review' },
              { value: 'CONFLICT', label: 'Conflict Alerts' },
              { value: 'PUBLICATION', label: 'Publication' },
              { value: 'AVAILABILITY', label: 'Availability' },
              { value: 'SYSTEM', label: 'System' },
            ]}
          />
          <FilterDropdown
            placeholder="All Statuses"
            value={readFilter}
            onValueChange={setReadFilter}
            options={[
              { value: 'ALL', label: 'All Statuses' },
              { value: 'UNREAD', label: `Unread (${unreadCount})` },
              { value: 'READ', label: 'Read' },
            ]}
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications to display"
          description="You are caught up on all timetable reviews, conflict alerts, and reminders."
        />
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100 overflow-hidden">
          {filtered.map((item) => {
            const meta = CATEGORY_META[item.category];
            const Icon = meta.Icon;
            return (
              <div
                key={item.id}
                className={`flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between transition-colors ${
                  !item.isRead ? 'bg-[#2E3192]/[0.03]' : 'bg-white'
                }`}
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${meta.badgeClass}`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded px-2 py-0.5 text-[11px] font-medium ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                      {!item.isRead && (
                        <span className="text-[11px] font-semibold text-[#2E3192]">
                          Unread
                        </span>
                      )}
                      <span className="text-[11px] text-slate-400 tabular-nums">
                        {formatRelativeTime(item.createdAt)}
                      </span>
                    </div>
                    <h3
                      className={`text-sm ${
                        !item.isRead
                          ? 'font-semibold text-slate-900'
                          : 'font-medium text-slate-700'
                      }`}
                    >
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {item.message}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {item.relatedTimetableId && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleOpenDestination(item)}
                      className="h-8 text-xs"
                    >
                      <span>Open</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => toggleNotificationRead(item.id)}
                    aria-label={item.isRead ? 'Mark unread' : 'Mark read'}
                    title={item.isRead ? 'Mark unread' : 'Mark read'}
                    className="h-8 w-8 text-slate-500 hover:text-slate-900"
                  >
                    {item.isRead ? (
                      <Mail className="h-3.5 w-3.5" />
                    ) : (
                      <MailOpen className="h-3.5 w-3.5" />
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => dismissNotification(item.id)}
                    aria-label="Dismiss notification"
                    title="Dismiss"
                    className="h-8 w-8 text-slate-400 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
