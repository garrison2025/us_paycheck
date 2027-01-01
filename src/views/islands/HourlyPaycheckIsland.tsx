import React from 'react';
import { IslandManifestShell, navigateMpa } from '../../components/IslandManifestShell';
import { HourlyPaycheckPage } from '../IntentLandingPages';

export function HourlyPaycheckIsland() {
  return (
    <IslandManifestShell>
      {({ clientSearch, syncNonce }) => (
        <HourlyPaycheckPage
          urlSearch={clientSearch}
          modeSyncNonce={syncNonce}
          onNavigate={navigateMpa}
        />
      )}
    </IslandManifestShell>
  );
}
