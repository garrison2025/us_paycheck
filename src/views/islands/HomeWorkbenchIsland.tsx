import React from 'react';
import {
  IslandManifestShell,
  syncModeQueryInPlace,
} from '../../components/IslandManifestShell';
import { PaycheckWorkbench } from '../../components/PaycheckWorkbench';

export function HomeWorkbenchIsland() {
  return (
    <IslandManifestShell>
      {({ clientSearch, syncNonce }) => (
        <PaycheckWorkbench
          initialStateCode="TX"
          initialMode="stub"
          urlSearch={clientSearch}
          modeSyncNonce={syncNonce}
          onModeChange={syncModeQueryInPlace}
        />
      )}
    </IslandManifestShell>
  );
}
