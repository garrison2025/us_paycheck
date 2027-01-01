import React from 'react';
import { IslandManifestShell, navigateMpa } from '../../components/IslandManifestShell';
import { NetToGrossPage } from '../IntentLandingPages';

export function NetToGrossIsland() {
  return (
    <IslandManifestShell>
      {({ clientSearch, syncNonce }) => (
        <NetToGrossPage
          urlSearch={clientSearch}
          modeSyncNonce={syncNonce}
          onNavigate={navigateMpa}
        />
      )}
    </IslandManifestShell>
  );
}
