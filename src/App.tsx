import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useAppSelector } from './app/hooks';
import RequireRole, { FullPageSpinner } from './features/auth/RequireRole';
import { useAuthListener } from './features/auth/authService';
import { homeForRole, selectAuth, selectCurrentRole } from './features/auth/authSlice';
import LoginPage from './pages/LoginPage';
import AdminPage from './pages/admin/AdminPage';
import WorkspacePage from './pages/workspace/WorkspacePage';

function FallbackRedirect() {
  const { initialized } = useAppSelector(selectAuth);
  const role = useAppSelector(selectCurrentRole);
  if (!initialized) return <FullPageSpinner />;
  return <Navigate to={homeForRole(role)} replace />;
}

/** Strict 3-route architecture: /login, /workspace, /admin. Everything else redirects cleanly. */
export default function App() {
  useAuthListener();

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/workspace"
          element={
            <RequireRole role="user">
              <WorkspacePage />
            </RequireRole>
          }
        />
        <Route
          path="/admin"
          element={
            <RequireRole role="admin">
              <AdminPage />
            </RequireRole>
          }
        />
        <Route path="*" element={<FallbackRedirect />} />
      </Routes>
    </BrowserRouter>
  );
}
