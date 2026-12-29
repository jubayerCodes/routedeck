import { createTheme } from '@mui/material/styles';
import type { Priority, Status } from './types';

/** Design tokens taken from the approved Stitch DESIGN.md ("RouteDeck Dispatch System"). */
export const monoFont = '"Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
const headingFont = '"Outfit", "Commissioner", system-ui, sans-serif';
const bodyFont = '"Commissioner", system-ui, -apple-system, "Segoe UI", sans-serif';

export const statusColors: Record<Status, { bg: string; fg: string }> = {
  Unassigned: { bg: '#E2E8F0', fg: '#334155' },
  'Out for Delivery': { bg: '#CDE5FF', fg: '#001D32' },
  Delivered: { bg: '#C5FFCA', fg: '#00210A' },
  Failed: { bg: '#FFDAD5', fg: '#930009' },
};

export const priorityColors: Record<Priority, { bg: string; fg: string }> = {
  Express: { bg: '#FFEDEC', fg: '#920028' },
  Fragile: { bg: '#FFDCC3', fg: '#2F1500' },
  Standard: { bg: '#E4E0F1', fg: '#464553' },
};

export const theme = createTheme({
  palette: {
    primary: { main: '#1F108E', light: '#3730A3', dark: '#150A6B', contrastText: '#FFFFFF' },
    secondary: { main: '#BA0035', contrastText: '#FFFFFF' },
    success: { main: '#006D30', contrastText: '#FFFFFF' },
    info: { main: '#006399', contrastText: '#FFFFFF' },
    warning: { main: '#904D00', contrastText: '#FFFFFF' },
    error: { main: '#BA1A1A', contrastText: '#FFFFFF' },
    background: { default: '#F6F7FA', paper: '#FFFFFF' },
    text: { primary: '#0B1C30', secondary: '#464553' },
    divider: '#C8C4D5',
  },
  shape: { borderRadius: 8 },
  typography: {
    fontFamily: bodyFont,
    fontSize: 13,
    h1: { fontFamily: headingFont, fontWeight: 700 },
    h2: { fontFamily: headingFont, fontWeight: 700 },
    h3: { fontFamily: headingFont, fontWeight: 700, fontSize: '1.75rem' },
    h4: { fontFamily: headingFont, fontWeight: 600, fontSize: '1.375rem' },
    h5: { fontFamily: headingFont, fontWeight: 600, fontSize: '1.125rem' },
    h6: { fontFamily: headingFont, fontWeight: 600, fontSize: '1rem' },
    button: { textTransform: 'none', fontWeight: 600 },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: { body: { backgroundColor: '#F6F7FA' } },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { borderRadius: 8 } },
    },
    MuiPaper: {
      styleOverrides: { outlined: { borderColor: '#C8C4D5' } },
    },
    MuiCard: {
      defaultProps: { variant: 'outlined' },
      styleOverrides: { root: { borderRadius: 14 } },
    },
    MuiChip: {
      styleOverrides: { root: { fontWeight: 600, borderRadius: 9999 } },
    },
    MuiTableCell: {
      styleOverrides: {
        head: { fontWeight: 600, backgroundColor: '#EFF4FF', color: '#0B1C30', whiteSpace: 'nowrap' },
      },
    },
    MuiTooltip: {
      defaultProps: { arrow: true },
    },
    MuiDialog: {
      styleOverrides: { paper: { borderRadius: 14, overflowX: 'hidden' } },
    },
    MuiDialogContent: {
      styleOverrides: { root: { overflowX: 'hidden' } },
    },
  },
});
