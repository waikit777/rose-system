import React from 'react';
import Breadcrumbs from '@/components/Breadcrumbs';

// Shared page header: optional breadcrumb trail, title, one-line purpose and
// the page's primary/secondary actions, followed by the page content.
export default function PageShell({ title, description, actions, breadcrumbs, children }) {
  return (
    <div className="space-y-6">
      <div>
        {breadcrumbs && breadcrumbs.length > 0 && <Breadcrumbs items={breadcrumbs} />}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h1 className="break-words text-xl font-semibold tracking-tight sm:text-2xl">{title}</h1>
            {description && <p className="mt-1 max-w-2xl break-words text-sm text-muted-foreground">{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2 sm:justify-end">{actions}</div>}
        </div>
      </div>
      {children}
    </div>
  );
}