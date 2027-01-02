import React from 'react';
import { IslandManifestShell, navigateMpa } from '../../components/IslandManifestShell';
import { W4CalculatorPage } from '../W4CalculatorPage';

export function W4CalculatorIsland() {
  return (
    <IslandManifestShell>
      {({ clientSearch, syncNonce }) => (
        <W4CalculatorPage
          searchQuery={clientSearch}
          navSyncNonce={syncNonce}
          onNavigate={navigateMpa}
        />
      )}
    </IslandManifestShell>
  );
}
