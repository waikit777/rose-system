import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext';
import PageShell from '@/components/PageShell';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import ProfileForm from '@/components/settings/ProfileForm';
import UserManagement from '@/components/settings/UserManagement';
import { LogOut, UserCircle, Shield, Bell, KeyRound, Users } from 'lucide-react';

function Section({ icon: Icon, title, children, className, id }) {
  return (
    <Card id={id} className={`scroll-mt-20 shadow-sm ${className || ''}`}>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base"><Icon className="h-4 w-4" />{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">{children}</CardContent>
    </Card>
  );
}

export default function Settings() {
  const { user, logout } = useAuth();
  const isAdmin = user?.role === 'admin';

  return (
    <PageShell title="Settings" description="Manage your account and security preferences.">
      <div className="grid gap-4 lg:grid-cols-2">
        <Section icon={UserCircle} title="Profile">
          <ProfileForm />
        </Section>

        {isAdmin && (
          <Section id="user-management" icon={Users} title="User Management" className="lg:col-span-2">
            <UserManagement />
          </Section>
        )}

        <Section icon={Bell} title="Notifications">
          <p className="text-muted-foreground">No notification preferences are available yet.</p>
        </Section>

        <Section icon={Shield} title="Security">
          <p className="text-muted-foreground">Basic account and session options. Sign out of shared devices when you are done.</p>
          <div className="flex flex-wrap gap-2 pt-1">
            <Button variant="outline" onClick={() => logout()}><LogOut className="mr-2 h-4 w-4" />Sign out</Button>
            <Button variant="outline" asChild>
              <Link to="/forgot-password"><KeyRound className="mr-2 h-4 w-4" />Reset password</Link>
            </Button>
          </div>
        </Section>
      </div>
    </PageShell>
  );
}