import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import CheckCircleOutlineRoundedIcon from '@mui/icons-material/CheckCircleOutlineRounded';
import DragIndicatorRoundedIcon from '@mui/icons-material/DragIndicatorRounded';
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import PaidOutlinedIcon from '@mui/icons-material/PaidOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import ReplayRoundedIcon from '@mui/icons-material/ReplayRounded';
import RouteOutlinedIcon from '@mui/icons-material/RouteOutlined';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  IconButton,
  Paper,
  Snackbar,
  Stack,
  Typography,
} from '@mui/material';
import { useState, type ReactNode } from 'react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import AppShell from '../../components/AppShell';
import { PriorityChip, StatusChip } from '../../components/Chips';
import ManifestDialog from '../../components/ManifestDialog';
import SeedGate from '../../components/SeedGate';
import TruncatedText from '../../components/TruncatedText';
import { selectAuth } from '../../features/auth/authSlice';
import { selectDriverKpis, selectDriverRoute } from '../../features/shipments/selectors';
import { markDelivered, markFailed, reopenStop, reorderRoute } from '../../features/shipments/shipmentsSlice';
import { monoFont } from '../../theme';
import type { Shipment } from '../../types';
import { formatUsd } from '../../utils/format';
import FailDialog from './FailDialog';

function KpiCard({ icon, label, value, tone }: { icon: ReactNode; label: string; value: string; tone: string }) {
  return (
    <Card>
      <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2, py: 2, '&:last-child': { pb: 2 } }}>
        <Box sx={{ width: 44, height: 44, borderRadius: 2.5, display: 'grid', placeItems: 'center', bgcolor: tone }}>
          {icon}
        </Box>
        <Box>
          <Typography variant="caption" color="text.secondary" sx={{ letterSpacing: 0.4, textTransform: 'uppercase' }}>
            {label}
          </Typography>
          <Typography variant="h4" sx={{ fontFamily: monoFont, lineHeight: 1.2 }}>
            {value}
          </Typography>
        </Box>
      </CardContent>
    </Card>
  );
}

function StopCard({
  shipment,
  index,
  onViewManifest,
  onDeliver,
  onFail,
  onUndo,
}: {
  shipment: Shipment;
  index: number;
  onViewManifest: () => void;
  onDeliver: () => void;
  onFail: () => void;
  onUndo: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: shipment.trackingId,
  });

  const delivered = shipment.status === 'Delivered';
  const failed = shipment.status === 'Failed';
  const name = `${shipment.recipient.firstName} ${shipment.recipient.lastName}`;
  const addressLine = `${shipment.address.street}, ${shipment.address.city}, ${shipment.address.state} ${shipment.address.postalCode} · Phone: ${shipment.recipient.phone}`;

  return (
    <Paper
      ref={setNodeRef}
      variant="outlined"
      style={{ transform: CSS.Transform.toString(transform), transition }}
      sx={{
        p: 2,
        borderRadius: 3,
        opacity: isDragging ? 0.5 : 1,
        bgcolor: delivered ? '#F0FDF4' : failed ? '#FFF5F5' : 'background.paper',
        borderColor: delivered ? '#86EFAC' : failed ? '#FECACA' : 'divider',
      }}
    >
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} sx={{ alignItems: { xs: 'stretch', md: 'center' } }}>
        <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', flex: 1, minWidth: 0 }}>
          <IconButton
            size="small"
            aria-label={`Drag to reorder ${shipment.trackingId}`}
            sx={{ cursor: 'grab' }}
            {...attributes}
            {...listeners}
          >
            <DragIndicatorRoundedIcon fontSize="small" />
          </IconButton>

          <Box
            sx={{
              width: 28,
              height: 28,
              borderRadius: '50%',
              display: 'grid',
              placeItems: 'center',
              bgcolor: delivered ? 'success.main' : failed ? 'error.main' : 'primary.main',
              color: '#fff',
              fontFamily: monoFont,
              fontWeight: 700,
              fontSize: 12,
              flexShrink: 0,
            }}
          >
            {index + 1}
          </Box>

          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
              <Typography variant="subtitle1" sx={{ fontFamily: monoFont, fontWeight: 700 }}>
                {shipment.trackingId}
              </Typography>
              <Typography variant="subtitle1" sx={{ fontWeight: 600 }} noWrap>
                · {name}
              </Typography>
              <PriorityChip priority={shipment.priority} />
              <Typography variant="subtitle2" sx={{ fontFamily: monoFont }}>
                COD: {formatUsd(shipment.codAmount)}
              </Typography>
            </Stack>
            <TruncatedText text={addressLine} color="text.secondary" />
            {failed && shipment.driverNote && (
              <Typography variant="caption" color="error.main" sx={{ fontWeight: 600 }}>
                Failure note: {shipment.driverNote}
              </Typography>
            )}
          </Box>
        </Stack>

        <Stack
          direction="row"
          spacing={1}
          useFlexGap
          sx={{ alignItems: 'center', justifyContent: 'flex-end', flexWrap: 'wrap' }}
        >
          <Button
            size="small"
            variant="outlined"
            color="inherit"
            startIcon={<ReceiptLongOutlinedIcon fontSize="small" />}
            onClick={onViewManifest}
            sx={{ borderColor: 'divider' }}
          >
            Manifest ({shipment.items.length})
          </Button>

          {shipment.status === 'Out for Delivery' ? (
            <>
              <Chip
                label="Deliver"
                color="success"
                icon={<CheckCircleOutlineRoundedIcon />}
                clickable
                onClick={onDeliver}
              />
              <Chip
                label="Fail"
                color="error"
                variant="outlined"
                icon={<ErrorOutlineRoundedIcon />}
                clickable
                onClick={onFail}
              />
            </>
          ) : (
            <>
              <StatusChip
                status={shipment.status}
                label={delivered ? `Delivered · COD Collected (${formatUsd(shipment.codAmount)})` : 'Failed'}
              />
              <Button size="small" startIcon={<ReplayRoundedIcon />} onClick={onUndo}>
                Undo
              </Button>
            </>
          )}
        </Stack>
      </Stack>
    </Paper>
  );
}

