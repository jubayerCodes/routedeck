import LocalShippingRoundedIcon from '@mui/icons-material/LocalShippingRounded';
import { Box, Typography } from '@mui/material';

export default function Logo({ size = 32, showText = true }: { size?: number; showText?: boolean }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
      <Box
        sx={{
          width: size,
          height: size,
          borderRadius: 2,
          display: 'grid',
          placeItems: 'center',
          color: 'primary.contrastText',
          background: (t) => `linear-gradient(135deg, ${t.palette.primary.light}, ${t.palette.primary.main})`,
        }}
      >
        <LocalShippingRoundedIcon sx={{ fontSize: size * 0.58 }} />
      </Box>
      {showText && (
        <Typography variant="h5" component="span" sx={{ letterSpacing: -0.3 }}>
          RouteDeck
        </Typography>
      )}
    </Box>
  );
}
