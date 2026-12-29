import { Box, CircularProgress, Stack, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAppSelector } from '../../app/hooks';
import type { Role } from '../../types';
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

/** Router-level guard: unauthenticated -> /login, wrong role -> that role's home page. */
export default function RequireRole({ role, children }: { role: Role; children: ReactNode }) {
  const { initialized, uid } = useAppSelector(selectAuth);
  const current = useAppSelector(selectCurrentRole);

  if (!initialized) return <FullPageSpinner label="Checking session…" />;
  if (!uid) return <Navigate to="/login" replace />;
  if (current !== role) return <Navigate to={homeForRole(current)} replace />;
  return <>{children}</>;
}