export default function WorkspacePage() {
  const dispatch = useAppDispatch();
  const { uid } = useAppSelector(selectAuth);
  const route = useAppSelector((s) => selectDriverRoute(s, uid));
  const kpis = useAppSelector((s) => selectDriverKpis(s, uid));

  const [manifestId, setManifestId] = useState<string | null>(null);
  const [failTarget, setFailTarget] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const ids = route.map((s) => s.trackingId);

  const onDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const toIndex = ids.indexOf(String(over.id));
    if (toIndex >= 0) dispatch(reorderRoute({ id: String(active.id), toIndex }));
  };

  return (
    <AppShell>
      <SeedGate>
        <Stack spacing={3}>
          <Alert severity="info" sx={{ borderRadius: 2 }}>
            Driver Workspace · Drag stops vertically to sequence your route, inspect manifests, and mark each delivery
            outcome.
          </Alert>

          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' }, gap: 2 }}>
            <KpiCard
              icon={<RouteOutlinedIcon color="primary" />}
              label="Assigned Stops"
              value={String(kpis.assigned)}
              tone="#EFF4FF"
            />
            <KpiCard
              icon={<CheckCircleOutlineRoundedIcon color="success" />}
              label="Completed Deliveries"
              value={`${kpis.completed} / ${kpis.assigned}`}
              tone="#C5FFCA"
            />
            <KpiCard
              icon={<PaidOutlinedIcon color="warning" />}
              label="Remaining COD Cash"
              value={formatUsd(kpis.remainingCod)}
              tone="#FFDCC3"
            />
          </Box>

          <Stack spacing={1.5}>
            <Box>
              <Typography variant="h6">My Assigned Route Sequence (Drag &amp; Drop to Reorder)</Typography>
              <Typography variant="caption" color="text.secondary">
                Synced live with Redux Store
              </Typography>
            </Box>

            {route.length === 0 ? (
              <Paper variant="outlined" sx={{ p: 5, borderRadius: 3, textAlign: 'center' }}>
                <LocalShippingOutlinedIcon sx={{ fontSize: 40, color: 'text.disabled', mb: 1 }} />
                <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                  No stops assigned yet
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Your dispatch manager will drag shipments into your queue from the /admin console.
                </Typography>
              </Paper>
            ) : (
              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
                <SortableContext items={ids} strategy={verticalListSortingStrategy}>
                  <Stack spacing={1.5}>
                    {route.map((s, i) => (
                      <StopCard
                        key={s.trackingId}
                        shipment={s}
                        index={i}
                        onViewManifest={() => setManifestId(s.trackingId)}
                        onDeliver={() => {
                          dispatch(markDelivered(s.trackingId));
                          setToast(`${s.trackingId} marked as Delivered`);
                        }}
                        onFail={() => setFailTarget(s.trackingId)}
                        onUndo={() => dispatch(reopenStop(s.trackingId))}
                      />
                    ))}
                  </Stack>
                </SortableContext>
              </DndContext>
            )}
          </Stack>
        </Stack>

        <ManifestDialog
          shipment={manifestId ? (route.find((s) => s.trackingId === manifestId) ?? null) : null}
          onClose={() => setManifestId(null)}
        />

        <FailDialog
          key={failTarget ?? 'closed'}
          trackingId={failTarget}
          onClose={() => setFailTarget(null)}
          onConfirm={(note) => {
            if (!failTarget) return;
            dispatch(markFailed({ id: failTarget, note }));
            setToast(`${failTarget} marked as Failed`);
            setFailTarget(null);
          }}
        />

        <Snackbar
          open={Boolean(toast)}
          autoHideDuration={2600}
          onClose={() => setToast(null)}
          message={toast}
        />
      </SeedGate>
    </AppShell>
  );
}
