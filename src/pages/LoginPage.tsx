import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import { useEffect, useState, type FormEvent } from 'react';
import { Navigate, useLocation, useSearchParams } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../app/hooks';
import Logo from '../components/Logo';
import { isFirebaseConfigured } from '../config/firebase';
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from '../config/seedUsers';
import { userLoggedIn } from '../features/actions';
import { clearExplicitLogout, friendlyAuthError, signIn, signUp } from '../features/auth/authService';
import {
  resolvePostLoginPath,
  sanitizeReturnPath,
  selectAuth,
  selectCurrentRole,
} from '../features/auth/authSlice';
import { FullPageSpinner } from '../features/auth/RequireRole';

type Mode = 'signin' | 'signup';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginPage() {
  const dispatch = useAppDispatch();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { initialized, uid } = useAppSelector(selectAuth);
  const role = useAppSelector(selectCurrentRole);

  const intendedPath = sanitizeReturnPath(
    (location.state as { from?: string } | null)?.from ?? searchParams.get('redirect'),
  );

  useEffect(() => {
    if (initialized && !uid) clearExplicitLogout();
  }, [initialized, uid]);

  const [mode, setMode] = useState<Mode>('signin');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!initialized) return <FullPageSpinner label="Checking session…" />;
  if (uid) return <Navigate to={resolvePostLoginPath(role, intendedPath)} replace />;

  const validate = () => {
    const errs: Record<string, string> = {};
    if (mode === 'signup' && !displayName.trim()) errs.displayName = 'Enter a display name.';
    if (!email.trim()) errs.email = 'Email is required.';
    else if (!EMAIL_RE.test(email.trim())) errs.email = 'Enter a valid email address.';
    if (!password) errs.password = 'Password is required.';
    else if (password.length < 6) errs.password = 'Password must be at least 6 characters.';
    if (mode === 'signup' && password !== confirm) errs.confirm = 'Passwords do not match.';
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!validate()) return;
    setSubmitting(true);
    try {
      if (mode === 'signin') {
        await signIn(email, password);
      } else {
        const updated = await signUp(email, password, displayName);
        if (updated) dispatch(userLoggedIn(updated));
      }
    } catch (err) {
      setFormError(friendlyAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail: string) => {
    setMode('signin');
    setEmail(demoEmail);
    setPassword(DEMO_PASSWORD);
    setFieldErrors({});
    setFormError(null);
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        px: 2,
        py: 4,
        background: 'radial-gradient(circle at 18% 12%, #EFF4FF 0%, #F6F7FA 55%)',
      }}
    >
      <Card sx={{ width: '100%', maxWidth: 440, boxShadow: '0 10px 30px rgba(11,28,48,0.06)' }}>
        <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
          <Stack spacing={2.5}>
            <Stack spacing={0.75} sx={{ alignItems: 'center' }}>
              <Logo size={40} />
              <Typography variant="body2" color="text.secondary" align="center">
                Last-mile dispatch &amp; driver route execution console
              </Typography>
            </Stack>

            <ToggleButtonGroup
              exclusive
              fullWidth
              size="small"
              color="primary"
              value={mode}
              onChange={(_, next: Mode | null) => {
                if (!next) return;
                setMode(next);
                setFieldErrors({});
                setFormError(null);
              }}
            >
              <ToggleButton value="signin">Sign in</ToggleButton>
              <ToggleButton value="signup">Create account</ToggleButton>
            </ToggleButtonGroup>

            {!isFirebaseConfigured && (
              <Alert severity="warning">
                Firebase environment variables are missing. Copy <code>.env.example</code> to <code>.env</code> and add
                your Firebase web app keys.
              </Alert>
            )}

            {intendedPath && !formError && (
              <Alert severity="info">
                Sign in with an authorized account to continue to <code>{intendedPath}</code>.
              </Alert>
            )}

            {formError && <Alert severity="error">{formError}</Alert>}

            <Box component="form" noValidate onSubmit={onSubmit}>
              <Stack spacing={2}>
                {mode === 'signup' && (
                  <TextField
                    label="Full name"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    error={Boolean(fieldErrors.displayName)}
                    helperText={fieldErrors.displayName ?? 'New accounts register as delivery drivers'}
                    autoComplete="name"
                    required
                    fullWidth
                  />
                )}

                <TextField
                  label="Email address"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  error={Boolean(fieldErrors.email)}
                  helperText={fieldErrors.email}
                  autoComplete="email"
                  required
                  fullWidth
                />

                <TextField
                  label="Password"
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  error={Boolean(fieldErrors.password)}
                  helperText={fieldErrors.password}
                  autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                  required
                  fullWidth
                  slotProps={{
                    input: {
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton
                            edge="end"
                            size="small"
                            aria-label={showPw ? 'Hide password' : 'Show password'}
                            onClick={() => setShowPw((v) => !v)}
                          >
                            {showPw ? <VisibilityOffOutlinedIcon /> : <VisibilityOutlinedIcon />}
                          </IconButton>
                        </InputAdornment>
                      ),
                    },
                  }}
                />

                {mode === 'signup' && (
                  <TextField
                    label="Confirm password"
                    type={showPw ? 'text' : 'password'}
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    error={Boolean(fieldErrors.confirm)}
                    helperText={fieldErrors.confirm}
                    autoComplete="new-password"
                    required
                    fullWidth
                  />
                )}

                <Button
                  type="submit"
                  variant="contained"
                  size="large"
                  disabled={submitting}
                  startIcon={submitting ? <CircularProgress size={18} color="inherit" /> : undefined}
                  fullWidth
                >
                  {submitting ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Create driver account'}
                </Button>
              </Stack>
            </Box>

            <Divider>
              <Typography variant="caption" color="text.secondary">
                Demo credentials
              </Typography>
            </Divider>

            <Stack direction="row" spacing={1} useFlexGap sx={{ justifyContent: 'center', flexWrap: 'wrap' }}>
              {DEMO_ACCOUNTS.map((d) => (
                <Chip
                  key={d.email}
                  label={d.label}
                  size="small"
                  variant="outlined"
                  color="primary"
                  clickable
                  onClick={() => fillDemo(d.email)}
                />
              ))}
            </Stack>
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
}
