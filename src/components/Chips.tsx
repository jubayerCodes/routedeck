import { Chip, Tooltip, type ChipProps } from '@mui/material';
import { monoFont, priorityColors, statusColors } from '../theme';
import type { Priority, Status } from '../types';

export function StatusChip({ status, label, ...rest }: { status: Status } & ChipProps) {
  const c = statusColors[status];
  return <Chip size="small" label={label ?? status} {...rest} sx={{ bgcolor: c.bg, color: c.fg, ...rest.sx }} />;
}

export function PriorityChip({ priority, ...rest }: { priority: Priority } & Omit<ChipProps, 'label'>) {
  const c = priorityColors[priority];
  return <Chip size="small" label={priority} {...rest} sx={{ bgcolor: c.bg, color: c.fg, ...rest.sx }} />;
}

/** Compact real-time badge showing a driver's remaining ('Out for Delivery') deliveries. */
export function RemainingBadge({ count }: { count: number }) {
  const active = count > 0;
  const tip = `${count} remaining deliver${count === 1 ? 'y' : 'ies'}`;
  return (
    <Tooltip title={tip} placement="right">
      <Chip
        size="small"
        label={count}
        aria-label={tip}
        sx={{
          height: 20,
          minWidth: 24,
          ml: 'auto',
          flexShrink: 0,
          fontFamily: monoFont,
          fontSize: 11,
          fontWeight: 700,
          bgcolor: active ? 'primary.main' : '#E2E8F0',
          color: active ? 'primary.contrastText' : '#475569',
          '& .MuiChip-label': { px: 0.85 },
        }}
      />
    </Tooltip>
  );
}
