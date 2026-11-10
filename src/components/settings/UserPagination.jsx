import React from 'react';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight } from 'lucide-react';

// Result count plus Previous / Next paging for the user table.
export default function UserPagination({ total, from, to, page, pageCount, onPrev, onNext }) {
  return (
    <div className="flex flex-col gap-2 border-t pt-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-xs text-muted-foreground">Showing {from}–{to} of {total} users</p>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" onClick={onPrev} disabled={page <= 1} aria-label="Previous page">
          <ChevronLeft className="mr-1 h-4 w-4" />Previous
        </Button>
        <span className="px-1 text-xs text-muted-foreground">Page {page} of {pageCount}</span>
        <Button variant="outline" size="sm" onClick={onNext} disabled={page >= pageCount} aria-label="Next page">
          Next<ChevronRight className="ml-1 h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}