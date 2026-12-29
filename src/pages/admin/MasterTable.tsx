import CancelRoundedIcon from '@mui/icons-material/CancelRounded';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import FilterAltOffRoundedIcon from '@mui/icons-material/FilterAltOffRounded';
import MoreVertRoundedIcon from '@mui/icons-material/MoreVertRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import {
  Box,
  Button,
  Chip,
  Divider,
  FormControl,
  IconButton,
  InputAdornment,
  InputLabel,
  ListItemIcon,
  ListSubheader,
  Menu,
  MenuItem,
  OutlinedInput,
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { PriorityChip, RemainingBadge } from '../../components/Chips';
import TruncatedText from '../../components/TruncatedText';
import {
  clearFilters,
  setCityFilter,
  setPriorityFilter,
  setSearch,
  setStatusFilter,
} from '../../features/filters/filtersSlice';
import {
  selectCityOptions,
  selectFilteredShipments,
  selectRemainingByDriver,
} from '../../features/shipments/selectors';
import {
  assignShipment,
  unassignShipment,
  updatePriority,
  updateStatus,
} from '../../features/shipments/shipmentsSlice';
import { selectDriverMap, selectDrivers } from '../../features/users/usersSlice';
import { monoFont, statusColors } from '../../theme';
import { PRIORITIES, STATUSES, type Priority, type Shipment, type Status } from '../../types';
import { formatUsd } from '../../utils/format';
import ManifestDialog from '../../components/ManifestDialog';

const stickyLeft = (bg: string) => ({
  position: 'sticky' as const,
  left: 0,
  zIndex: 2,
  bgcolor: bg,
  boxShadow: '2px 0 4px rgba(11,28,48,0.06)',
});

const stickyRight = (bg: string) => ({
  position: 'sticky' as const,
  right: 0,
  zIndex: 2,
  bgcolor: bg,
  boxShadow: '-2px 0 4px rgba(11,28,48,0.06)',
});

function MultiFilter<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly T[];
  value: T[];
  onChange: (next: T[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const id = `filter-${label.toLowerCase()}`;
  return (
    <FormControl size="small" sx={{ minWidth: 150, maxWidth: { xs: '100%', sm: 420 } }}>
      <InputLabel id={id}>{label}</InputLabel>
      <Select
        labelId={id}
        multiple
        open={open}
        onOpen={() => setOpen(true)}
        onClose={() => setOpen(false)}
        value={value}
        input={<OutlinedInput label={label} />}
        MenuProps={{ slotProps: { paper: { sx: { maxHeight: 300 } } } }}
        sx={value.length ? { '& .MuiSelect-select': { py: 0.75 } } : undefined}
        onChange={(e) => {
          const v = e.target.value;
          onChange((typeof v === 'string' ? v.split(',') : v) as T[]);
          setOpen(false);
        }}
        renderValue={(selected) => (
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
            {selected.map((s) => (
              <Chip
                key={s}
                size="small"
                label={s}
                deleteIcon={<CancelRoundedIcon onMouseDown={(e) => e.stopPropagation()} />}
                onDelete={() => onChange(value.filter((item) => item !== s))}
                sx={{ height: 22 }}
              />
            ))}
          </Box>
        )}
      >
        {options.map((opt) => {
          const active = value.includes(opt);
          return (
            <MenuItem
              key={opt}
              value={opt}
              sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1.5 }}
            >
              <span>{opt}</span>
              {active && <CheckRoundedIcon fontSize="small" color="primary" />}
            </MenuItem>
          );
        })}
      </Select>
    </FormControl>
  );
}

