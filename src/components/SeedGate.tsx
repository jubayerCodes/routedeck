import { Alert, Button, Skeleton, Stack } from '@mui/material';
import { useEffect, type ReactNode } from 'react';
import { useAppDispatch, useAppSelector } from '../app/hooks';
import { selectAllShipments, selectSeedError, selectSeedStatus } from '../features/shipments/selectors';
import { seedShipments } from '../features/shipments/shipmentsSlice';

/** Seeds from DummyJSON when the store is empty and renders loading / error states around its children. */
export default function SeedGate({ children }: { children: ReactNode }) {
  const dispatch = useAppDispatch();
  const status = useAppSelector(selectSeedStatus);
  const error = useAppSelector(selectSeedError);
  const hasData = useAppSelector((s) => selectAllShipments(s).length > 0);

  useEffect(() => {
    void dispatch(seedShipments());
  }, [dispatch]);

  if (hasData) return <>{children}</>;

  if (status === 'failed') {
    return (
      <Alert
        severity="error"
        action={
          <Button color="inherit" size="small" onClick={() => dispatch(seedShipments())}>
            Retry
          </Button>
        }
      >
        {error ?? 'Could not load shipments.'}
      </Alert>
    );
  }

  return (
    <Stack spacing={2} aria-busy="true" aria-label="Loading shipments">
      <Skeleton variant="rounded" height={90} />
      <Skeleton variant="rounded" height={260} />
      <Skeleton variant="rounded" height={320} />
    </Stack>
  );
}
