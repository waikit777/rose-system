import React from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { Image } from '@/components/ui/image';
import { cn } from '@/lib/utils';

// Event cover picture with a neutral placeholder when the event has none.
// The picture is only a reference (URL) stored on the event record, so this
// component never receives image bytes.
export default function EventCover({ event, className = 'h-40', placeholderLabel, iconClassName = 'h-7 w-7' }) {
  const url = event?.event_image_url;
  const label = placeholderLabel ?? event?.event_category ?? 'Community event';

  return (
    <div className={cn('relative w-full overflow-hidden bg-slate-100', className)}>
      {url ? (
        <Image
          src={url}
          alt={event?.title ? `${event.title} — event picture` : 'Event picture'}
          fittingType="fill"
          loading="lazy"
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-rose-50 via-slate-50 to-slate-100 text-slate-400">
          <ImageIcon className={iconClassName} aria-hidden="true" />
          <span className="px-3 text-center text-xs font-medium">{label}</span>
        </div>
      )}
    </div>
  );
}