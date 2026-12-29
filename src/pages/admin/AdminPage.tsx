import { Alert, Stack } from '@mui/material';
import AppShell from '../../components/AppShell';
import SeedGate from '../../components/SeedGate';
import DispatchBoard from './DispatchBoard';
import MasterTable from './MasterTable';

export default function AdminPage() {
  return (
    <AppShell>
      <SeedGate>
        <Stack spacing={3}>
          <Alert severity="info" sx={{ borderRadius: 2 }}>
            Dispatcher Control Center · Drag unassigned shipments into a driver queue, or manage priority, driver and
            status from the master table below.
          </Alert>
          <DispatchBoard />
          <MasterTable />
        </Stack>
      </SeedGate>
    </AppShell>
  );
}
