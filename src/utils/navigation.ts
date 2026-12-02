import {
  LayoutDashboard,
  Building2,
  CalendarRange,
  ServerCog,
  Users,
  BookOpenCheck,
  CalendarClock,
  ClipboardList,
  CalendarDays,
  Wand2,
  AlertTriangle,
  ShieldCheck,
  History,
  FileCheck2,
  Bell,
  UserPlus,
  UserCircle,
  Settings,
} from 'lucide-react';
import type { NavItem } from '@/src/types/navigation';
import type { UserRole } from '@/src/types';

export const NAVIGATION_ITEMS: NavItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
    path: '/',
    roles: ['SUPER_ADMIN', 'DEAN', 'LECTURER'],
    phase: 1,
  },
  {
    id: 'organization',
    label: 'Organization',
    icon: Building2,
    roles: ['SUPER_ADMIN'],
    phase: 2,
    children: [
      { id: 'campuses', label: 'Campuses', path: '/organization/campuses', roles: ['SUPER_ADMIN'], phase: 2 },
      { id: 'faculties', label: 'Faculties', path: '/organization/faculties', roles: ['SUPER_ADMIN'], phase: 2 },
      { id: 'departments', label: 'Departments', path: '/organization/departments', roles: ['SUPER_ADMIN'], phase: 2 },
      { id: 'majors', label: 'Majors', path: '/organization/majors', roles: ['SUPER_ADMIN'], phase: 2 },
    ],
  },
  {
    id: 'academic-calendar',
    label: 'Academic Calendar',
    icon: CalendarRange,
    roles: ['SUPER_ADMIN', 'DEAN'],
    phase: 2,
    children: [
      { id: 'academic-years', label: 'Academic Years', path: '/calendar/academic-years', roles: ['SUPER_ADMIN', 'DEAN'], phase: 2 },
      { id: 'semesters', label: 'Semesters', path: '/calendar/semesters', roles: ['SUPER_ADMIN', 'DEAN'], phase: 2 },
    ],
  },
  {
    id: 'infrastructure',
    label: 'Infrastructure',
    icon: ServerCog,
    roles: ['SUPER_ADMIN'],
    phase: 2,
    children: [
      { id: 'shifts', label: 'Shifts', path: '/infrastructure/shifts', roles: ['SUPER_ADMIN'], phase: 2 },
      { id: 'time-slots', label: 'Time Slots', path: '/infrastructure/time-slots', roles: ['SUPER_ADMIN'], phase: 2 },
      { id: 'room-types', label: 'Room Types', path: '/infrastructure/room-types', roles: ['SUPER_ADMIN'], phase: 2 },
      { id: 'rooms', label: 'Rooms', path: '/infrastructure/rooms', roles: ['SUPER_ADMIN'], phase: 2 },
    ],
  },
  {
    id: 'class-management',
    label: 'Class Management',
    icon: Users,
    roles: ['SUPER_ADMIN', 'DEAN'],
    phase: 3,
    children: [
      { id: 'batches', label: 'Batches', path: '/classes/batches', roles: ['SUPER_ADMIN', 'DEAN'], phase: 3 },
      { id: 'classes', label: 'Classes', path: '/classes/list', roles: ['SUPER_ADMIN', 'DEAN'], phase: 3 },
    ],
  },
  {
    id: 'academic-resources',
    label: 'Academic Resources',
    icon: BookOpenCheck,
    roles: ['SUPER_ADMIN', 'DEAN'],
    phase: 3,
    children: [
      { id: 'lecturers', label: 'Lecturers', path: '/resources/lecturers', roles: ['SUPER_ADMIN', 'DEAN'], phase: 3 },
      { id: 'courses', label: 'Courses', path: '/resources/courses', roles: ['SUPER_ADMIN', 'DEAN'], phase: 3 },
    ],
  },
  {
    id: 'lecturer-availability',
    label: 'Lecturer Availability',
    icon: CalendarClock,
    path: '/availability',
    roles: ['SUPER_ADMIN', 'LECTURER'],
    phase: 3,
  },
  {
    id: 'class-session-setup',
    label: 'Class Session Setup',
    icon: ClipboardList,
    path: '/sessions/setup',
    roles: ['SUPER_ADMIN', 'DEAN'],
    phase: 4,
  },
  {
    id: 'timetable-management',
    label: 'Timetable Management',
    icon: CalendarDays,
    path: '/timetable',
    roles: ['SUPER_ADMIN', 'DEAN', 'LECTURER'],
    phase: 4,
  },
  {
    id: 'automatic-generator',
    label: 'Automatic Generator',
    icon: Wand2,
    path: '/generator',
    roles: ['SUPER_ADMIN'],
    phase: 5,
  },
  {
    id: 'conflict-center',
    label: 'Conflict Center',
    icon: AlertTriangle,
    path: '/conflicts',
    roles: ['SUPER_ADMIN', 'DEAN'],
    phase: 5,
  },
  {
    id: 'dean-review',
    label: 'Dean Review',
    icon: ShieldCheck,
    path: '/dean-review',
    roles: ['SUPER_ADMIN', 'DEAN'],
    phase: 6,
  },
  {
    id: 'review-history',
    label: 'Review History',
    icon: History,
    path: '/review-history',
    roles: ['SUPER_ADMIN', 'DEAN'],
    phase: 6,
  },
  {
    id: 'published-timetables',
    label: 'Published Timetables',
    icon: FileCheck2,
    path: '/published',
    roles: ['SUPER_ADMIN', 'DEAN', 'LECTURER'],
    phase: 6,
  },
  {
    id: 'notifications',
    label: 'Notifications',
    icon: Bell,
    path: '/notifications',
    roles: ['SUPER_ADMIN', 'DEAN', 'LECTURER'],
    phase: 6,
  },
  {
    id: 'users',
    label: 'User Management',
    icon: UserPlus,
    path: '/users',
    roles: ['SUPER_ADMIN'],
    phase: 6,
  },
  {
    id: 'profile',
    label: 'My Profile',
    icon: UserCircle,
    path: '/profile',
    roles: ['SUPER_ADMIN', 'DEAN', 'LECTURER'],
    phase: 6,
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: Settings,
    path: '/settings',
    roles: ['SUPER_ADMIN', 'DEAN', 'LECTURER'],
    phase: 6,
  },
];

