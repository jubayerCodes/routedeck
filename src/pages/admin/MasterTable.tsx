import CancelRoundedIcon from '@mui/icons-material/CancelRounded';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded';
import FilterAltOffRoundedIcon from '@mui/icons-material/FilterAltOffRounded';
import MoreVertRoundedIcon from '@mui/icons-material/MoreVertRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import {
  Box,
  Button,
  Chip,
  Collapse,
  Divider,
  FormControl,
  IconButton,
  InputAdornment,
  InputLabel,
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
import { PriorityChip, RemainingBadge, StatusChip } from '../../components/Chips';
import ManifestDialog from '../../components/ManifestDialog';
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
import { monoFont } from '../../theme';
import { PRIORITIES, STATUSES, type Priority, type Shipment, type Status } from '../../types';
import { formatUsd } from '../../utils/format';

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
  const [expandedMenu, setExpandedMenu] = useState<'priority' | 'status' | 'driver' | null>(null);

  const closeMenu = () => {
    setMenuState(null);
    setExpandedMenu(null);
  };
  const toggleSection = (section: 'priority' | 'status' | 'driver') =>
    setExpandedMenu((prev) => (prev === section ? null : section));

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

      {/* Full-width table: fits desktop with zero horizontal scrollbar, scrolls as a whole on smaller viewports */}
      <TableContainer sx={{ overflowX: 'auto' }}>
        <Table
          size="small"
          sx={{
            tableLayout: 'fixed',
            width: '100%',
            minWidth: 1180,
            '& th, & td': { px: 1.25 },
          }}
        >
          <TableHead>
            <TableRow>
              <TableCell sx={{ width: '7%' }}>Tracking ID</TableCell>
              <TableCell sx={{ width: '11.5%' }}>Recipient &amp; Company</TableCell>
              <TableCell sx={{ width: '10%' }}>Phone</TableCell>
              <TableCell sx={{ width: '10%' }}>Full Street Address</TableCell>
              <TableCell sx={{ width: '9.5%' }}>City / Postal Code</TableCell>
              <TableCell sx={{ width: '11.5%' }}>Manifest Items Summary</TableCell>
              <TableCell align="right" sx={{ width: '8.5%' }}>
                COD Total
              </TableCell>
              <TableCell sx={{ width: '9.5%' }}>Driver</TableCell>
              <TableCell sx={{ width: '7%' }}>Priority</TableCell>
              <TableCell sx={{ width: '10.5%' }}>Status</TableCell>
              <TableCell align="center" sx={{ width: '5%' }}>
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

                return (
                  <TableRow
                    key={s.trackingId}
                    hover
                    sx={{
                      height: 52,
                      '& td': { py: 1, overflow: 'hidden' },
                    }}
                  >
                    <TableCell>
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
                      <Tooltip title={s.status === 'Failed' && s.driverNote ? `Failure note: ${s.driverNote}` : ''}>
                        <span>
                          <StatusChip status={s.status} />
                        </span>
                      </Tooltip>
                    </TableCell>

                    <TableCell align="center">
                      <IconButton
                        size="small"
                        aria-label={`Actions for ${s.trackingId}`}
                        onClick={(e) => {
                          setExpandedMenu(null);
                          setMenuState({ anchor: e.currentTarget, shipment: s });
                        }}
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

      {/* Row actions dropdown menu with expandable sub-options */}
      <Menu
        anchorEl={menuState?.anchor}
        open={Boolean(menuState)}
        onClose={closeMenu}
        slotProps={{ paper: { sx: { minWidth: 250 } } }}
      >
        {menuShipment && [
          <MenuItem
            key="manifest"
            onClick={() => {
              setManifestTarget(menuShipment);
              closeMenu();
            }}
          >
            View manifest ({menuShipment.items.length})
          </MenuItem>,

          <MenuItem
            key="toggle-priority"
            onClick={() => toggleSection('priority')}
            sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1.5 }}
          >
            <span>Change priority</span>
            <ExpandMoreRoundedIcon
              fontSize="small"
              sx={{
                color: 'text.secondary',
                transform: expandedMenu === 'priority' ? 'rotate(180deg)' : 'none',
                transition: 'transform 150ms',
              }}
            />
          </MenuItem>,
          <Collapse key="col-priority" in={expandedMenu === 'priority'} timeout={160} unmountOnExit>
            <Box sx={{ bgcolor: '#F8FAFC', borderTop: 1, borderBottom: 1, borderColor: 'divider' }}>
              {PRIORITIES.map((p: Priority) => (
                <MenuItem
                  key={`p-${p}`}
                  onClick={() => {
                    dispatch(updatePriority({ id: menuShipment.trackingId, priority: p }));
                    closeMenu();
                  }}
                  sx={{ pl: 3.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1.5 }}
                >
                  <span>{p}</span>
                  {menuShipment.priority === p && <CheckRoundedIcon fontSize="small" color="primary" />}
                </MenuItem>
              ))}
            </Box>
          </Collapse>,

          <MenuItem
            key="toggle-status"
            onClick={() => toggleSection('status')}
            sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1.5 }}
          >
            <span>Change status</span>
            <ExpandMoreRoundedIcon
              fontSize="small"
              sx={{
                color: 'text.secondary',
                transform: expandedMenu === 'status' ? 'rotate(180deg)' : 'none',
                transition: 'transform 150ms',
              }}
            />
          </MenuItem>,
          <Collapse key="col-status" in={expandedMenu === 'status'} timeout={160} unmountOnExit>
            <Box sx={{ bgcolor: '#F8FAFC', borderTop: 1, borderBottom: 1, borderColor: 'divider' }}>
              {!menuShipment.assignedDriverId && (
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', pl: 3.5, pr: 2, pt: 0.75 }}>
                  Assign a driver first to set delivery status
                </Typography>
              )}
              {STATUSES.map((st: Status) => (
                <MenuItem
                  key={`st-${st}`}
                  disabled={st !== 'Unassigned' && !menuShipment.assignedDriverId}
                  onClick={() => {
                    dispatch(updateStatus({ id: menuShipment.trackingId, status: st }));
                    closeMenu();
                  }}
                  sx={{ pl: 3.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1.5 }}
                >
                  <span>{st}</span>
                  {menuShipment.status === st && <CheckRoundedIcon fontSize="small" color="primary" />}
                </MenuItem>
              ))}
            </Box>
          </Collapse>,

          <MenuItem
            key="toggle-driver"
            onClick={() => toggleSection('driver')}
            sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1.5 }}
          >
            <span>Assign / reassign driver</span>
            <ExpandMoreRoundedIcon
              fontSize="small"
              sx={{
                color: 'text.secondary',
                transform: expandedMenu === 'driver' ? 'rotate(180deg)' : 'none',
                transition: 'transform 150ms',
              }}
            />
          </MenuItem>,
          <Collapse key="col-driver" in={expandedMenu === 'driver'} timeout={160} unmountOnExit>
            <Box sx={{ bgcolor: '#F8FAFC', borderTop: 1, borderBottom: 1, borderColor: 'divider' }}>
              {drivers.map((d) => (
                <MenuItem
                  key={`drv-${d.uid}`}
                  disabled={menuShipment.status === 'Delivered'}
                  onClick={() => {
                    dispatch(assignShipment({ id: menuShipment.trackingId, driverId: d.uid }));
                    closeMenu();
                  }}
                  sx={{ pl: 3.5, display: 'flex', alignItems: 'center', gap: 1 }}
                >
                  <Typography variant="body2" component="span" noWrap sx={{ mr: 0.5 }}>
                    {d.displayName} ({d.email})
                  </Typography>
                  {menuShipment.assignedDriverId === d.uid && <CheckRoundedIcon fontSize="small" color="primary" />}
                  <RemainingBadge count={remainingByDriver[d.uid] ?? 0} />
                </MenuItem>
              ))}
            </Box>
          </Collapse>,

          <Divider key="d-end" />,
          <MenuItem
            key="unassign"
            disabled={!menuShipment.assignedDriverId || menuShipment.status === 'Delivered'}
            onClick={() => {
              dispatch(unassignShipment(menuShipment.trackingId));
              closeMenu();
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
