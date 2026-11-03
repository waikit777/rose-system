import React from 'react';
import { Image } from '@/components/ui/image';
import { cn } from '@/lib/utils';

// Circular avatar: the uploaded profile photo when there is one, otherwise the
// generated initial. Pass the size through className (e.g. "h-9 w-9").
export default function UserAvatar({ name, url, className }) {
  const initial = (name || '?').trim().charAt(0).toUpperCase() || '?';

  return (
    <span
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-rose-100 font-medium uppercase text-rose-700',
        className,
      )}
    >
      {url ? (
        <Image
          src={url}
          alt={name ? `${name} profile photo` : 'Profile photo'}
          fittingType="fill"
          className="h-full w-full object-cover"
        />
      ) : (
        <span aria-hidden="true">{initial}</span>
      )}
    </span>
  );
}