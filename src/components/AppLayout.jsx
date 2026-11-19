import React, { useEffect, useRef, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext';
import { Menu, X, LogOut, Heart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { userDisplayName, userAvatarUrl } from '@/lib/userName';
import UserAvatar from '@/components/UserAvatar';
import { roleLabel } from '@/lib/roles';
import { navSections, activeNavKey } from '@/lib/navigation';

export default function AppLayout() {
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuButtonRef = useRef(null);
  const closeButtonRef = useRef(null);
  const { pathname, hash } = useLocation();

  // Navigation scope: administrators work in the coordinator workspace. The
  // sections and the current item are resolved in one place so the sidebar,
  // the drawer and the active state always agree.
  const sections = navSections(user?.role);
  const activeKey = activeNavKey(sections, pathname, hash);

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

  const SidebarContent = (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-16 items-center gap-2.5 border-b border-border px-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-600 text-white">
          <Heart className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="min-w-0 leading-tight">
          <div className="font-semibold tracking-tight">ROSE</div>
          <div className="text-[11px] text-muted-foreground">Outreach &amp; Demand Planning</div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-3" aria-label="Main navigation">
        {sections.map((section, index) => (
          <div key={section.title} className={index === 0 ? '' : 'mt-1'}>
            <h2 className={`px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 ${index === 0 ? 'pt-0' : 'pt-3'}`}>
              {section.title}
            </h2>
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = item.icon;
                const active = item.key === activeKey;
                return (
                  <li key={item.key}>
                    <Link
                      to={item.hash ? `${item.path}#${item.hash}` : item.path}
                      onClick={() => { if (mobileOpen) setMobileOpen(false); }}
                      aria-current={active ? 'page' : undefined}
                      className={`relative flex items-start gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-1 ${
                        active
                          ? 'bg-rose-600 font-medium text-white shadow-sm'
                          : 'text-slate-600 hover:bg-rose-50 hover:text-rose-700'
                      }`}
                    >
                      {/* Current page is marked by a bar and a weight change as
                          well as colour, so it does not rely on colour alone. */}
                      {active && (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-white"
                        />
                      )}
                      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="min-w-0 break-words text-left leading-5">{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-border p-3">
        <Link
          to="/settings"
          onClick={() => { if (mobileOpen) setMobileOpen(false); }}
          aria-current={activeKey === 'settings' ? 'page' : undefined}
          className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-1"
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