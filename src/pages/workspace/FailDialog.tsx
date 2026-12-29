import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useState, type FormEvent } from 'react';
import { monoFont } from '../../theme';

const QUICK_REASONS = ['Customer unavailable', 'Gate locked', 'Wrong or incomplete address', 'COD payment refused'];

export default function FailDialog({
  trackingId,
  onClose,
  onConfirm,
}: {
  trackingId: string | null;
  onClose: () => void;
  onConfirm: (note: string) => void;
}) {
  const [note, setNote] = useState('');
  const [touched, setTouched] = useState(false);

  if (!trackingId) return null;
  const invalid = touched && !note.trim();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!note.trim()) return;
    onConfirm(note.trim());
  };

  return (
    <Dialog
      open
      onClose={onClose}
      maxWidth="xs"
      fullWidth
      slotProps={{ paper: { sx: { overflowX: 'hidden' } } }}
    >
      <Box component="form" noValidate onSubmit={submit}>
        <DialogTitle>
          Report Failed Delivery (
          <span style={{ fontFamily: monoFont }}>{trackingId}</span>)
        </DialogTitle>
        <DialogContent sx={{ overflowX: 'hidden' }}>
          <Stack spacing={1.75} sx={{ pt: 0.5 }}>
            <Typography variant="body2" color="text.secondary">
              Record a short reason so the dispatcher can reschedule or contact the recipient.
            </Typography>
            <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap' }}>
              {QUICK_REASONS.map((r) => (
                <Chip key={r} size="small" label={r} variant="outlined" clickable onClick={() => setNote(r)} />
              ))}
            </Stack>
            <TextField
              label="Failure reason / note"
              placeholder="e.g. Customer unavailable, gate locked…"
              multiline
              minRows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              error={invalid}
              helperText={invalid ? 'Please enter a failure reason.' : undefined}
              autoFocus
              required
              fullWidth
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="contained" color="error">
            Save Failure Note
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
