import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  Typography,
} from '@mui/material';
import { monoFont } from '../theme';
import type { Shipment } from '../types';
import { PriorityChip, StatusChip } from './Chips';
import ManifestTable from './ManifestTable';

export default function ManifestDialog({ shipment, onClose }: { shipment: Shipment | null; onClose: () => void }) {
  if (!shipment) return null;
  const fullName = `${shipment.recipient.firstName} ${shipment.recipient.lastName}`;
  const fullAddr = `${shipment.address.street}, ${shipment.address.city}, ${shipment.address.state} ${shipment.address.postalCode}`;

  return (
    <Dialog open onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1.5, pr: 6 }}>
        <Typography variant="h6" component="span">
          Manifest Details —{' '}
          <Box component="span" sx={{ fontFamily: monoFont }}>
            {shipment.trackingId}
          </Box>
        </Typography>
        <PriorityChip priority={shipment.priority} />
        <StatusChip status={shipment.status} />
        <IconButton aria-label="Close" onClick={onClose} sx={{ position: 'absolute', right: 12, top: 10 }}>
          <CloseRoundedIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers>
        <Stack spacing={2}>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
              gap: 1.5,
              p: 1.5,
              borderRadius: 2,
              bgcolor: '#EFF4FF',
            }}
          >
            <Box>
              <Typography variant="caption" color="text.secondary">
                Recipient
              </Typography>
              <Typography variant="subtitle2">
                {fullName}
                {shipment.recipient.company ? ` · ${shipment.recipient.company}` : ''}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {shipment.recipient.phone}
              </Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary">
                Delivery Address
              </Typography>
              <Typography variant="subtitle2">{fullAddr}</Typography>
            </Box>
          </Box>

          {shipment.driverNote && (
            <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: '#FFDAD5', color: '#930009' }}>
              <Typography variant="caption" sx={{ fontWeight: 700 }}>
                Driver Failure Note
              </Typography>
              <Typography variant="body2">{shipment.driverNote}</Typography>
            </Box>
          )}

          <ManifestTable items={shipment.items} codAmount={shipment.codAmount} />
        </Stack>
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 1.5 }}>
        <Button variant="contained" onClick={onClose}>
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
}
