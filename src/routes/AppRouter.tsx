import React from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { MainLayout } from '@/src/layouts/MainLayout';
import { LoginPage } from '@/src/pages/auth/LoginPage';
import { DashboardPage } from '@/src/pages/dashboard/DashboardPage';
import { CampusesPage } from '@/src/pages/organization/CampusesPage';
import { FacultiesPage } from '@/src/pages/organization/FacultiesPage';
import { DepartmentsPage } from '@/src/pages/organization/DepartmentsPage';
import { MajorsPage } from '@/src/pages/organization/MajorsPage';
import { AcademicYearsPage } from '@/src/pages/academic-calendar/AcademicYearsPage';
import { SemestersPage } from '@/src/pages/academic-calendar/SemestersPage';
import { ShiftsPage } from '@/src/pages/infrastructure/ShiftsPage';
import { TimeSlotsPage } from '@/src/pages/infrastructure/TimeSlotsPage';
import { RoomTypesPage } from '@/src/pages/infrastructure/RoomTypesPage';
import { RoomsPage } from '@/src/pages/infrastructure/RoomsPage';
import { BatchesPage } from '@/src/pages/classes/BatchesPage';
import { ClassesPage } from '@/src/pages/classes/ClassesPage';
import { LecturersPage } from '@/src/pages/lecturers/LecturersPage';
import { CoursesPage } from '@/src/pages/courses/CoursesPage';
import { LecturerAvailabilityPage } from '@/src/pages/availability/LecturerAvailabilityPage';
import { SessionSetupPage } from '@/src/pages/sessions/SessionSetupPage';
import { TimetableManagementPage } from '@/src/pages/timetable/TimetableManagementPage';
import { ConflictCenterPage } from '@/src/pages/conflicts/ConflictCenterPage';
import { GeneratorPage } from '@/src/pages/generator/GeneratorPage';
import { DeanReviewPage } from '@/src/pages/review/DeanReviewPage';
import { ReviewHistoryPage } from '@/src/pages/review/ReviewHistoryPage';
import { PublishedTimetablesPage } from '@/src/pages/published/PublishedTimetablesPage';
import { NotificationsPage } from '@/src/pages/notifications/NotificationsPage';
import { UsersPage } from '@/src/pages/users/UsersPage';
import { ProfilePage } from '@/src/pages/profile/ProfilePage';
import { SettingsPage } from '@/src/pages/settings/SettingsPage';
import { useAppContext } from '@/src/hooks/useAuth';
import type { UserRole } from '@/src/types';

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAppContext();
  const location = useLocation();
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  return <>{children}</>;
}

function RoleGuard({
  roles,
  children,
}: {
  roles: UserRole[];
  children: React.ReactNode;
}) {
  const { currentUser } = useAppContext();
  if (!roles.includes(currentUser.role)) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}

