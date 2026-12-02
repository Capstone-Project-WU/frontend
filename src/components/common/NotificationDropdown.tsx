import { Bell, CheckCheck, AlertTriangle, FileCheck2, ShieldCheck, CalendarClock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/src/components/ui/dropdown-menu';
import { Button } from '@/src/components/ui/button';
import { ScrollArea } from '@/src/components/ui/scroll-area';
import { useAppContext } from '@/src/hooks/useAuth';
import { formatRelativeTime } from '@/src/utils/formatters';
import type { NotificationCategory } from '@/src/types';

const CATEGORY_ICON: Record<NotificationCategory, typeof Bell> = {
  REVIEW: ShieldCheck,
  CONFLICT: AlertTriangle,
  PUBLICATION: FileCheck2,
  AVAILABILITY: CalendarClock,
  SYSTEM: Bell,
};

export function NotificationDropdown() {
  const navigate = useNavigate();
  const { notifications, unreadCount, markNotificationRead, markAllNotificationsRead } =
    useAppContext();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Open notifications"
            className="relative h-9 w-9 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100"
          />
        }
      >
        <Bell className="h-4.5 w-4.5" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#2E3192] px-1 text-[10px] font-semibold text-white tabular-nums">
            {unreadCount}
          </span>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 sm:w-96 p-0">
        <div className="flex items-center justify-between px-3 py-2.5 border-b border-slate-100">
          <DropdownMenuLabel className="p-0 text-sm font-semibold text-slate-900">
            Notifications
          </DropdownMenuLabel>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllNotificationsRead}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#2E3192] hover:underline"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              <span>Mark all read</span>
            </button>
          )}
        </div>
        <ScrollArea className="max-h-80">
          {notifications.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs text-slate-500">
              No notifications for your role.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {notifications.map((item) => {
                const Icon = CATEGORY_ICON[item.category];
                return (
                  <DropdownMenuItem
                    key={item.id}
                    onClick={() => {
                      markNotificationRead(item.id);
                      if (item.relatedTimetableId) {
                        navigate('/dean-review');
                      } else {
                        navigate('/notifications');
                      }
                    }}
                    className={`flex items-start gap-3 px-3 py-2.5 rounded-none cursor-pointer ${
                      !item.isRead ? 'bg-[#2E3192]/[0.03]' : ''
                    }`}
                  >
                    <div
                      className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${
                        item.category === 'CONFLICT'
                          ? 'bg-red-50 text-red-600'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p
                        className={`text-xs leading-snug ${
                          !item.isRead
                            ? 'font-semibold text-slate-900'
                            : 'font-medium text-slate-700'
                        }`}
                      >
                        {item.title}
                      </p>
                      <p className="text-xs text-slate-500 line-clamp-2">
                        {item.message}
                      </p>
                      <p className="text-[11px] text-slate-400 tabular-nums">
                        {formatRelativeTime(item.createdAt)}
                      </p>
                    </div>
                  </DropdownMenuItem>
                );
              })}
            </div>
          )}
        </ScrollArea>
        <DropdownMenuSeparator className="m-0" />
        <div className="p-1.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => navigate('/notifications')}
            className="w-full justify-center text-xs font-medium text-[#2E3192]"
          >
            View all notifications
          </Button>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
