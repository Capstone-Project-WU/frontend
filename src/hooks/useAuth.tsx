import React, { createContext, useContext, useMemo, useState } from 'react';
import {
  USER_ACCOUNTS,
  NOTIFICATIONS,
  ACADEMIC_YEARS,
  SEMESTERS,
} from '@/src/data';
import type { AppNotification, UserAccount, UserRole } from '@/src/types';

const AUTH_STORAGE_KEY = 'wu_apdo_session_user';

interface LoginResult {
  ok: boolean;
  error?: string;
}

interface AppContextValue {
  isAuthenticated: boolean;
  login: (email: string, password: string, remember?: boolean) => LoginResult;
  loginAsUser: (userId: string) => void;
  logout: () => void;
  changePassword: (currentPassword: string, newPassword: string) => LoginResult;
  setUserPassword: (userId: string, password: string) => void;
  switchToUser: (userId: string) => void;
  currentUser: UserAccount;
  allUsers: UserAccount[];
  setAllUsers: React.Dispatch<React.SetStateAction<UserAccount[]>>;
  updateCurrentUserProfile: (patch: Partial<UserAccount>) => void;
  switchRole: (role: UserRole) => void;
  notifications: AppNotification[];
  allNotifications: AppNotification[];
  unreadCount: number;
  markNotificationRead: (id: string) => void;
  toggleNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  dismissNotification: (id: string) => void;
  addNotification: (
    item: Omit<AppNotification, 'id' | 'isRead' | 'createdAt'>
  ) => void;
  currentAcademicYearId: string;
  setCurrentAcademicYearId: (id: string) => void;
  currentSemesterId: string;
  setCurrentSemesterId: (id: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function readStoredSessionUserId(): string | null {
  try {
    return (
      window.sessionStorage.getItem(AUTH_STORAGE_KEY) ??
      window.localStorage.getItem(AUTH_STORAGE_KEY)
    );
  } catch {
    return null;
  }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [allUsers, setAllUsers] = useState<UserAccount[]>(USER_ACCOUNTS);
  const storedUserId = readStoredSessionUserId();
  const initialUser = storedUserId
    ? USER_ACCOUNTS.find((u) => u.id === storedUserId)
    : undefined;

  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(
    Boolean(initialUser)
  );
  const [currentUserId, setCurrentUserId] = useState<string>(
    initialUser?.id ?? USER_ACCOUNTS[0].id
  );
  const [passwordsByUserId, setPasswordsByUserId] = useState<Record<string, string>>(
    {}
  );
  const [notifications, setNotifications] = useState<AppNotification[]>(NOTIFICATIONS);
  const [currentAcademicYearId, setCurrentAcademicYearId] = useState<string>(
    ACADEMIC_YEARS.find((y) => y.isCurrent)?.id ?? ACADEMIC_YEARS[0].id
  );
  const [currentSemesterId, setCurrentSemesterId] = useState<string>(
    SEMESTERS.find((s) => s.isCurrent)?.id ?? SEMESTERS[0].id
  );

  const currentUser = useMemo(
    () => allUsers.find((u) => u.id === currentUserId) ?? allUsers[0],
    [allUsers, currentUserId]
  );

  const persistSession = (userId: string, remember = false) => {
    try {
      window.sessionStorage.setItem(AUTH_STORAGE_KEY, userId);
      if (remember) {
        window.localStorage.setItem(AUTH_STORAGE_KEY, userId);
      } else {
        window.localStorage.removeItem(AUTH_STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota / privacy mode restrictions
    }
  };

  const login = (email: string, password: string, remember = false): LoginResult => {
    const normalizedEmail = email.trim().toLowerCase();
    const matched = allUsers.find(
      (u) => u.email.toLowerCase() === normalizedEmail
    );
    if (!matched) {
      return {
        ok: false,
        error: 'No university account found with that email address.',
      };
    }
    if (!matched.isActive) {
      return {
        ok: false,
        error: 'This account has been deactivated. Contact the APDO office.',
      };
    }
    const expectedPassword = passwordsByUserId[matched.id] ?? 'western2026';
    if (password !== expectedPassword) {
      return {
        ok: false,
        error:
          expectedPassword === 'western2026'
            ? 'Incorrect password. Use demo password "western2026" to sign in.'
            : 'Incorrect password for this account.',
      };
    }
    setCurrentUserId(matched.id);
    setIsAuthenticated(true);
    persistSession(matched.id, remember);
    return { ok: true };
  };

  const changePassword = (
    currentPassword: string,
    newPassword: string
  ): LoginResult => {
    const expected = passwordsByUserId[currentUser.id] ?? 'western2026';
    if (currentPassword !== expected) {
      return {
        ok: false,
        error: 'Current password is incorrect.',
      };
    }
    setPasswordsByUserId((prev) => ({
      ...prev,
      [currentUser.id]: newPassword,
    }));
    return { ok: true };
  };

  const loginAsUser = (userId: string) => {
    const matched = allUsers.find((u) => u.id === userId && u.isActive);
    if (!matched) return;
    setCurrentUserId(matched.id);
    setIsAuthenticated(true);
    persistSession(matched.id, false);
  };

  const logout = () => {
    setIsAuthenticated(false);
    try {
      window.sessionStorage.removeItem(AUTH_STORAGE_KEY);
      window.localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  const setUserPassword = (userId: string, password: string) => {
    setPasswordsByUserId((prev) => ({
      ...prev,
      [userId]: password,
    }));
  };

  const switchToUser = (userId: string) => {
    const matched = allUsers.find((u) => u.id === userId);
    if (matched) {
      setCurrentUserId(matched.id);
      if (isAuthenticated) {
        persistSession(matched.id, false);
      }
    }
  };

  const switchRole = (role: UserRole) => {
    const matched = allUsers.find((u) => u.role === role);
    if (matched) {
      setCurrentUserId(matched.id);
      if (isAuthenticated) {
        persistSession(matched.id, false);
      }
    }
  };

  const updateCurrentUserProfile = (patch: Partial<UserAccount>) => {
    setAllUsers((prev) =>
      prev.map((u) => (u.id === currentUser.id ? { ...u, ...patch } : u))
    );
  };

  const roleNotifications = useMemo(
    () => notifications.filter((n) => n.targetRoles.includes(currentUser.role)),
    [notifications, currentUser.role]
  );

  const unreadCount = useMemo(
    () => roleNotifications.filter((n) => !n.isRead).length,
    [roleNotifications]
  );

  const markNotificationRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
    );
  };

  const toggleNotificationRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: !n.isRead } : n))
    );
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) =>
      prev.map((n) =>
        n.targetRoles.includes(currentUser.role) ? { ...n, isRead: true } : n
      )
    );
  };

  const dismissNotification = (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  const addNotification = (
    item: Omit<AppNotification, 'id' | 'isRead' | 'createdAt'>
  ) => {
    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        isRead: false,
        createdAt: new Date().toISOString(),
        ...item,
      },
      ...prev,
    ]);
  };

  const value: AppContextValue = {
    isAuthenticated,
    login,
    loginAsUser,
    logout,
    changePassword,
    setUserPassword,
    switchToUser,
    currentUser,
    allUsers,
    setAllUsers,
    updateCurrentUserProfile,
    switchRole,
    notifications: roleNotifications,
    allNotifications: notifications,
    unreadCount,
    markNotificationRead,
    toggleNotificationRead,
    markAllNotificationsRead,
    dismissNotification,
    addNotification,
    currentAcademicYearId,
    setCurrentAcademicYearId,
    currentSemesterId,
    setCurrentSemesterId,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppContext() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useAppContext must be used inside AppProvider');
  }
  return ctx;
}