export function AppRouter() {
  const { isAuthenticated } = useAppContext();

  return (
    <Routes>
      <Route
        path="/login"
        element={isAuthenticated ? <Navigate to="/" replace /> : <LoginPage />}
      />
      <Route
        element={
          <RequireAuth>
            <MainLayout />
          </RequireAuth>
        }
      >
        <Route path="/" element={<DashboardPage />} />

        {/* Phase 2: Organization Management */}
        <Route
          path="/organization/campuses"
          element={
            <RoleGuard roles={['SUPER_ADMIN']}>
              <CampusesPage />
            </RoleGuard>
          }
        />
        <Route
          path="/organization/faculties"
          element={
            <RoleGuard roles={['SUPER_ADMIN']}>
              <FacultiesPage />
            </RoleGuard>
          }
        />
        <Route
          path="/organization/departments"
          element={
            <RoleGuard roles={['SUPER_ADMIN']}>
              <DepartmentsPage />
            </RoleGuard>
          }
        />
        <Route
          path="/organization/majors"
          element={
            <RoleGuard roles={['SUPER_ADMIN']}>
              <MajorsPage />
            </RoleGuard>
          }
        />

        {/* Phase 2: Academic Calendar */}
        <Route
          path="/calendar/academic-years"
          element={
            <RoleGuard roles={['SUPER_ADMIN', 'DEAN']}>
              <AcademicYearsPage />
            </RoleGuard>
          }
        />
        <Route
          path="/calendar/semesters"
          element={
            <RoleGuard roles={['SUPER_ADMIN', 'DEAN']}>
              <SemestersPage />
            </RoleGuard>
          }
        />

        {/* Phase 2: Infrastructure */}
        <Route
          path="/infrastructure/shifts"
          element={
            <RoleGuard roles={['SUPER_ADMIN']}>
              <ShiftsPage />
            </RoleGuard>
          }
        />
        <Route
          path="/infrastructure/time-slots"
          element={
            <RoleGuard roles={['SUPER_ADMIN']}>
              <TimeSlotsPage />
            </RoleGuard>
          }
        />
        <Route
          path="/infrastructure/room-types"
          element={
            <RoleGuard roles={['SUPER_ADMIN']}>
              <RoomTypesPage />
            </RoleGuard>
          }
        />
        <Route
          path="/infrastructure/rooms"
          element={
            <RoleGuard roles={['SUPER_ADMIN']}>
              <RoomsPage />
            </RoleGuard>
          }
        />

        {/* Phase 3: Class Management & Academic Resources */}
        <Route
          path="/classes/batches"
          element={
            <RoleGuard roles={['SUPER_ADMIN', 'DEAN']}>
              <BatchesPage />
            </RoleGuard>
          }
        />
        <Route
          path="/classes/list"
          element={
            <RoleGuard roles={['SUPER_ADMIN', 'DEAN']}>
              <ClassesPage />
            </RoleGuard>
          }
        />
        <Route
          path="/resources/lecturers"
          element={
            <RoleGuard roles={['SUPER_ADMIN', 'DEAN']}>
              <LecturersPage />
            </RoleGuard>
          }
        />
        <Route
          path="/resources/courses"
          element={
            <RoleGuard roles={['SUPER_ADMIN', 'DEAN']}>
              <CoursesPage />
            </RoleGuard>
          }
        />
        <Route
          path="/availability"
          element={
            <RoleGuard roles={['SUPER_ADMIN', 'LECTURER']}>
              <LecturerAvailabilityPage />
            </RoleGuard>
          }
        />

        {/* Phase 4: Sessions & Timetable Management */}
        <Route
          path="/sessions/setup"
          element={
            <RoleGuard roles={['SUPER_ADMIN', 'DEAN']}>
              <SessionSetupPage />
            </RoleGuard>
          }
        />
        <Route
          path="/timetable"
          element={
            <RoleGuard roles={['SUPER_ADMIN', 'DEAN', 'LECTURER']}>
              <TimetableManagementPage />
            </RoleGuard>
          }
        />
        <Route
          path="/timetable/manual"
          element={
            <RoleGuard roles={['SUPER_ADMIN', 'DEAN', 'LECTURER']}>
              <TimetableManagementPage />
            </RoleGuard>
          }
        />
        <Route
          path="/timetable/editor"
          element={
            <RoleGuard roles={['SUPER_ADMIN', 'DEAN']}>
              <TimetableManagementPage />
            </RoleGuard>
          }
        />
        <Route
          path="/timetable/combined"
          element={
            <RoleGuard roles={['SUPER_ADMIN', 'DEAN']}>
              <TimetableManagementPage initialTab="combined" />
            </RoleGuard>
          }
        />

        {/* Phase 5: Generator & Conflict Center */}
        <Route
          path="/generator"
          element={
            <RoleGuard roles={['SUPER_ADMIN']}>
              <GeneratorPage />
            </RoleGuard>
          }
        />
        <Route
          path="/conflicts"
          element={
            <RoleGuard roles={['SUPER_ADMIN', 'DEAN']}>
              <ConflictCenterPage />
            </RoleGuard>
          }
        />

        {/* Phase 6: Dean Review, Published, Notifications, Settings */}
        <Route
          path="/dean-review"
          element={
            <RoleGuard roles={['SUPER_ADMIN', 'DEAN']}>
              <DeanReviewPage />
            </RoleGuard>
          }
        />
        <Route
          path="/review-history"
          element={
            <RoleGuard roles={['SUPER_ADMIN', 'DEAN']}>
              <ReviewHistoryPage />
            </RoleGuard>
          }
        />
        <Route
          path="/published"
          element={
            <RoleGuard roles={['SUPER_ADMIN', 'DEAN', 'LECTURER']}>
              <PublishedTimetablesPage />
            </RoleGuard>
          }
        />
        <Route
          path="/notifications"
          element={
            <RoleGuard roles={['SUPER_ADMIN', 'DEAN', 'LECTURER']}>
              <NotificationsPage />
            </RoleGuard>
          }
        />
        <Route
          path="/users"
          element={
            <RoleGuard roles={['SUPER_ADMIN']}>
              <UsersPage />
            </RoleGuard>
          }
        />
        <Route
          path="/profile"
          element={
            <RoleGuard roles={['SUPER_ADMIN', 'DEAN', 'LECTURER']}>
              <ProfilePage />
            </RoleGuard>
          }
        />
        <Route
          path="/settings"
          element={
            <RoleGuard roles={['SUPER_ADMIN', 'DEAN', 'LECTURER']}>
              <SettingsPage />
            </RoleGuard>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
