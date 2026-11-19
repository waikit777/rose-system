// Single source of truth for the application's information architecture.
//
// Every sidebar entry is defined once here: its label (also used by the page
// title so the two can never drift apart), its route, its icon, and the access
// role that may see it. Grouping is data, not markup, so the sidebar stays
// readable as modules are added.
//
// This file only decides what navigation is *shown*. Route access is still
// enforced by ProtectedRoute / StaffOnlyRoute and, independently, by the
// backend and Supabase RLS. Hiding an entry is never a security control.
import {
  LayoutDashboard,
  CalendarDays,
  Users,
  ClipboardList,
  FileText,
  ThumbsUp,
  Gauge,
  Flag,
  BarChart3,
  Settings as SettingsIcon,
  UserCog,
} from 'lucide-react';
import { accessRole } from '@/lib/roles';

export const NAV_ITEMS = {
  dashboard: {
    key: 'dashboard',
    label: 'Dashboard',
    path: '/',
    icon: LayoutDashboard,
    exact: true,
    roles: ['coordinator', 'community_leader', 'researcher'],
  },
  events: {
    key: 'events',
    label: 'Events',
    path: '/events',
    icon: CalendarDays,
    roles: ['coordinator', 'user'],
  },
  attendance: {
    key: 'attendance',
    label: 'Attendance',
    path: '/attendance',
    icon: Users,
    roles: ['coordinator'],
  },
  tasks: {
    key: 'tasks',
    label: 'Outreach Tasks',
    path: '/tasks',
    icon: ClipboardList,
    roles: ['coordinator', 'community_leader'],
  },
  reports: {
    key: 'reports',
    label: 'Outreach Reports',
    path: '/reports',
    icon: FileText,
    roles: ['coordinator', 'community_leader'],
  },
  interest: {
    key: 'interest',
    label: 'Interest Records',
    path: '/interest',
    icon: ThumbsUp,
    roles: ['coordinator', 'community_leader'],
  },
  estimates: {
    key: 'estimates',
    label: 'Estimates',
    path: '/demand',
    icon: Gauge,
    roles: ['coordinator'],
  },
  decisions: {
    key: 'decisions',
    label: 'Decisions',
    path: '/decisions',
    icon: Flag,
    roles: ['coordinator', 'community_leader'],
  },
  research: {
    key: 'research',
    label: 'Research Summary',
    path: '/aggregate',
    icon: BarChart3,
    roles: ['coordinator', 'community_leader', 'researcher'],
  },
  settings: {
    key: 'settings',
    label: 'Settings',
    path: '/settings',
    icon: SettingsIcon,
    roles: ['coordinator', 'community_leader', 'researcher', 'user'],
  },
  // User Management lives inside Settings. It is a separate entry for
  // administrators only, and links to its section of that page.
  users: {
    key: 'users',
    label: 'User Management',
    path: '/settings',
    hash: 'user-management',
    icon: UserCog,
    roles: ['coordinator'],
    adminOnly: true,
  },
};

// Sections are declared per access role so each role sees a short, purposeful
// menu instead of the whole system. An empty section is never rendered.
const SECTIONS_BY_ROLE = {
  coordinator: [
    { title: 'Overview', items: ['dashboard'] },
    { title: 'Event Operations', items: ['events', 'attendance'] },
    { title: 'Outreach & Demand', items: ['tasks', 'reports', 'interest'] },
    { title: 'Planning & Decisions', items: ['estimates', 'decisions'] },
    { title: 'Analysis', items: ['research'] },
    { title: 'Administration', items: ['settings', 'users'] },
  ],
  community_leader: [
    { title: 'Overview', items: ['dashboard'] },
    { title: 'Outreach & Demand', items: ['tasks', 'reports', 'interest'] },
    { title: 'Planning & Decisions', items: ['decisions'] },
    { title: 'Analysis', items: ['research'] },
    { title: 'Administration', items: ['settings'] },
  ],
  researcher: [
    { title: 'Overview', items: ['dashboard'] },
    { title: 'Analysis', items: ['research'] },
    { title: 'Administration', items: ['settings'] },
  ],
  user: [
    { title: 'Community', items: ['events'] },
    { title: 'Account', items: ['settings'] },
  ],
};

/**
 * The grouped navigation for a role, with unauthorised entries removed.
 * @param {string} role the authenticated Base44 role
 * @returns {{title: string, items: object[]}[]}
 */
export function navSections(role) {
  const access = accessRole(role);
  if (!access) return [];
  const isAdmin = role === 'admin';
  const sections = SECTIONS_BY_ROLE[access] || [];

  return sections
    .map((section) => ({
      title: section.title,
      items: section.items
        .map((key) => NAV_ITEMS[key])
        .filter((item) => item && item.roles.includes(access) && (!item.adminOnly || isAdmin)),
    }))
    .filter((section) => section.items.length > 0);
}

// A top-level area stays active for its own detail routes, so /events/123 keeps
// the Events entry highlighted. The dashboard ("/") matches exactly.
const pathMatches = (item, pathname) =>
  item.exact
    ? pathname === item.path
    : pathname === item.path || pathname.startsWith(`${item.path}/`);

/**
 * The key of the entry to mark as current, or null when the page is not part
 * of the navigation (for example a not-found page).
 */
export function activeNavKey(sections, pathname, hash) {
  const items = sections.flatMap((section) => section.items);
  const matching = items.filter((item) => pathMatches(item, pathname));
  // A section link inside a page (User Management inside Settings) wins only
  // when it is the one being viewed.
  const targeted = matching.find((item) => item.hash && hash === `#${item.hash}`);
  if (targeted) return targeted.key;
  const plain = matching.find((item) => !item.hash);
  return plain ? plain.key : null;
}