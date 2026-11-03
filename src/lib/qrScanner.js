// Cross-browser QR reading for the check-in scanner.
//
// Decoding happens entirely in the browser: the camera stream never leaves the
// device, frames are never uploaded and never logged, and only the decoded token
// string is handed back to the caller. Where the browser provides the native
// BarcodeDetector API that path is used — it is faster and lighter on battery.
// Everywhere else (notably iOS Safari and Chrome on iOS, which do not ship it)
// frames are drawn to a canvas and decoded locally with the bundled jsQR decoder.
//
// The token format itself is untouched: this module only reads the code and
// recognises the same prefix the backend validates.

import jsQR from 'jsqr';

// Mirrors the backend's token prefix. Anything that is not a check-in code is
// ignored by the scanner instead of being sent for validation.
export const CHECK_IN_TOKEN_PREFIX = 'rose_checkin_';

export const isCheckInToken = (value) =>
  typeof value === 'string' && value.trim().startsWith(CHECK_IN_TOKEN_PREFIX);

export const hasNativeDetector = () =>
  typeof window !== 'undefined' && typeof window.BarcodeDetector === 'function';

// Opens the camera, preferring the rear-facing one.
export async function openCheckInCamera() {
  const media = typeof navigator !== 'undefined' ? navigator.mediaDevices : null;
  if (!media || typeof media.getUserMedia !== 'function') {
    const error = new Error('Camera access is not available in this browser.');
    error.name = 'UnsupportedCameraError';
    throw error;
  }
  // `ideal` rather than a hard requirement, so a device with no rear camera (or
  // a browser that cannot report one) still gets whatever camera it has instead
  // of an OverconstrainedError.
  try {
    return await media.getUserMedia({ video: { facingMode: { ideal: 'environment' } } });
  } catch (error) {
    if (error?.name === 'OverconstrainedError') {
      return await media.getUserMedia({ video: true });
    }
    throw error;
  }
}

// A message the person at the desk can act on, plus a reminder that the manual
// code remains available.
export function cameraErrorMessage(error) {
  switch (error?.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'Camera permission denied. Allow camera access for this site, or enter the check-in code manually.';
    case 'NotFoundError':
    case 'DevicesNotFoundError':
      return 'No camera is available on this device — enter the check-in code manually.';
    case 'NotReadableError':
    case 'TrackStartError':
      return 'The camera is not available right now — close anything else using it, then try again, or enter the check-in code manually.';
    case 'UnsupportedCameraError':
      return 'Camera access is not available in this browser — enter the check-in code manually.';
    default:
      return 'Camera unavailable — enter the check-in code manually.';
  }
}

// Reads QR codes from a playing <video> element. Each call decodes at most one
// frame and returns its code text, or null when the frame holds none.
export function createFrameReader(video) {
  let detector = null;
  if (hasNativeDetector()) {
    try {
      detector = new window.BarcodeDetector({ formats: ['qr_code'] });
    } catch {
      detector = null;
    }
  }

  const canvas = detector ? null : document.createElement('canvas');
  const context = canvas ? canvas.getContext('2d', { willReadFrequently: true }) : null;

  return {
    usingNativeDetector: !!detector,

    async read() {
      if (!video || video.readyState < 2 || !video.videoWidth) return null;

      if (detector) {
        try {
          const codes = await detector.detect(video);
          const value = codes && codes[0] && codes[0].rawValue;
          return value || null;
        } catch {
          return null; // an unreadable frame is simply skipped
        }
      }

      try {
        // Decode a modest, aspect-correct copy of the frame: enough resolution to
        // read a phone screen, small enough to stay smooth on a phone.
        const width = Math.min(video.videoWidth, 640);
        const height = Math.round((video.videoHeight * width) / video.videoWidth);
        canvas.width = width;
        canvas.height = height;
        context.drawImage(video, 0, 0, width, height);
        const image = context.getImageData(0, 0, width, height);
        const code = jsQR(image.data, image.width, image.height, { inversionAttempts: 'dontInvert' });
        return code?.data || null;
      } catch {
        return null;
      }
    },

    dispose() {
      detector = null;
      if (canvas) {
        canvas.width = 0;
        canvas.height = 0;
      }
    },
  };
}