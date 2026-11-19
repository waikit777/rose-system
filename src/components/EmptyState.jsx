import React from 'react';
import { Inbox } from 'lucide-react';

// Standard empty state: what is missing, why, and (where the role allows it) the
// next useful action. `bare` drops the card shell for use inside an existing card.
export default function EmptyState({ icon: Icon = Inbox, title, description, action, bare = false, className = '' }) {
  return (
    <div className={`flex flex-col items-center justify-center px-5 text-center ${bare ? 'rounded-lg border border-dashed py-10' : 'rounded-xl border bg-card py-14 shadow-sm'} ${className}`}>
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600" aria-hidden="true">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="mt-4 text-base font-medium break-words">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>}
      {action && <div className="mt-4 flex flex-wrap items-center justify-center gap-2">{action}</div>}
    </div>
  );
}