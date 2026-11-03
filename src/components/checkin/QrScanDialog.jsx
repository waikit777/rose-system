import React, { useCallback, useEffect, useRef, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import CheckInResult from '@/components/checkin/CheckInResult';
import { cameraErrorMessage, createFrameReader, isCheckInToken, openCheckInCamera } from '@/lib/qrScanner';
import { Camera, CameraOff, Loader2, ScanLine } from 'lucide-react';

// Coordinator / admin QR scanner.
//
// The scanned token is sent to the backend, which performs every check-in
// validation server-side — nothing is accepted on the browser's word, and the
// token format and backend logic are unchanged. The camera is used only to read
// the code, frames are decoded on the device (never stored, logged or uploaded),
// and the camera is released as soon as a code is read, the dialog closes, or the
// component unmounts.
//
// The rear camera is requested where the device has one, and the scanner works
// on every browser: the native BarcodeDetector API is used when it is available,
// with an on-device decoder taking over where it is not (iOS Safari and Chrome on
// iOS do not ship it).

const FAILED = 'Check-in could not be completed. Please contact a coordinator.';
// Two frames a second is plenty for a code held up to the camera and keeps the
// scanner light on a phone.
const FRAME_INTERVAL_MS = 200;

export default function QrScanDialog({ open, onOpenChange, onCheckedIn }) {
  const videoRef = useRef(null);
  const busyRef = useRef(false);
  // Held in a ref so the camera effect below never restarts when the parent
  // re-renders with a new callback identity.
  const onCheckedInRef = useRef(onCheckedIn);
  useEffect(() => { onCheckedInRef.current = onCheckedIn; }, [onCheckedIn]);

  const [streaming, setStreaming] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [starting, setStarting] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [needsTap, setNeedsTap] = useState(false);
  const [usingNative, setUsingNative] = useState(null);
  const [manual, setManual] = useState('');
  const [busy, setBusy] = useState(false);
  const [fromCamera, setFromCamera] = useState(false);
  const [result, setResult] = useState(null);

  const submit = useCallback(async (token, scanned) => {
    if (busyRef.current || !token) return;
    busyRef.current = true;
    setFromCamera(!!scanned);
    setBusy(true);
    setResult(null);
    // Release the camera before the request goes out: the code has been read and
    // the camera is not needed while the backend answers.
    setStreaming(false);
    let data;
    try {
      const res = await base44.functions.invoke('eventCheckIn', { action: 'scan', token });
      data = res.data || { result: 'invalid_state', message: FAILED };
    } catch {
      data = { result: 'invalid_state', message: FAILED };
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
    setResult(data);
    if (data.result === 'success' || data.result === 'already_checked_in') {
      // A recorded check-in changes the event's attendance summary. A refresh
      // that fails must not turn a successful check-in into a failure.
      try {
        await onCheckedInRef.current?.(data);
      } catch {
        // The summary keeps its last known figures.
      }
    }
  }, []);

  // Starting is always a fresh attempt, so a retry after a denial or a stalled
  // preview begins from a clean state.
  const startCamera = useCallback(() => {
    setCameraError(null);
    setNeedsTap(false);
    setStreaming(true);
    setAttempt((n) => n + 1);
  }, []);

  // Reset the panel on open and attempt the camera straight away on every
  // browser. Nothing is reported as unusable until the camera really fails.
  useEffect(() => {
    if (!open) {
      setStreaming(false);
      setStarting(false);
      return;
    }
    setResult(null);
    setManual('');
    setCameraError(null);
    setNeedsTap(false);
    setUsingNative(null);
    setStarting(false);
    busyRef.current = false;
    setBusy(false);
    setStreaming(true);
  }, [open]);

  // Camera lifecycle: one stream and one frame reader, both released on every
  // exit — a read code, a closed dialog or an unmounted component.
  useEffect(() => {
    if (!open || !streaming) return;
    let cancelled = false;
    let stream = null;
    let reader = null;
    let frame = 0;
    let lastRead = 0;

    const start = async () => {
      setStarting(true);
      try {
        stream = await openCheckInCamera();
      } catch (error) {
        if (cancelled) return;
        setStarting(false);
        setCameraError(cameraErrorMessage(error));
        setStreaming(false);
        return;
      }
      if (cancelled) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      const video = videoRef.current;
      if (!video) {
        stream.getTracks().forEach((track) => track.stop());
        setStarting(false);
        setStreaming(false);
        return;
      }

      video.srcObject = stream;
      try {
        await video.play();
      } catch {
        // Some browsers start the preview only from a direct tap, so the stream
        // is released and the Start camera button offered rather than leaving
        // the camera on with nothing on screen.
        if (cancelled) return;
        setStarting(false);
        setNeedsTap(true);
        setStreaming(false);
        return;
      }
      if (cancelled) return;

      reader = createFrameReader(video);
      setUsingNative(reader.usingNativeDetector);
      setStarting(false);
      setCameraError(null);

      const tick = async (time) => {
        if (cancelled) return;
        frame = requestAnimationFrame(tick);
        if (busyRef.current || time - lastRead < FRAME_INTERVAL_MS) return;
        lastRead = time;
        const value = await reader?.read();
        if (cancelled || !value) return;
        // Anything that is not a check-in code is ignored, so a stray QR code in
        // the room never reaches the backend.
        if (!isCheckInToken(value)) return;
        submit(value, true);
      };
      frame = requestAnimationFrame(tick);
    };

    start();

    return () => {
      cancelled = true;
      if (frame) cancelAnimationFrame(frame);
      if (reader) reader.dispose();
      const video = videoRef.current;
      if (video) video.srcObject = null;
      if (stream) stream.getTracks().forEach((track) => track.stop());
    };
  }, [open, streaming, attempt, submit]);

  const live = streaming && !cameraError && !starting;
  const boxMessage = cameraError
    || (needsTap
      ? 'Tap Start camera to begin scanning.'
      : starting
        ? 'Allow camera access to scan the attendee QR code.'
        : 'Camera is not running.');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Scan Check-in QR</DialogTitle>
          <DialogDescription>Scan a participant's event check-in QR code to record their arrival.</DialogDescription>
        </DialogHeader>

        {busy ? (
          <p className="flex items-center gap-2 py-10 text-sm text-muted-foreground" role="status">
            <Loader2 className="h-4 w-4 animate-spin" />
            {fromCamera ? 'QR detected — checking in…' : 'Checking in…'}
          </p>
        ) : result ? (
          <CheckInResult
            result={result}
            onScanNext={() => {
              setResult(null);
              setManual('');
              startCamera();
            }}
          />
        ) : (
          <>
            <div className="relative mx-auto aspect-square w-full max-w-xs overflow-hidden rounded-xl border bg-black">
              <video
                ref={videoRef}
                className={`h-full w-full object-cover ${live ? '' : 'opacity-0'}`}
                muted
                playsInline
                autoPlay
              />

              {live ? (
                <div className="absolute inset-x-0 bottom-0 space-y-0.5 bg-black/60 p-2 text-center">
                  <p className="flex items-center justify-center gap-1.5 text-xs font-medium text-white">
                    <ScanLine className="h-3.5 w-3.5" aria-hidden="true" />Scanning…
                  </p>
                  <p className="text-xs text-white/80">Hold the attendee's QR code inside the frame.</p>
                  <p className="text-xs text-white/60">
                    {usingNative ? 'Built-in QR detector' : 'On-device QR decoder'}
                  </p>
                </div>
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-50 p-6 text-center">
                  {starting
                    ? <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" aria-hidden="true" />
                    : <CameraOff className="h-6 w-6 text-muted-foreground" aria-hidden="true" />}
                  <p className="text-sm text-muted-foreground">{boxMessage}</p>
                  <Button variant="outline" size="sm" onClick={startCamera}>
                    <Camera className="mr-2 h-4 w-4" />Start camera
                  </Button>
                </div>
              )}
            </div>

            <form
              className="space-y-2 border-t pt-4"
              onSubmit={(e) => { e.preventDefault(); submit(manual.trim(), false); }}
            >
              <Label htmlFor="checkin-token" className="text-xs text-muted-foreground">
                Enter check-in code
              </Label>
              <div className="flex gap-2">
                <Input
                  id="checkin-token"
                  value={manual}
                  onChange={(e) => setManual(e.target.value)}
                  placeholder="rose_checkin_…"
                  autoComplete="off"
                  className="font-mono text-xs"
                />
                <Button type="submit" disabled={!manual.trim()}>Check in</Button>
              </div>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}