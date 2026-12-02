import { useEffect, useMemo, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, ChevronRight } from 'lucide-react';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/src/components/ui/collapsible';
import { ScrollArea } from '@/src/components/ui/scroll-area';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/src/components/ui/tooltip';
import { useAppContext } from '@/src/hooks/useAuth';
import { useAcademicStore } from '@/src/hooks/useAcademicStore';
import { NAVIGATION_ITEMS, filterNavByRole } from '@/src/utils/navigation';
import { cn } from '@/src/lib/utils';

interface AppSidebarProps {
  collapsed: boolean;
  mobileOpen?: boolean;
  onMobileClose?: () => void;
}

export function WesternBrandMark({ collapsed }: { collapsed: boolean }) {
  return (
    <div className="flex items-center gap-3 min-w-0">
      <img
        src="/assets/aistudio/Picture1_e37dfec8.png"
        alt="Western University"
        className="h-10 w-10 shrink-0 object-contain"
      />
      {!collapsed && (
        <div className="min-w-0 leading-tight">
          <p className="font-heading text-sm font-bold tracking-tight text-slate-900 truncate">
            Western University
          </p>
          <p className="text-[11px] font-medium text-slate-500 truncate">
            APDO Operations
          </p>
        </div>
      )}
    </div>
  );
}

export function AppSidebar({ collapsed, onMobileClose }: AppSidebarProps) {
  const { currentUser, currentAcademicYearId, currentSemesterId, unreadCount } =
    useAppContext();
  const location = useLocation();
  const navigate = useNavigate();

  const navItems = useMemo(
    () => filterNavByRole(NAVIGATION_ITEMS, currentUser.role),
    [currentUser.role]
  );

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const activeParent = navItems.find((item) =>
      item.children?.some((child) => child.path === location.pathname)
    );
    if (activeParent) {
      setOpenGroups((prev) => ({ ...prev, [activeParent.id]: true }));
    }
  }, [location.pathname, navItems]);

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const { academicYears, semesters } = useAcademicStore();
  const activeYear = academicYears.find((y) => y.id === currentAcademicYearId);
  const activeSemester = semesters.find((s) => s.id === currentSemesterId);

  return (
    <div className="flex h-full min-h-0 flex-col bg-white border-r border-slate-200 select-none overflow-hidden">
      <div
        className={cn(
          'flex h-15 shrink-0 items-center border-b border-slate-200 px-4',
          collapsed ? 'justify-center px-2' : 'justify-start'
        )}
      >
        <button
          type="button"
          onClick={() => {
            navigate('/');
            onMobileClose?.();
          }}
          className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E3192] rounded-lg"
        >
          <WesternBrandMark collapsed={collapsed} />
        </button>
      </div>

      <ScrollArea className="flex-1 min-h-0">
        <nav aria-label="Main navigation" className="space-y-1 px-2.5 py-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const hasChildren = Boolean(item.children && item.children.length > 0);
            const isChildActive = item.children?.some(
              (c) => c.path === location.pathname
            );

            if (!hasChildren && item.path) {
              const linkEl = (
                <NavLink
                  key={item.id}
                  to={item.path}
                  end={item.path === '/'}
                  onClick={onMobileClose}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors whitespace-nowrap',
                      collapsed && 'justify-center px-2',
                      isActive
                        ? 'bg-[#2E3192]/10 text-[#2E3192] font-semibold'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    )
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {!collapsed && (
                    <span className="flex-1 truncate">{item.label}</span>
                  )}
                  {!collapsed && item.id === 'notifications' && unreadCount > 0 && (
                    <span className="ml-auto rounded bg-[#2E3192] px-1.5 py-0.5 text-[10px] font-semibold text-white tabular-nums">
                      {unreadCount}
                    </span>
                  )}
                </NavLink>
              );

              if (collapsed) {
                return (
                  <Tooltip key={item.id}>
                    <TooltipTrigger render={<div />}>{linkEl}</TooltipTrigger>
                    <TooltipContent side="right">{item.label}</TooltipContent>
                  </Tooltip>
                );
              }
              return linkEl;
            }

            if (collapsed && item.children && item.children.length > 0) {
              return (
                <Tooltip key={item.id}>
                  <TooltipTrigger
                    render={
                      <button
                        type="button"
                        onClick={() => {
                          navigate(item.children![0].path);
                          onMobileClose?.();
                        }}
                        className={cn(
                          'flex w-full items-center justify-center rounded-lg p-2 text-sm transition-colors',
                          isChildActive
                            ? 'bg-[#2E3192]/10 text-[#2E3192]'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                        )}
                      />
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </TooltipTrigger>
                  <TooltipContent side="right">{item.label}</TooltipContent>
                </Tooltip>
              );
            }

            const isOpen = openGroups[item.id] ?? false;

            return (
              <Collapsible
                key={item.id}
                open={isOpen}
                onOpenChange={() => toggleGroup(item.id)}
              >
                <CollapsibleTrigger
                  className={cn(
                    'flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors whitespace-nowrap',
                    isChildActive
                      ? 'text-[#2E3192] bg-slate-50 font-semibold'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  )}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {isOpen ? (
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  )}
                </CollapsibleTrigger>
                <CollapsibleContent className="mt-0.5 space-y-0.5 pl-6 pr-1">
                  {item.children?.map((child) => (
                    <NavLink
                      key={child.id}
                      to={child.path}
                      onClick={onMobileClose}
                      className={({ isActive }) =>
                        cn(
                          'block rounded-md px-2.5 py-1.5 text-[12.5px] transition-colors whitespace-nowrap truncate',
                          isActive
                            ? 'bg-[#2E3192]/10 text-[#2E3192] font-semibold'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                        )
                      }
                    >
                      {child.label}
                    </NavLink>
                  ))}
                </CollapsibleContent>
              </Collapsible>
            );
          })}
        </nav>
      </ScrollArea>

      {!collapsed && (
        <div className="shrink-0 border-t border-slate-200 px-3.5 py-3 bg-slate-50/60">
          <p className="text-[11px] font-medium text-slate-500">Active Academic Term</p>
          <p className="mt-0.5 text-xs font-semibold text-slate-800 truncate tabular-nums">
            AY {activeYear?.name ?? '2026–2027'} · {activeSemester?.code ?? '2026-S1'}
          </p>
        </div>
      )}
    </div>
  );
}