export function filterNavByRole(items: NavItem[], role: UserRole): NavItem[] {
  return items
    .filter((item) => item.roles.includes(role))
    .map((item) => ({
      ...item,
      children: item.children
        ? item.children.filter((child) => child.roles.includes(role))
        : undefined,
    }))
    .filter((item) => !item.children || item.children.length > 0);
}

export interface BreadcrumbSegment {
  label: string;
  path?: string;
}

export function getBreadcrumbsForPath(pathname: string): BreadcrumbSegment[] {
  if (pathname === '/' || pathname === '') {
    return [{ label: 'Dashboard' }];
  }

  if (pathname === '/timetable/combined') {
    return [
      { label: 'Dashboard', path: '/' },
      { label: 'Timetable Management', path: '/timetable' },
      { label: 'Combined Classes' },
    ];
  }

  if (pathname === '/timetable/manual' || pathname === '/timetable/editor') {
    return [{ label: 'Dashboard', path: '/' }, { label: 'Timetable Management' }];
  }

  for (const item of NAVIGATION_ITEMS) {
    if (item.path === pathname) {
      return [{ label: 'Dashboard', path: '/' }, { label: item.label }];
    }
    if (item.children) {
      for (const child of item.children) {
        if (child.path === pathname) {
          return [
            { label: 'Dashboard', path: '/' },
            { label: item.label },
            { label: child.label },
          ];
        }
      }
    }
  }

  return [{ label: 'Dashboard', path: '/' }, { label: 'Module' }];
}

export interface SearchableRoute {
  label: string;
  group: string;
  path: string;
  roles: UserRole[];
}

export function getSearchableRoutes(role: UserRole): SearchableRoute[] {
  const routes: SearchableRoute[] = [];
  for (const item of filterNavByRole(NAVIGATION_ITEMS, role)) {
    if (item.path) {
      routes.push({
        label: item.label,
        group: 'Navigation',
        path: item.path,
        roles: item.roles,
      });
    }
    if (item.children) {
      for (const child of item.children) {
        routes.push({
          label: child.label,
          group: item.label,
          path: child.path,
          roles: child.roles,
        });
      }
    }
  }
  return routes;
}
