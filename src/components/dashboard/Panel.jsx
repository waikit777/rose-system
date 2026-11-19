import React from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { ArrowRight } from 'lucide-react';

export default function Panel({ title, to, linkLabel, children, empty }) {
  return (
    <Card className="shadow-sm">
      <div className="flex items-center justify-between p-6 pb-3">
        <h3 className="text-sm font-semibold">{title}</h3>
        {to && (
          <Link to={to} className="inline-flex items-center gap-1 rounded px-1 py-1 text-xs text-rose-600 hover:text-rose-700">
            {linkLabel || 'View all'}<ArrowRight className="h-3 w-3" aria-hidden="true" />
          </Link>
        )}
      </div>
      <CardContent className="px-6 pb-6 pt-0">
        {empty ? (
          <p className="py-6 text-center text-sm text-muted-foreground">No items yet.</p>
        ) : children}
      </CardContent>
    </Card>
  );
}