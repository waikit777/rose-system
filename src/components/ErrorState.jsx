import React from 'react';
import { Button } from '@/components/ui/button';
import { AlertTriangle, ShieldAlert, RefreshCw } from 'lucide-react';

// Recoverable load failure. A permission refusal is worded differently from a
// temporary failure and offers no pointless retry. Never shows raw error text.
export default function ErrorState({ title, description, permission = false, onRetry, bare = false }) {
  const Icon = permission ? ShieldAlert : AlertTriangle;
  return (
    <div
      role="alert"
      className={`flex flex-col items-center justify-center px-5 text-center ${bare ? 'rounded-lg border border-dashed py-10' : 'rounded-xl border bg-card py-14 shadow-sm'}`}
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600" aria-hidden="true">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="mt-4 text-base font-medium break-words">
        {title || (permission ? 'You do not have permission to view this information.' : "We couldn't load this information.")}
      </h3>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">
        {description || (permission ? 'Contact a coordinator or administrator if you need access.' : 'Please check your connection and try again.')}
      </p>
      {onRetry && !permission && (
        <Button variant="outline" className="mt-4" onClick={onRetry}>
          <RefreshCw className="mr-2 h-4 w-4" aria-hidden="true" />Retry
        </Button>
      )}
    </div>
  );
}