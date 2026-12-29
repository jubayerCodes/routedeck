import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';
import PersonPinCircleOutlinedIcon from '@mui/icons-material/PersonPinCircleOutlined';
import RestartAltRoundedIcon from '@mui/icons-material/RestartAltRounded';
import {
  AppBar,
  Box,
  Button,
  Chip,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Toolbar,
  Typography,
} from '@mui/material';
import { useState, type ReactNode } from 'react';
import { useAppDispatch, useAppSelector } from '../app/hooks';
import { selectCurrentRole, selectCurrentUser } from '../features/auth/authSlice';
import { signOutUser } from '../features/auth/authService';
import { clearFilters } from '../features/filters/filtersSlice';
import { resetDemoData } from '../features/shipments/shipmentsSlice';
import Logo from './Logo';

/** Shared AppBar (logo, role chip, email, Logout) for /admin and /workspace. */
export default function AppShell({ children }: { children: ReactNode }) {
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectCurrentUser);
  const role = useAppSelector(selectCurrentRole);
  const [loggingOut, setLoggingOut] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const isAdmin = role === 'admin';

  const logout = async () => {
    setLoggingOut(true);
    dispatch(clearFilters());
    await signOutUser();
  };

  return (
    <Box sx={{ minHeight: '100vh' }}>
      <AppBar position="sticky" color="inherit" elevation={0} sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Toolbar sx={{ gap: 1.5, flexWrap: 'wrap', py: { xs: 1, sm: 0 } }}>
          <Logo />
          <Chip
            size="small"
            color="primary"
            variant="outlined"
            icon={isAdmin ? <AdminPanelSettingsOutlinedIcon /> : <PersonPinCircleOutlinedIcon />}
            label={isAdmin ? 'Admin: Dispatch Manager' : 'Normal User: Delivery Driver'}
            sx={{ bgcolor: 'rgba(55,48,163,0.06)' }}
          />
          <Box sx={{ flexGrow: 1 }} />
          {isAdmin && (
            <Button size="small" startIcon={<RestartAltRoundedIcon />} onClick={() => setConfirmReset(true)}>
              Reset demo data
            </Button>
          )}
          <Typography variant="body2" color="text.secondary" sx={{ display: { xs: 'none', sm: 'block' } }}>
            {user?.email}
          </Typography>
          <Button
            variant="outlined"
            color="inherit"
            size="small"
            startIcon={<LogoutRoundedIcon />}
            onClick={logout}
            disabled={loggingOut}
            sx={{ borderColor: 'divider' }}
          >
            Logout
          </Button>
        </Toolbar>
      </AppBar>

      <Container maxWidth={false} sx={{ maxWidth: 1440, py: 3 }}>
        {children}
      </Container>

      <Dialog open={confirmReset} onClose={() => setConfirmReset(false)}>
        <DialogTitle>Reset demo data?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Shipments are re-fetched from DummyJSON and all assignments, priorities and statuses return to their initial
            state. Registered users are kept.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmReset(false)}>Cancel</Button>
          <Button
            variant="contained"
            color="error"
            onClick={() => {
              setConfirmReset(false);
              dispatch(resetDemoData());
            }}
          >
            Reset
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
