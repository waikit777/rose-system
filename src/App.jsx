import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import ScrollToTop from './components/ScrollToTop';
import ProtectedRoute from '@/components/ProtectedRoute';
import AppLayout from '@/components/AppLayout';
import StaffOnlyRoute from '@/components/StaffOnlyRoute';
import Login from '@/pages/Login';
import Register from '@/pages/Register';
import ForgotPassword from '@/pages/ForgotPassword';
import ResetPassword from '@/pages/ResetPassword';
import Dashboard from '@/pages/Dashboard';
import Events from '@/pages/Events';
import EventDetail from '@/pages/EventDetail';
import OutreachTasks from '@/pages/OutreachTasks';
import OutreachReports from '@/pages/OutreachReports';
import Estimates from '@/pages/Estimates';
import InterestRecords from '@/pages/InterestRecords';
import Decisions from '@/pages/Decisions';
import Attendance from '@/pages/Attendance';
import AggregateResults from '@/pages/AggregateResults';
import Settings from '@/pages/Settings';

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError } = useAuth();

  // Show loading spinner while checking app public settings or auth
  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  // A registered-but-not-approved user sees the dedicated error screen app-wide.
  // Auth-required (expired/missing token) is handled per-route by ProtectedRoute,
  // so the public auth pages (/login, /register, /forgot-password, /reset-password)
  // stay directly reachable instead of being short-circuited.
  if (authError && authError.type === 'user_not_registered') {
    return <UserNotRegisteredError />;
  }

  // Render the main app
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route element={<ProtectedRoute unauthenticatedElement={<Navigate to="/login" replace />} />}>
        <Route element={<AppLayout />}>
          {/* Internal ROSE workspace — general residents (role "user") are redirected to /events. */}
          <Route element={<StaffOnlyRoute />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/tasks" element={<OutreachTasks />} />
            <Route path="/reports" element={<OutreachReports />} />
            <Route path="/interest" element={<InterestRecords />} />
            <Route path="/demand" element={<Estimates />} />
            <Route path="/decisions" element={<Decisions />} />
            <Route path="/attendance" element={<Attendance />} />
            <Route path="/aggregate" element={<AggregateResults />} />
          </Route>
          {/* Available to residents as well. */}
          <Route path="/events" element={<Events />} />
          <Route path="/events/:id" element={<EventDetail />} />
          <Route path="/settings" element={<Settings />} />
        </Route>
      </Route>
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};


function App() {

  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <ScrollToTop />
          <AuthenticatedApp />
        </Router>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App