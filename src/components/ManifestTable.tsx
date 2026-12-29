import { Box, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material';
import { monoFont } from '../theme';
import type { ManifestItem } from '../types';
import { formatUsd } from '../utils/format';

/** Product table used by the driver's collapsible manifest and the admin manifest modal. */
export default function ManifestTable({ items, codAmount }: { items: ManifestItem[]; codAmount?: number }) {
  return (
    <TableContainer sx={{ border: 1, borderColor: 'divider', borderRadius: 2, bgcolor: 'background.paper' }}>
      <Table size="small" aria-label="Parcel manifest">
        <TableHead>
          <TableRow>
            <TableCell>Item Title</TableCell>
            <TableCell align="right">Qty</TableCell>
            <TableCell align="right">Unit Price</TableCell>
            <TableCell align="right">Subtotal</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {items.map((item) => (
            <TableRow key={item.id}>
              <TableCell>{item.title}</TableCell>
              <TableCell align="right" sx={{ fontFamily: monoFont }}>
                {item.quantity}
              </TableCell>
              <TableCell align="right" sx={{ fontFamily: monoFont }}>
                {formatUsd(item.price)}
              </TableCell>
              <TableCell align="right" sx={{ fontFamily: monoFont, fontWeight: 600 }}>
                {formatUsd(item.total)}
              </TableCell>
            </TableRow>
          ))}
          {codAmount !== undefined && (
            <TableRow>
              <TableCell colSpan={3} align="right">
                <Typography variant="subtitle2">COD Total (after discount)</Typography>
              </TableCell>
              <TableCell align="right">
                <Box sx={{ fontFamily: monoFont, fontWeight: 700 }}>{formatUsd(codAmount)}</Box>
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
