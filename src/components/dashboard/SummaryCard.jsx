import React from 'react';
import { Card, CardContent } from '@/components/ui/card';

export default function SummaryCard({ icon: Icon, iconClass, label, value, sub }) {
  return (
    <Card className="shadow-sm">
      <CardContent className="p-5">
        <div className="flex items-center gap-3">
          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${iconClass}`}>
            <Icon className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm text-muted-foreground break-words">{label}</p>
            <p className="break-words text-2xl font-semibold leading-tight">{value}</p>
          </div>
        </div>
        {sub && <p className="mt-3 text-xs text-muted-foreground">{sub}</p>}
      </CardContent>
    </Card>
  );
}