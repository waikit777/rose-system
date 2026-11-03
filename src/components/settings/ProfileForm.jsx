import React, { useState, useEffect } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/components/ui/use-toast';
import ProfilePhoto from '@/components/settings/ProfilePhoto';
import { GENDER_OPTIONS } from '@/lib/profileOptions';
import { userDisplayName } from '@/lib/userName';
import { Loader2, Save } from 'lucide-react';

const ROLE_LABEL = {
  coordinator: 'Coordinator',
  community_leader: 'Community Leader',
  researcher: 'Researcher',
  admin: 'Administrator',
  user: 'Resident',
};

// Self-service profile form. Any authenticated role can edit ONLY their own
// display name, optional gender and profile photo; the base44_user_id is derived
// server-side from the session. Email and role are read-only here.
export default function ProfileForm() {
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();
  const [displayName, setDisplayName] = useState('');
  const [gender, setGender] = useState('');
  const [saving, setSaving] = useState(false);

  const storedName = (userDisplayName(user) || '').trim();
  const storedGender = user?.profile_gender || '';

  useEffect(() => {
    setDisplayName(storedName);
  }, [storedName]);

  useEffect(() => {
    setGender(storedGender);
  }, [storedGender]);

  const changed = displayName.trim() !== storedName || gender !== storedGender;

  const onSave = async () => {
    const trimmed = displayName.trim();
    if (!trimmed) {
      toast({ variant: 'destructive', title: 'Display name required', description: 'Please enter a display name.' });
      return;
    }
    setSaving(true);
    try {
      await base44.functions.invoke('updateMyProfile', { display_name: trimmed, gender });
      await refreshUser();
      toast({ title: 'Profile updated', description: 'Your profile has been saved.' });
    } catch (e) {
      toast({
        variant: 'destructive',
        title: 'Could not save',
        description: e?.response?.data?.error || e?.message || 'Something went wrong.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label>Profile Picture</Label>
        <ProfilePhoto />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="display-name">Display Name</Label>
        <Input
          id="display-name"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          maxLength={100}
          placeholder="Enter your display name"
          disabled={saving}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>Email</Label>
          <Input value={user?.email || '—'} readOnly disabled className="bg-muted/40" />
        </div>
        <div className="space-y-1.5">
          <Label>Current Role</Label>
          <Input value={ROLE_LABEL[user?.role] || user?.role || '—'} readOnly disabled className="bg-muted/40" />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="gender">Gender</Label>
        <Select
          value={gender || 'unspecified'}
          onValueChange={(value) => setGender(value === 'unspecified' ? '' : value)}
          disabled={saving}
        >
          <SelectTrigger id="gender" aria-label="Gender">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="unspecified">Not specified</SelectItem>
            {GENDER_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex justify-end">
        <Button onClick={onSave} disabled={saving || !changed}>
          {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
          Save Changes
        </Button>
      </div>
    </div>
  );
}