export default function MasterTable() {
  const dispatch = useAppDispatch();
  const rows = useAppSelector(selectFilteredShipments);
  const filters = useAppSelector((s) => s.filters);
  const cities = useAppSelector(selectCityOptions);
  const drivers = useAppSelector(selectDrivers);
  const driverMap = useAppSelector(selectDriverMap);
  const remainingByDriver = useAppSelector(selectRemainingByDriver);

  const [rawPage, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [manifestTarget, setManifestTarget] = useState<Shipment | null>(null);
  const [menuState, setMenuState] = useState<{ anchor: HTMLElement; shipment: Shipment } | null>(null);

  const maxPage = Math.max(0, Math.ceil(rows.length / rowsPerPage) - 1);
  const page = Math.min(rawPage, maxPage);

  const hasFilters = Boolean(
    filters.search || filters.status.length || filters.priority.length || filters.city.length,
  );
  const visible = rows.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);
  const menuShipment = menuState
    ? (rows.find((r) => r.trackingId === menuState.shipment.trackingId) ?? menuState.shipment)
    : null;

  return (
    <Paper variant="outlined" sx={{ borderRadius: 3, overflow: 'hidden' }}>
      {/* Toolbar */}
      <Stack
        direction={{ xs: 'column', lg: 'row' }}
        spacing={1.5}
        sx={{ alignItems: { xs: 'stretch', lg: 'center' }, p: 2, borderBottom: 1, borderColor: 'divider' }}
      >
        <Typography variant="h6" sx={{ mr: 1, whiteSpace: 'nowrap' }}>
          Master Shipment Table
        </Typography>

        <TextField
          size="small"
          placeholder="Search tracking ID or recipient…"
          value={filters.search}
          onChange={(e) => {
            setPage(0);
            dispatch(setSearch(e.target.value));
          }}
          sx={{ minWidth: { sm: 260 } }}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchRoundedIcon fontSize="small" />
                </InputAdornment>
              ),
            },
          }}
        />

        <Box sx={{ flexGrow: 1 }} />

        <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
          <MultiFilter
            label="Status"
            options={STATUSES}
            value={filters.status}
            onChange={(v) => {
              setPage(0);
              dispatch(setStatusFilter(v));
            }}
          />
          <MultiFilter
            label="Priority"
            options={PRIORITIES}
            value={filters.priority}
            onChange={(v) => {
              setPage(0);
              dispatch(setPriorityFilter(v));
            }}
          />
          <MultiFilter
            label="City"
            options={cities}
            value={filters.city}
            onChange={(v) => {
              setPage(0);
              dispatch(setCityFilter(v));
            }}
          />

          {hasFilters && (
            <Button
              size="small"
              startIcon={<FilterAltOffRoundedIcon />}
              onClick={() => {
                setPage(0);
                dispatch(clearFilters());
              }}
            >
              Clear filters
            </Button>
          )}
          <Typography variant="caption" color="text.secondary" sx={{ pl: 0.5, whiteSpace: 'nowrap' }}>
            {rows.length} result{rows.length === 1 ? '' : 's'}
          </Typography>
        </Stack>
      </Stack>

      {/* Scrollable table with sticky left + right columns and fixed single-line row heights */}
      <TableContainer sx={{ maxHeight: 540, overflowX: 'auto' }}>
        <Table stickyHeader size="small" sx={{ tableLayout: 'fixed', minWidth: 1380 }}>
          <TableHead>
            <TableRow>
              <TableCell sx={{ width: 112, ...stickyLeft('#EFF4FF'), zIndex: 4 }}>Tracking ID</TableCell>
              <TableCell sx={{ width: 185 }}>Recipient &amp; Company</TableCell>
              <TableCell sx={{ width: 145 }}>Phone</TableCell>
              <TableCell sx={{ width: 220 }}>Full Street Address</TableCell>
              <TableCell sx={{ width: 165 }}>City / Postal Code</TableCell>
              <TableCell sx={{ width: 230 }}>Manifest Items Summary</TableCell>
              <TableCell align="right" sx={{ width: 105 }}>
                COD Total
              </TableCell>
              <TableCell sx={{ width: 175 }}>Driver</TableCell>
              <TableCell sx={{ width: 105 }}>Priority</TableCell>
              <TableCell sx={{ width: 170 }}>Status</TableCell>
              <TableCell align="center" sx={{ width: 72, ...stickyRight('#EFF4FF'), zIndex: 4 }}>
                Actions
              </TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {visible.length === 0 ? (
              <TableRow>
                <TableCell colSpan={11} align="center" sx={{ py: 6 }}>
                  <Typography color="text.secondary">No shipments match the current search and filters.</Typography>
                </TableCell>
              </TableRow>
            ) : (
              visible.map((s) => {
                const recipient = `${s.recipient.firstName} ${s.recipient.lastName}${
                  s.recipient.company ? ` · ${s.recipient.company}` : ''
                }`;
                const cityZip = `${s.address.city}, ${s.address.state} ${s.address.postalCode}`;
                const summary = `${s.items.length} item${s.items.length === 1 ? '' : 's'}: ${s.items
                  .map((i) => i.title)
                  .join(', ')}`;
                const driver = s.assignedDriverId ? driverMap[s.assignedDriverId] : undefined;
                const driverLabel = !s.assignedDriverId
                  ? 'Unassigned'
                  : driver
                    ? driver.email
                    : 'Unknown driver';
                const sc = statusColors[s.status];

                return (
                  <TableRow
                    key={s.trackingId}
                    hover
                    sx={{
                      height: 52,
                      '& td': { py: 1, overflow: 'hidden' },
                      '&:hover .sticky-cell': { bgcolor: '#F5F7FC' },
                    }}
                  >
                    <TableCell className="sticky-cell" sx={stickyLeft('#FFFFFF')}>
                      <Typography variant="body2" sx={{ fontFamily: monoFont, fontWeight: 600, color: 'primary.main' }} noWrap>
                        {s.trackingId}
                      </Typography>
                    </TableCell>

                    <TableCell>
                      <TruncatedText text={recipient} sx={{ fontWeight: 600 }} />
                    </TableCell>

                    <TableCell>
                      <TruncatedText text={s.recipient.phone} sx={{ fontFamily: monoFont }} />
                    </TableCell>

                    <TableCell>
                      <TruncatedText text={s.address.street} />
                    </TableCell>

                    <TableCell>
                      <TruncatedText text={cityZip} />
                    </TableCell>

                    <TableCell>
                      <TruncatedText
                        text={summary}
                        onClick={() => setManifestTarget(s)}
                        sx={{ cursor: 'pointer', '&:hover': { color: 'primary.main', textDecoration: 'underline' } }}
                      />
                    </TableCell>

                    <TableCell align="right">
                      <Typography variant="body2" sx={{ fontFamily: monoFont, fontWeight: 600 }} noWrap>
                        {formatUsd(s.codAmount)}
                      </Typography>
                    </TableCell>

                    <TableCell>
                      <TruncatedText
                        text={driverLabel}
                        color={s.assignedDriverId ? 'text.primary' : 'text.secondary'}
                      />
                    </TableCell>

                    <TableCell>
                      <PriorityChip priority={s.priority} />
                    </TableCell>

                    <TableCell>
                      <Tooltip
                        title={
                          s.status === 'Failed' && s.driverNote
                            ? `Failure note: ${s.driverNote}`
                            : !s.assignedDriverId
                              ? 'Assign a driver first to set a delivery status'
                              : ''
                        }
                      >
                        <Select
                          size="small"
                          value={s.status}
                          onChange={(e) => dispatch(updateStatus({ id: s.trackingId, status: e.target.value as Status }))}
                          sx={{
                            height: 28,
                            fontSize: 12,
                            fontWeight: 600,
                            borderRadius: 9999,
                            bgcolor: sc.bg,
                            color: sc.fg,
                            '& .MuiOutlinedInput-notchedOutline': { border: 'none' },
                            '& .MuiSelect-icon': { color: sc.fg },
                          }}
                        >
                          {STATUSES.map((st) => (
                            <MenuItem key={st} value={st} disabled={st !== 'Unassigned' && !s.assignedDriverId}>
                              {st}
                            </MenuItem>
                          ))}
                        </Select>
                      </Tooltip>
                    </TableCell>

                    <TableCell align="center" className="sticky-cell" sx={stickyRight('#FFFFFF')}>
                      <IconButton
                        size="small"
                        aria-label={`Actions for ${s.trackingId}`}
                        onClick={(e) => setMenuState({ anchor: e.currentTarget, shipment: s })}
                      >
                        <MoreVertRoundedIcon fontSize="small" />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <TablePagination
        component="div"
        count={rows.length}
        page={page}
        rowsPerPage={rowsPerPage}
        rowsPerPageOptions={[5, 10, 20]}
        onPageChange={(_, p) => setPage(p)}
        onRowsPerPageChange={(e) => {
          setRowsPerPage(Number(e.target.value));
          setPage(0);
        }}
      />

      {/* Row actions dropdown menu (manifest modal, change priority, reassign driver, unassign) */}
      <Menu
        anchorEl={menuState?.anchor}
        open={Boolean(menuState)}
        onClose={() => setMenuState(null)}
        slotProps={{ paper: { sx: { minWidth: 220 } } }}
      >
        {menuShipment && [
          <MenuItem
            key="manifest"
            onClick={() => {
              setManifestTarget(menuShipment);
              setMenuState(null);
            }}
          >
            View manifest ({menuShipment.items.length})
          </MenuItem>,
          <Divider key="d1" />,
          <ListSubheader key="h-prio" sx={{ lineHeight: '28px', fontSize: 11 }}>
            Change priority
          </ListSubheader>,
          ...PRIORITIES.map((p: Priority) => (
            <MenuItem
              key={`p-${p}`}
              onClick={() => {
                dispatch(updatePriority({ id: menuShipment.trackingId, priority: p }));
                setMenuState(null);
              }}
            >
              <ListItemIcon sx={{ minWidth: 28 }}>
                {menuShipment.priority === p ? <CheckRoundedIcon fontSize="small" color="primary" /> : null}
              </ListItemIcon>
              {p}
            </MenuItem>
          )),
          <Divider key="d2" />,
          <ListSubheader key="h-drv" sx={{ lineHeight: '28px', fontSize: 11 }}>
            Assign / reassign driver
          </ListSubheader>,
          ...drivers.map((d) => (
            <MenuItem
              key={`drv-${d.uid}`}
              disabled={menuShipment.status === 'Delivered'}
              onClick={() => {
                dispatch(assignShipment({ id: menuShipment.trackingId, driverId: d.uid }));
                setMenuState(null);
              }}
              sx={{ gap: 1 }}
            >
              <ListItemIcon sx={{ minWidth: 28 }}>
                {menuShipment.assignedDriverId === d.uid ? <CheckRoundedIcon fontSize="small" color="primary" /> : null}
              </ListItemIcon>
              <Typography variant="body2" component="span" noWrap sx={{ mr: 0.5 }}>
                {d.displayName} ({d.email})
              </Typography>
              <RemainingBadge count={remainingByDriver[d.uid] ?? 0} />
            </MenuItem>
          )),
          <Divider key="d3" />,
          <MenuItem
            key="unassign"
            disabled={!menuShipment.assignedDriverId || menuShipment.status === 'Delivered'}
            onClick={() => {
              dispatch(unassignShipment(menuShipment.trackingId));
              setMenuState(null);
            }}
            sx={{ color: 'error.main' }}
          >
            Unassign shipment
          </MenuItem>,
        ]}
      </Menu>

      <ManifestDialog
        shipment={
          manifestTarget
            ? (rows.find((r) => r.trackingId === manifestTarget.trackingId) ?? manifestTarget)
            : null
        }
        onClose={() => setManifestTarget(null)}
      />
    </Paper>
  );
}
