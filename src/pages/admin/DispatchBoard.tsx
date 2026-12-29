import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import DragIndicatorRoundedIcon from '@mui/icons-material/DragIndicatorRounded';
import {
  Box,
  Chip,
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Typography,
} from '@mui/material';
import { useState, type ReactNode } from 'react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { PriorityChip, RemainingBadge, StatusChip } from '../../components/Chips';
import TruncatedText from '../../components/TruncatedText';
import {
  selectDriverRoute,
  selectRemainingByDriver,
  selectShipmentById,
  selectUnassigned,
} from '../../features/shipments/selectors';
import { assignShipment, reorderRoute, unassignShipment } from '../../features/shipments/shipmentsSlice';
import { selectDrivers } from '../../features/users/usersSlice';
import { monoFont } from '../../theme';
import type { Shipment } from '../../types';
import { formatUsd } from '../../utils/format';

const POOL_ID = 'container:pool';
const QUEUE_ID = 'container:queue';

function CardBody({ shipment, dragging = false }: { shipment: Shipment; dragging?: boolean }) {
  const locked = shipment.status === 'Delivered';
  const name = `${shipment.recipient.firstName} ${shipment.recipient.lastName}`;
  const addr = `${shipment.address.street}, ${shipment.address.city}, ${shipment.address.state} ${shipment.address.postalCode}`;

  return (
    <Paper
      variant="outlined"
      sx={{
        p: 1.5,
        borderRadius: 2,
        display: 'flex',
        alignItems: 'center',
        gap: 1.25,
        opacity: locked ? 0.72 : 1,
        bgcolor: locked ? '#F0FDF4' : 'background.paper',
        boxShadow: dragging ? '0 12px 28px rgba(11,28,48,0.18)' : 'none',
        cursor: locked ? 'default' : 'grab',
      }}
    >
      <DragIndicatorRoundedIcon fontSize="small" sx={{ color: locked ? 'text.disabled' : 'text.secondary' }} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
          <Typography variant="subtitle2" sx={{ fontFamily: monoFont, color: 'primary.main' }}>
            {shipment.trackingId}
          </Typography>
          <Typography variant="subtitle2" noWrap>
            {name}
          </Typography>
          <Typography variant="caption" sx={{ fontFamily: monoFont, color: 'text.secondary' }}>
            {formatUsd(shipment.codAmount)}
          </Typography>
        </Stack>
        <TruncatedText text={addr} variant="caption" color="text.secondary" />
      </Box>
      {shipment.status === 'Unassigned' ? (
        <PriorityChip priority={shipment.priority} />
      ) : (
        <StatusChip status={shipment.status} />
      )}
    </Paper>
  );
}

function SortableCard({ shipment }: { shipment: Shipment }) {
  const disabled = shipment.status === 'Delivered';
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: shipment.trackingId,
    disabled,
  });

  return (
    <Box
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      sx={{ opacity: isDragging ? 0.35 : 1 }}
      {...attributes}
      {...listeners}
    >
      <CardBody shipment={shipment} />
    </Box>
  );
}

function DropZone({ id, emptyLabel, children }: { id: string; emptyLabel: string; children: ReactNode }) {
  const { isOver, setNodeRef } = useDroppable({ id });
  return (
    <Box
      ref={setNodeRef}
      sx={{
        minHeight: 220,
        maxHeight: 340,
        overflowY: 'auto',
        p: 1.5,
        borderRadius: 2,
        border: '1.5px dashed',
        borderColor: isOver ? 'primary.main' : 'divider',
        bgcolor: isOver ? '#EFF4FF' : '#FAFBFD',
        transition: 'background-color 120ms ease-out, border-color 120ms ease-out',
      }}
    >
      {children ?? (
        <Box sx={{ height: 188, display: 'grid', placeItems: 'center' }}>
          <Typography variant="body2" color="text.secondary" align="center">
            {emptyLabel}
          </Typography>
        </Box>
      )}
    </Box>
  );
}

