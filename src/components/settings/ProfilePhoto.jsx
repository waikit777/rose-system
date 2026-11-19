import React, { useRef, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import UserAvatar from '@/components/UserAvatar';
import ConfirmDialog from '@/components/ConfirmDialog';
import { userAvatarUrl, userDisplayName } from '@/lib/userName';
import { friendlyError } from '@/lib/formErrors';
import { Loader2, Trash2, Upload } from 'lucide-react';

// The image types and size ROSE accepts for a profile photo. Only the uploaded
// file reference is saved to the profile — the server re-validates that the
// reference is an image on ROSE storage.
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_MB = 5;
const MAX_BYTES = MAX_MB * 1024 * 1024;

// Upload, replace or remove the signed-in user's profile photo. The identity is
// always the authenticated session, so this can only ever change the caller's
// own photo.
export default function ProfilePhoto() {
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(null);
  const [confirmRemove, setConfirmRemove] = useState(false);

  const currentUrl = preview || userAvatarUrl(user);
  const name = userDisplayName(user);

  const onFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = ''; // allows picking the same file again after a replace
    if (!file) return;

    if (!ACCEPTED_TYPES.includes(file.type)) {
      toast({ variant: 'destructive', title: 'Unsupported file', description: 'Choose a JPEG, PNG or WebP image.' });
      return;
    }
    if (file.size > MAX_BYTES) {
      toast({ variant: 'destructive', title: 'Photo too large', description: `Choose an image smaller than ${MAX_MB} MB.` });
      return;
    }

    // Show the chosen photo straight away, before the upload finishes.
    const localPreview = URL.createObjectURL(file);
    setPreview(localPreview);
    setBusy(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadPublicFile({ file });
      if (!file_url) throw new Error('The photo could not be uploaded.');
      await base44.functions.invoke('updateMyProfile', { avatar_url: file_url });
      await refreshUser();
      toast({ title: 'Photo updated', description: 'Your profile photo has been saved.' });
    } catch (e) {
      toast({
        variant: 'destructive',
        title: 'Could not save photo',
        description: friendlyError(e, 'The photo could not be saved. Please try again.'),
      });
    } finally {
      setPreview(null);
      URL.revokeObjectURL(localPreview);
      setBusy(false);
    }
  };

  const onRemove = async () => {
    setBusy(true);
    try {
      await base44.functions.invoke('updateMyProfile', { avatar_url: null });
      await refreshUser();
      toast({ title: 'Photo removed', description: 'Your profile shows the default initial again.' });
    } catch (e) {
      toast({
        variant: 'destructive',
        title: 'Could not remove photo',
        description: friendlyError(e, 'The photo could not be removed. Please try again.'),
      });
    } finally {
      setBusy(false);
      setConfirmRemove(false);
    }
  };

  return (
    <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-center sm:gap-4">
      <UserAvatar name={name} url={currentUrl} className="h-20 w-20 text-2xl" />

      <div className="flex flex-col items-center gap-2 sm:items-start">
        <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
          <Button type="button" variant="outline" size="sm" onClick={() => inputRef.current?.click()} disabled={busy}>
            {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
            {currentUrl ? 'Replace Photo' : 'Upload Photo'}
          </Button>
          {userAvatarUrl(user) && (
            <Button type="button" variant="ghost" size="sm" className="text-muted-foreground" onClick={() => setConfirmRemove(true)} disabled={busy}>
              <Trash2 className="mr-2 h-4 w-4" />Remove Photo
            </Button>
          )}
        </div>
        <p className="text-xs text-muted-foreground">JPEG, PNG or WebP, up to {MAX_MB} MB.</p>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={onFile}
        className="hidden"
        aria-label="Choose a profile photo"
      />

      <ConfirmDialog
        open={confirmRemove}
        onOpenChange={setConfirmRemove}
        title="Remove your profile photo?"
        description="Your profile will show your initial again. You can upload a new photo at any time."
        confirmLabel="Remove Photo"
        busyLabel="Removing..."
        busy={busy}
        onConfirm={onRemove}
      />
    </div>
  );
}