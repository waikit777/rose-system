import React from 'react';
import { Link } from 'react-router-dom';
import Panel from '@/components/dashboard/Panel';
import { AlertCircle, AlertTriangle, ArrowRight } from 'lucide-react';

const SEVERITY = {
  high: { Icon: AlertCircle, cls: 'bg-red-50 text-red-600' },
  medium: { Icon: AlertTriangle, cls: 'bg-amber-50 text-amber-600' },
};

export default function NeedsAttention({ items = [] }) {
  return (
    <Panel title="Needs Attention">
      {items.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">Nothing needs attention right now.</p>
      ) : (
        <div className="space-y-1">
          {items.map((item) => {
            const { Icon, cls } = SEVERITY[item.severity] || SEVERITY.medium;
            return (
              <Link key={item.id} to={item.to} className="flex items-center gap-3 rounded-lg px-1 py-2 hover:bg-slate-50">
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${cls}`}>
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{item.title}</span>
                  <span className="block truncate text-xs text-muted-foreground">{item.detail}</span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              </Link>
            );
          })}
        </div>
      )}
    </Panel>
  );
}