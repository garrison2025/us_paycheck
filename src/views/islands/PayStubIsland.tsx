import React from 'react';
import { IslandManifestShell, navigateMpa } from '../../components/IslandManifestShell';
import { PayStubCalculatorPage } from '../IntentLandingPages';

export function PayStubIsland() {
  return (
    <IslandManifestShell>
      {({ clientSearch, syncNonce }) => (
        <PayStubCalculatorPage
          urlSearch={clientSearch}
          modeSyncNonce={syncNonce}
          onNavigate={navigateMpa}
        />
      )}
    </IslandManifestShell>
  );
}
