import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute, GuestRoute } from './components/ProtectedRoute';
import AppLayout from './components/AppLayout';
import { WorkspaceProvider } from './context/WorkspaceContext';
import { PageLoader } from './components/ui';
import Landing from './pages/Landing';
import AuthPage from './pages/AuthPage';
import PasswordResetPage from './pages/PasswordResetPage';
import NotFound from './pages/NotFound';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const Projects = lazy(() => import('./pages/Projects'));
const TeamChat = lazy(() => import('./pages/TeamChat'));
const ProjectDetails = lazy(() => import('./pages/ProjectDetails'));
const Tasks = lazy(() => import('./pages/Tasks'));
const Board = lazy(() => import('./pages/Board'));
const Calendar = lazy(() => import('./pages/Calendar'));
const Analytics = lazy(() => import('./pages/Analytics'));
const ActivityLog = lazy(() => import('./pages/ActivityLog'));
const Members = lazy(() => import('./pages/TeamManagement'));
const Profile = lazy(() => import('./pages/Settings'));

const App = () => (
  <Suspense fallback={<PageLoader />}>
    <Routes>
      <Route path="/" element={<GuestRoute><Landing /></GuestRoute>} />
      <Route path="/login" element={<GuestRoute><AuthPage mode="login" /></GuestRoute>} />
      <Route path="/register" element={<GuestRoute><AuthPage mode="register" /></GuestRoute>} />
      <Route path="/forgot-password" element={<GuestRoute><PasswordResetPage /></GuestRoute>} />
      <Route path="/reset-password/:token" element={<PasswordResetPage mode="reset" />} />

      <Route
        element={
          <ProtectedRoute>
            <WorkspaceProvider>
              <AppLayout />
            </WorkspaceProvider>
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/projects" element={<Projects />} />
        <Route path="/chat" element={<TeamChat />} />
        <Route path="/projects/:projectId" element={<ProjectDetails />} />
        <Route path="/tasks" element={<Tasks />} />
        <Route path="/board" element={<ProtectedRoute roles={['admin', 'manager']}><Board /></ProtectedRoute>} />
        <Route path="/calendar" element={<Calendar />} />
        <Route path="/analytics" element={<ProtectedRoute roles={['admin', 'manager']}><Analytics /></ProtectedRoute>} />
        <Route path="/activity" element={<ActivityLog />} />
        <Route path="/members" element={<ProtectedRoute roles={['admin', 'manager']}><Members /></ProtectedRoute>} />
        <Route path="/team" element={<Navigate to="/members" replace />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/settings" element={<Navigate to="/profile" replace />} />
        {/* old paths */}
        <Route path="/kanban" element={<Navigate to="/board" replace />} />
        <Route path="/calendar-view" element={<Navigate to="/calendar" replace />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  </Suspense>
);

export default App;
