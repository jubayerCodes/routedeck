import { Box, CircularProgress, Stack, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAppSelector } from '../../app/hooks';
import type { Role } from '../../types';
import { isExplicitLogout } from './authService';
import { homeForRole, selectAuth, selectCurrentRole } from './authSlice';

export function FullPageSpinner({ label = 'Loading…' }: { label?: string }) {
  return (
    <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}>
      <Stack spacing={2} sx={{ alignItems: 'center' }}>
        <CircularProgress />
        <Typography color="text.secondary">{label}</Typography>
      </Stack>
    </Box>
  );
}

/** Router-level guard: unauthenticated -> /login (preserving intended URL), wrong role -> that role's home page. */
export default function RequireRole({ role, children }: { role: Role; children: ReactNode }) {
  const location = useLocation();
  const { initialized, uid } = useAppSelector(selectAuth);
  const current = useAppSelector(selectCurrentRole);

  if (!initialized) return <FullPageSpinner label="Checking session…" />;
  if (!uid) {
    if (isExplicitLogout()) return <Navigate to="/login" replace />;
    const from = `${location.pathname}${location.search}${location.hash}`;
    return <Navigate to={`/login?redirect=${encodeURIComponent(from)}`} state={{ from }} replace />;
  }
  if (current !== role) return <Navigate to={homeForRole(current)} replace />;
  return <>{children}</>;
}
