import { useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Check,
  UserCog,
  User,
  LogOut,
  Shield,
} from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/src/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/src/components/ui/dropdown-menu';
import { Breadcrumbs, NotificationDropdown } from '@/src/components/common';
import { useAppContext } from '@/src/hooks/useAuth';
import { useAcademicStore } from '@/src/hooks/useAcademicStore';
import {
  getBreadcrumbsForPath,
  getSearchableRoutes,
} from '@/src/utils/navigation';
import { ROLE_LABELS } from '@/src/utils/formatters';
import type { UserRole } from '@/src/types';

interface AppHeaderProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  onOpenMobileMenu: () => void;
}

export function AppHeader({
  collapsed,
  onToggleCollapse,
  onOpenMobileMenu,
}: AppHeaderProps) {
  const { currentUser, switchRole, logout } = useAppContext();
  const { courses, lecturers, timetables } = useAcademicStore();
  const location = useLocation();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);

  const breadcrumbs = useMemo(
    () => getBreadcrumbsForPath(location.pathname),
    [location.pathname]
  );

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];

    const routeMatches = getSearchableRoutes(currentUser.role)
      .filter((r) => r.label.toLowerCase().includes(q) || r.group.toLowerCase().includes(q))
      .slice(0, 4)
      .map((r) => ({
        id: `route-${r.path}`,
        title: r.label,
        subtitle: r.group,
        path: r.path,
      }));

    const timetableMatches = timetables
      .filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.code.toLowerCase().includes(q)
      )
      .slice(0, 3)
      .map((t) => ({
        id: `tt-${t.id}`,
        title: t.title,
        subtitle: `Timetable · ${t.code}`,
        path: t.status === 'PUBLISHED' ? '/published' : '/dean-review',
      }));

    const courseMatches = courses
      .filter(
        (c) => c.code.toLowerCase().includes(q) || c.title.toLowerCase().includes(q)
      )
      .slice(0, 2)
      .map((c) => ({
        id: `crs-${c.id}`,
        title: `${c.code} · ${c.title}`,
        subtitle: 'Course Catalog',
        path: currentUser.role === 'LECTURER' ? '/timetable/manual' : '/resources/courses',
      }));

    const lecturerMatches = lecturers
      .filter((l) => l.fullName.toLowerCase().includes(q))
      .slice(0, 2)
      .map((l) => ({
        id: `lec-${l.id}`,
        title: l.fullName,
        subtitle: `${l.title} · ${l.staffCode}`,
        path: currentUser.role === 'LECTURER' ? '/availability' : '/resources/lecturers',
      }));

    return [...routeMatches, ...timetableMatches, ...courseMatches, ...lecturerMatches].slice(
      0,
      7
    );
  }, [searchQuery, currentUser.role, courses, lecturers, timetables]);

  const roles: { role: UserRole; desc: string }[] = [
    { role: 'SUPER_ADMIN', desc: 'Full system access' },
    { role: 'DEAN', desc: 'Faculty review & sign-off' },
    { role: 'LECTURER', desc: 'Personal schedule & availability' },
  ];

  return (
    <header className="sticky top-0 z-30 flex h-15 shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 lg:px-6">
      <div className="flex items-center gap-3 min-w-0">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden h-9 w-9 text-slate-600"
        >
          <Menu className="h-5 w-5" />
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden lg:inline-flex h-9 w-9 text-slate-600 hover:text-slate-900"
        >
          {collapsed ? (
            <PanelLeftOpen className="h-4.5 w-4.5" />
          ) : (
            <PanelLeftClose className="h-4.5 w-4.5" />
          )}
        </Button>

        <div className="hidden sm:block min-w-0">
          <Breadcrumbs items={breadcrumbs} />
        </div>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
        <div className="relative hidden md:block w-64 lg:w-72">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <Input
            type="text"
            value={searchQuery}
            onFocus={() => setSearchOpen(true)}
            onBlur={() => setTimeout(() => setSearchOpen(false), 160)}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setSearchOpen(true);
            }}
            placeholder="Search modules, courses, timetables..."
            aria-label="Global search"
            className="h-9 pl-9 bg-slate-50 border-slate-200 text-xs focus-visible:bg-white"
          />
          {searchOpen && searchQuery.trim().length > 0 && (
            <div className="absolute left-0 right-0 top-10.5 z-50 rounded-lg border border-slate-200 bg-white shadow-lg overflow-hidden">
              {searchResults.length === 0 ? (
                <div className="px-3.5 py-4 text-xs text-slate-500 text-center">
                  No matching records found.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {searchResults.map((res) => (
                    <button
                      key={res.id}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        navigate(res.path);
                        setSearchQuery('');
                        setSearchOpen(false);
                      }}
                      className="flex w-full flex-col items-start px-3.5 py-2 text-left hover:bg-slate-50 transition-colors"
                    >
                      <span className="text-xs font-medium text-slate-900 truncate w-full">
                        {res.title}
                      </span>
                      <span className="text-[11px] text-slate-500">{res.subtitle}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <NotificationDropdown />

        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <button
                type="button"
                className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-left hover:bg-slate-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E3192]"
              />
            }
          >
            <Avatar className="h-7 w-7 rounded-md">
              {currentUser.avatarUrl && (
                <AvatarImage
                  src={currentUser.avatarUrl}
                  alt={currentUser.fullName}
                  className="rounded-md"
                />
              )}
              <AvatarFallback className="rounded-md bg-[#2E3192] text-white text-xs font-semibold">
                {currentUser.avatarInitials}
              </AvatarFallback>
            </Avatar>
            <div className="hidden sm:block leading-tight">
              <p className="text-xs font-semibold text-slate-900 whitespace-nowrap">
                {currentUser.fullName}
              </p>
              <p className="text-[11px] text-slate-500 whitespace-nowrap">
                {ROLE_LABELS[currentUser.role]}
              </p>
            </div>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-64">
            <DropdownMenuGroup>
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-0.5">
                  <p className="text-xs font-semibold text-slate-900">
                    {currentUser.fullName}
                  </p>
                  <p className="text-[11px] text-slate-500 truncate">
                    {currentUser.email}
                  </p>
                </div>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuLabel className="flex items-center gap-1.5 text-[11px] text-slate-500">
                <Shield className="h-3 w-3" />
                <span>Demo Role Switcher</span>
              </DropdownMenuLabel>
              {roles.map((r) => {
                const active = currentUser.role === r.role;
                return (
                  <DropdownMenuItem
                    key={r.role}
                    onClick={() => {
                      switchRole(r.role);
                      navigate('/');
                    }}
                    className="flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div>
                      <p className="text-xs font-medium text-slate-900">
                        {ROLE_LABELS[r.role]}
                      </p>
                      <p className="text-[11px] text-slate-500">{r.desc}</p>
                    </div>
                    {active && <Check className="h-3.5 w-3.5 text-[#2E3192]" />}
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => navigate('/profile')}
              className="cursor-pointer text-xs"
            >
              <User className="h-3.5 w-3.5" />
              <span>My Profile</span>
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => navigate('/settings')}
              className="cursor-pointer text-xs"
            >
              <UserCog className="h-3.5 w-3.5" />
              <span>Account & Role Settings</span>
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => {
                logout();
                navigate('/login', { replace: true });
              }}
              className="cursor-pointer text-xs text-red-600 focus:text-red-700"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
