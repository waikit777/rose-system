import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext';

// Route guard for the internal ROSE workspace.
//
// General residents (role "user") only have access to Events and Settings, so
// every internal page (dashboard, outreach, research, attendance) is wrapped by
// this guard and sends them to their landing page instead. The backend enforces
// the same rules independently — hiding navigation is not the only control.
export default function StaffOnlyRoute() {
  const { user } = useAuth();

  if (user?.role === 'user') {
    return <Navigate to="/events" replace />;
  }

  return <Outlet />;
}