export default function DispatchBoard() {
  const dispatch = useAppDispatch();
  const drivers = useAppSelector(selectDrivers);
  const remainingByDriver = useAppSelector(selectRemainingByDriver);
  const pool = useAppSelector(selectUnassigned);
  const [selectedDriverId, setDriverId] = useState<string>(drivers[0]?.uid ?? '');
  const driverId = drivers.some((d) => d.uid === selectedDriverId) ? selectedDriverId : (drivers[0]?.uid ?? '');

  const queue = useAppSelector((s) => selectDriverRoute(s, driverId));
  const [activeId, setActiveId] = useState<string | null>(null);
  const activeShipment = useAppSelector((s) => (activeId ? selectShipmentById(s, activeId) : undefined));

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const poolIds = pool.map((s) => s.trackingId);
  const queueIds = queue.map((s) => s.trackingId);

  const containerOf = (id: string): 'pool' | 'queue' | null => {
    if (id === POOL_ID || poolIds.includes(id)) return 'pool';
    if (id === QUEUE_ID || queueIds.includes(id)) return 'queue';
    return null;
  };

  const onDragStart = (e: DragStartEvent) => setActiveId(String(e.active.id));

  const onDragEnd = (e: DragEndEvent) => {
    setActiveId(null);
    const { active, over } = e;
    if (!over) return;
    const id = String(active.id);
    const overId = String(over.id);
    const from = containerOf(id);
    const to = containerOf(overId);
    if (!from || !to) return;

    if (from === 'pool' && to === 'queue' && driverId) {
      const idx = overId === QUEUE_ID ? queueIds.length : queueIds.indexOf(overId);
      dispatch(assignShipment({ id, driverId, index: idx < 0 ? queueIds.length : idx }));
    } else if (from === 'queue' && to === 'pool') {
      dispatch(unassignShipment(id));
    } else if (from === 'queue' && to === 'queue' && id !== overId) {
      const idx = overId === QUEUE_ID ? queueIds.length - 1 : queueIds.indexOf(overId);
      if (idx >= 0) dispatch(reorderRoute({ id, toIndex: idx }));
    }
  };

  const queueCod = queue
    .filter((s) => s.status === 'Out for Delivery')
    .reduce((sum, s) => sum + s.codAmount, 0);

  return (
    <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 3 }}>
      <Typography variant="h6" sx={{ mb: 2 }}>
        Split-Screen Drag-and-Drop Dispatch Board
      </Typography>

      <DndContext sensors={sensors} collisionDetection={closestCorners} onDragStart={onDragStart} onDragEnd={onDragEnd}>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2.5 }}>
          {/* Unassigned pool */}
          <Stack spacing={1.25} sx={{ minWidth: 0 }}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', minHeight: 40 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                Unassigned Shipments Pool
              </Typography>
              <Chip size="small" label={pool.length} />
            </Stack>

            <SortableContext items={poolIds} strategy={verticalListSortingStrategy}>
              <DropZone id={POOL_ID} emptyLabel="All shipments are assigned. Drag a stop here to return it to the pool.">
                {pool.length ? (
                  <Stack spacing={1}>
                    {pool.map((s) => (
                      <SortableCard key={s.trackingId} shipment={s} />
                    ))}
                  </Stack>
                ) : null}
              </DropZone>
            </SortableContext>
          </Stack>

          {/* Driver queue */}
          <Stack spacing={1.25} sx={{ minWidth: 0 }}>
            <Stack
              direction="row"
              spacing={1.5}
              useFlexGap
              sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}
            >
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                  Active Driver Queue
                </Typography>
                <Chip size="small" color="primary" label={`${queue.length} stops · ${formatUsd(queueCod)}`} />
              </Stack>

              <FormControl size="small" sx={{ minWidth: 270 }}>
                <InputLabel id="driver-queue-select">Driver</InputLabel>
                <Select
                  labelId="driver-queue-select"
                  label="Driver"
                  value={driverId}
                  onChange={(e) => setDriverId(e.target.value)}
                  sx={{ '& .MuiSelect-select': { display: 'flex', alignItems: 'center', gap: 1 } }}
                >
                  {drivers.map((d) => (
                    <MenuItem key={d.uid} value={d.uid} sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                      <Typography variant="body2" component="span" noWrap sx={{ mr: 0.5 }}>
                        {d.displayName} ({d.email})
                      </Typography>
                      <RemainingBadge count={remainingByDriver[d.uid] ?? 0} />
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Stack>

            <SortableContext items={queueIds} strategy={verticalListSortingStrategy}>
              <DropZone id={QUEUE_ID} emptyLabel="Drag an unassigned shipment card here to assign it to this driver.">
                {queue.length ? (
                  <Stack spacing={1}>
                    {queue.map((s) => (
                      <SortableCard key={s.trackingId} shipment={s} />
                    ))}
                  </Stack>
                ) : null}
              </DropZone>
            </SortableContext>
          </Stack>
        </Box>

        <DragOverlay>{activeShipment ? <CardBody shipment={activeShipment} dragging /> : null}</DragOverlay>
      </DndContext>
    </Paper>
  );
}
