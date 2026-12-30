import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import WrongLocationOutlinedIcon from '@mui/icons-material/WrongLocationOutlined';
import { Box, Button, Card, CardContent, Chip, Stack, Typography } from '@mui/material';
import { Link as RouterLink, useLocation } from 'react-router-dom';
import { useAppSelector } from '../app/hooks';
import Logo from '../components/Logo';
import { homeForRole, selectCurrentRole } from '../features/auth/authSlice';
import { monoFont } from '../theme';

export default function NotFoundPage() {
  const location = useLocation();
  const role = useAppSelector(selectCurrentRole);
  const home = homeForRole(role);
  const ctaLabel =
    role === 'admin' ? 'Back to Dispatch Console' : role === 'user' ? 'Back to Driver Workspace' : 'Go to Sign in';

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
      <Card sx={{ width: '100%', maxWidth: 460, boxShadow: '0 10px 30px rgba(11,28,48,0.06)' }}>
        <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
          <Stack spacing={2.5} sx={{ alignItems: 'center', textAlign: 'center' }}>
            <Logo size={36} />

            <Chip
              size="small"
              icon={<WrongLocationOutlinedIcon />}
              label="404 · Route Not Found"
              sx={{ bgcolor: '#FFDAD5', color: '#930009', fontFamily: monoFont }}
            />

            <Stack spacing={0.75}>
              <Typography variant="h4">This route isn&apos;t on the manifest</Typography>
              <Typography variant="body2" color="text.secondary">
                No page exists at{' '}
                <Box
                  component="code"
                  sx={{
                    px: 0.75,
                    py: 0.25,
                    borderRadius: 1,
                    bgcolor: '#EFF4FF',
                    color: 'primary.main',
                    fontFamily: monoFont,
                    fontSize: 12,
                  }}
                >
                  {location.pathname}
                </Box>
                . RouteDeck operates across <code>/login</code>, <code>/workspace</code>, and <code>/admin</code>.
              </Typography>
            </Stack>

            <Button
              component={RouterLink}
              to={home}
              replace
              variant="contained"
              size="large"
              startIcon={<ArrowBackRoundedIcon />}
            >
              {ctaLabel}
            </Button>
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
}
