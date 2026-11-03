import React, { useMemo } from 'react';

import { createQrMatrix } from '@/lib/qrCode';

// Renders a check-in token as a QR code. The symbol is generated locally from
// the token, so nothing is sent to a third-party QR rendering service, and the
// payload holds the opaque token only — no personal data.
export default function QrCodeImage({ value, className = '' }) {
  const matrix = useMemo(() => createQrMatrix(value), [value]);
  const size = matrix.length;

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className={className}
      role="img"
      aria-label="Event check-in QR code"
      shapeRendering="crispEdges"
    >
      <rect width={size} height={size} fill="#ffffff" />
      {matrix.map((row, y) =>
        row.map((dark, x) =>
          dark ? <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="#0a0a0a" /> : null
        )
      )}
    </svg>
  );
}