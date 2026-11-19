import React, { useEffect, useRef, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext';
import {
  Menu, X, LayoutDashboard, CalendarDays, ClipboardList, FileText,
  ThumbsUp, Gauge, Flag, Users, BarChart3, Settings as SettingsIcon, LogOut, Heart,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { userDisplayName, userAvatarUrl } from '@/lib/userName';
import UserAvatar from '@/components/UserAvatar';
import { accessRole, roleLabel } from '@/lib/roles';

const NAV = [
  { label: 'Dashboard', path: '/', icon: LayoutDashboard, roles: ['coordinator', 'community_leader', 'researcher'] },
  { label: 'Events', path: '/events', icon: CalendarDays, roles: ['coordinator', 'user'] },
  { label: 'Outreach Tasks', path: '/tasks', icon: ClipboardList, roles: ['coordinator', 'community_leader'] },
  { label: 'Outreach Reports', path: '/reports', icon: FileText, roles: ['coordinator', 'community_leader'] },
  { label: 'Interest Records', path: '/interest', icon: ThumbsUp, roles: ['coordinator', 'community_leader'] },
  { label: 'Estimates', path: '/demand', icon: Gauge, roles: ['coordinator'] },
  { label: 'Decisions', path: '/decisions', icon: Flag, roles: ['coordinator', 'community_leader'] },
  { label: 'Attendance', path: '/attendance', icon: Users, roles: ['coordinator'] },
  { label: 'Research Summary', path: '/aggregate', icon: BarChart3, roles: ['coordinator', 'community_leader', 'researcher'] },
  { label: 'Settings', path: '/settings', icon: SettingsIcon, roles: ['coordinator', 'community_leader', 'researcher', 'user'] },
];

export default function AppLayout() {
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuButtonRef = useRef(null);
  const closeButtonRef = useRef(null);
  const location = useLocation();
  // Navigation scope: administrators work in the coordinator workspace.
  const navRole = accessRole(user?.role) || 'researcher';
  const items = NAV.filter((n) => n.roles.includes(navRole));

  // Mobile drawer behaviour: Escape closes it, the page behind it does not
  // scroll, focus moves into the drawer, and returns to the menu button on close.
  useEffect(() => {
    if (!mobileOpen) return undefined;
    const onKeyDown = (e) => { if (e.key === 'Escape') setMobileOpen(false); };
    document.addEventListener('keydown', onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileOpen]);

  const closeMobile = () => {
    setMobileOpen(false);
    menuButtonRef.current?.focus();
  };

  const isActive = (item) => {
    if (location.pathname !== item.path) return false;
    if (item.hash) return location.hash === `#${item.hash}`;
    return true;
  };

  const SidebarContent = (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-16 items-center gap-2.5 border-b border-border px-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-600 text-white">
          <Heart className="h-5 w-5" />
        </div>
        <div className="leading-tight">
          <div className="font-semibold tracking-tight">ROSE</div>
          <div className="text-[11px] text-muted-foreground">Outreach &amp; Demand Planning</div>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Main navigation">
        {items.map((item) => {
          const Icon = item.icon;
          const active = isActive(item);
          return (
            <Link
              key={item.label}
              to={item.hash ? `${item.path}#${item.hash}` : item.path}
              onClick={() => { if (mobileOpen) setMobileOpen(false); }}
              aria-current={active ? 'page' : undefined}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-1 ${
                active
                  ? 'bg-rose-600 font-medium text-white shadow-sm'
                  : 'text-slate-600 hover:bg-rose-50 hover:text-rose-700'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-border p-3">
        <Link
          to="/settings"
          onClick={() => { if (mobileOpen) setMobileOpen(false); }}
          className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-muted"
        >
          <UserAvatar name={userDisplayName(user)} url={userAvatarUrl(user)} className="h-9 w-9 text-xs" />
          <div className="min-w-0 flex-1 leading-tight">
            <div className="truncate text-sm font-medium">{userDisplayName(user)}</div>
            <div className="text-[11px] text-muted-foreground">{roleLabel(user?.role)}</div>
          </div>
        </Link>
        <Button variant="ghost" className="mt-1 w-full justify-start text-muted-foreground" onClick={() => logout()}>
          <LogOut className="mr-2 h-4 w-4" aria-hidden="true" />Sign out
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-muted/30">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
      >
        Skip to main content
      </a>

      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col border-r border-border bg-white md:flex">
        {SidebarContent}
      </aside>

      <div className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border bg-white px-2 md:hidden">
        <button
          ref={menuButtonRef}
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Open navigation menu"
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav"
          className="flex h-11 w-11 items-center justify-center rounded-md text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-rose-600 text-white">
            <Heart className="h-4 w-4" aria-hidden="true" />
          </div>
          <span className="font-semibold">ROSE</span>
        </div>
      </div>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <button
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            onClick={closeMobile}
            className="absolute inset-0 h-full w-full cursor-default bg-black/40"
          />
          <aside
            id="mobile-nav"
            role="dialog"
            aria-modal="true"
            aria-label="Main navigation"
            className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-white shadow-xl"
          >
            <button
              ref={closeButtonRef}
              type="button"
              onClick={closeMobile}
              aria-label="Close navigation menu"
              className="absolute right-2 top-2 z-10 flex h-10 w-10 items-center justify-center rounded-md text-muted-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
            {SidebarContent}
          </aside>
        </div>
      )}

      <main id="main-content" tabIndex={-1} className="md:pl-64">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}