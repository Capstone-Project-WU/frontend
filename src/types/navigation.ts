import type { LucideIcon } from 'lucide-react';
import type { UserRole } from './index';

export interface NavSubItem {
  id: string;
  label: string;
  path: string;
  roles: UserRole[];
  phase: number;
}

export interface NavItem {
  id: string;
  label: string;
  icon: LucideIcon;
  path?: string;
  roles: UserRole[];
  phase: number;
  children?: NavSubItem[];
}
