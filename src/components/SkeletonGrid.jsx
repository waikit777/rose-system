import React from 'react';

// Loading placeholder that keeps the page roughly the shape of its content, so
// nothing jumps when the data arrives and no empty state flashes first.
export default function SkeletonGrid({
  count = 4,
  height = 'h-40',
  className = 'grid gap-4 sm:grid-cols-2 xl:grid-cols-3',
  label = 'Loading',
}) {
  return (
    <div className={className} role="status" aria-busy="true">
      <span className="sr-only">{label}</span>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className={`${height} animate-pulse rounded-xl border bg-white`} aria-hidden="true" />
      ))}
    </div>
  );
}