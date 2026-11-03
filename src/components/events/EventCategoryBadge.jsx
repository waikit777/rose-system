import React from 'react';
import { Tag } from 'lucide-react';
import { NO_CATEGORY_LABEL } from '@/lib/eventCategories';

// Compact "Category: X" metadata badge used on event cards and headers.
export default function EventCategoryBadge({ category }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-rose-100 bg-rose-50 px-1.5 py-0.5 text-[11px] font-medium text-rose-700">
      <Tag className="h-3 w-3 shrink-0" />
      <span className="whitespace-nowrap">Category: {category || NO_CATEGORY_LABEL}</span>
    </span>
  );
}