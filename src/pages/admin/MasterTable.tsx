import CancelRoundedIcon from '@mui/icons-material/CancelRounded';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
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
  Menu,
  MenuItem,
  MenuList,
  OutlinedInput,
  Paper,
  Popper,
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
import { useState, type MouseEvent } from 'react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { PriorityChip, RemainingBadge, StatusChip } from '../../components/Chips';
import ManifestDialog from '../../components/ManifestDialog';
import TruncatedText from '../../components/TruncatedText';
import {
  clearFilters,
  setCityFilter,
  setPage,
  setPageSize,
  setPriorityFilter,
  setSearch,
  setStatusFilter,
} from '../../features/filters/filtersSlice';
import {
  selectCityOptions,
  selectPaginatedShipments,
  selectRemainingByDriver,
  selectShipmentById,
} from '../../features/shipments/selectors';
import {
  assignShipment,
  unassignShipment,
  updatePriority,
  updateStatus,
} from '../../features/shipments/shipmentsSlice';
import { selectDriverMap, selectDrivers } from '../../features/users/usersSlice';
import { monoFont } from '../../theme';
import { PRIORITIES, STATUSES, type Priority, type Status } from '../../types';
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
  // Queries ONLY the current page's rows + total count from the normalized Redux mock DB
  const { rows, total, page, pageSize } = useAppSelector(selectPaginatedShipments);
  const filters = useAppSelector((s) => s.filters);
  const cities = useAppSelector(selectCityOptions);
  const drivers = useAppSelector(selectDrivers);
  const driverMap = useAppSelector(selectDriverMap);
  const remainingByDriver = useAppSelector(selectRemainingByDriver);

  const [manifestId, setManifestId] = useState<string | null>(null);
  const [menuState, setMenuState] = useState<{ anchor: HTMLElement; trackingId: string } | null>(null);
  const [subMenu, setSubMenu] = useState<{
    anchor: HTMLElement;
    section: 'priority' | 'status' | 'driver';
  } | null>(null);

  const menuShipment = useAppSelector((s) => (menuState ? selectShipmentById(s, menuState.trackingId) : undefined));
  const manifestShipment = useAppSelector((s) => (manifestId ? selectShipmentById(s, manifestId) : undefined));

  const closeMenu = () => {
    setSubMenu(null);
    setMenuState(null);
  };
  const toggleSubMenu = (e: MouseEvent<HTMLElement>, section: 'priority' | 'status' | 'driver') => {
    const anchor = e.currentTarget;
    setSubMenu((prev) => (prev?.section === section ? null : { anchor, section }));
  };

  const hasFilters = Boolean(
    filters.search || filters.status.length || filters.priority.length || filters.city.length,
  );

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
          onChange={(e) => dispatch(setSearch(e.target.value))}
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
            onChange={(v) => dispatch(setStatusFilter(v))}
          />
          <MultiFilter
            label="Priority"
            options={PRIORITIES}
            value={filters.priority}
            onChange={(v) => dispatch(setPriorityFilter(v))}
          />
          <MultiFilter
            label="City"
            options={cities}
            value={filters.city}
            onChange={(v) => dispatch(setCityFilter(v))}
          />

          {hasFilters && (
            <Button size="small" startIcon={<FilterAltOffRoundedIcon />} onClick={() => dispatch(clearFilters())}>
              Clear filters
            </Button>
          )}
          <Typography variant="caption" color="text.secondary" sx={{ pl: 0.5, whiteSpace: 'nowrap' }}>
            {total} result{total === 1 ? '' : 's'}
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
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={11} align="center" sx={{ py: 6 }}>
                  <Typography color="text.secondary">No shipments match the current search and filters.</Typography>
                </TableCell>
              </TableRow>
            ) : (
              rows.map((s) => {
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
                        onClick={() => setManifestId(s.trackingId)}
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
                          setSubMenu(null);
                          setMenuState({ anchor: e.currentTarget, trackingId: s.trackingId });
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
        count={total}
        page={page}
        rowsPerPage={pageSize}
        rowsPerPageOptions={[5, 10, 20]}
        onPageChange={(_, p) => dispatch(setPage(p))}
        onRowsPerPageChange={(e) => dispatch(setPageSize(Number(e.target.value)))}
      />

      {/* Primary row actions menu (clamped inside viewport) */}
      <Menu
        anchorEl={menuState?.anchor}
        open={Boolean(menuState)}
        onClose={closeMenu}
        disableEnforceFocus
        marginThreshold={16}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { sx: { minWidth: 225, borderRadius: 2 } } }}
      >
        {menuShipment && [
          <MenuItem
            key="manifest"
            onClick={() => {
              setManifestId(menuShipment.trackingId);
              closeMenu();
            }}
          >
            View manifest ({menuShipment.items.length})
          </MenuItem>,

          <MenuItem
            key="sub-priority"
            selected={subMenu?.section === 'priority'}
            onClick={(e) => toggleSubMenu(e, 'priority')}
            sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1.5 }}
          >
            <span>Change priority</span>
            <ChevronRightRoundedIcon fontSize="small" sx={{ color: 'text.secondary' }} />
          </MenuItem>,

          <MenuItem
            key="sub-status"
            selected={subMenu?.section === 'status'}
            onClick={(e) => toggleSubMenu(e, 'status')}
            sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1.5 }}
          >
            <span>Change status</span>
            <ChevronRightRoundedIcon fontSize="small" sx={{ color: 'text.secondary' }} />
          </MenuItem>,

          <MenuItem
            key="sub-driver"
            selected={subMenu?.section === 'driver'}
            onClick={(e) => toggleSubMenu(e, 'driver')}
            sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1.5 }}
          >
            <span>Assign / reassign driver</span>
            <ChevronRightRoundedIcon fontSize="small" sx={{ color: 'text.secondary' }} />
          </MenuItem>,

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

      {/* Floating secondary dropdown menu (Popper with viewport flip + overflow clamping) */}
      <Popper
        open={Boolean(menuState && subMenu && menuShipment)}
        anchorEl={subMenu?.anchor ?? null}
        placement="left-start"
        modifiers={[
          { name: 'offset', options: { offset: [0, 6] } },
          {
            name: 'flip',
            enabled: true,
            options: { fallbackPlacements: ['right-start', 'left-end', 'top-start', 'bottom-start'] },
          },
          {
            name: 'preventOverflow',
            enabled: true,
            options: { rootBoundary: 'viewport', altAxis: true, tether: false, padding: 16 },
          },
        ]}
        sx={{ zIndex: (t) => t.zIndex.modal + 10 }}
      >
        {menuShipment && subMenu && (
          <Paper
            elevation={8}
            sx={{
              minWidth: 230,
              maxHeight: 'calc(100vh - 32px)',
              overflowY: 'auto',
              borderRadius: 2,
              border: 1,
              borderColor: 'divider',
            }}
          >
            <MenuList sx={{ py: 0.75 }}>
              {subMenu.section === 'priority' &&
                PRIORITIES.map((p: Priority) => (
                  <MenuItem
                    key={p}
                    selected={menuShipment.priority === p}
                    onClick={() => {
                      dispatch(updatePriority({ id: menuShipment.trackingId, priority: p }));
                      closeMenu();
                    }}
                    sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1.5 }}
                  >
                    <span>{p}</span>
                    {menuShipment.priority === p && <CheckRoundedIcon fontSize="small" color="primary" />}
                  </MenuItem>
                ))}

              {subMenu.section === 'status' && [
                !menuShipment.assignedDriverId && (
                  <Typography
                    key="hint"
                    variant="caption"
                    color="text.secondary"
                    sx={{ display: 'block', px: 2, py: 0.5 }}
                  >
                    Assign a driver first to set delivery status
                  </Typography>
                ),
                ...STATUSES.map((st: Status) => (
                  <MenuItem
                    key={st}
                    selected={menuShipment.status === st}
                    disabled={st !== 'Unassigned' && !menuShipment.assignedDriverId}
                    onClick={() => {
                      dispatch(updateStatus({ id: menuShipment.trackingId, status: st }));
                      closeMenu();
                    }}
                    sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1.5 }}
                  >
                    <span>{st}</span>
                    {menuShipment.status === st && <CheckRoundedIcon fontSize="small" color="primary" />}
                  </MenuItem>
                )),
              ]}

              {subMenu.section === 'driver' &&
                drivers.map((d) => (
                  <MenuItem
                    key={d.uid}
                    selected={menuShipment.assignedDriverId === d.uid}
                    disabled={menuShipment.status === 'Delivered'}
                    onClick={() => {
                      dispatch(assignShipment({ id: menuShipment.trackingId, driverId: d.uid }));
                      closeMenu();
                    }}
                    sx={{ display: 'flex', alignItems: 'center', gap: 1 }}
                  >
                    <Typography variant="body2" component="span" noWrap sx={{ mr: 0.5 }}>
                      {d.displayName} ({d.email})
                    </Typography>
                    {menuShipment.assignedDriverId === d.uid && <CheckRoundedIcon fontSize="small" color="primary" />}
                    <RemainingBadge count={remainingByDriver[d.uid] ?? 0} />
                  </MenuItem>
                ))}
            </MenuList>
          </Paper>
        )}
      </Popper>

      <ManifestDialog shipment={manifestShipment ?? null} onClose={() => setManifestId(null)} />
    </Paper>
  );
}
