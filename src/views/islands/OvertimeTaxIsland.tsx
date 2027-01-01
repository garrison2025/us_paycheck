import React from 'react';
import { IslandManifestShell, navigateMpa } from '../../components/IslandManifestShell';
import { OvertimeTaxPage } from '../OvertimeTipsPages';

export function OvertimeTaxIsland() {
  return (
    <IslandManifestShell>
      {({ clientSearch, syncNonce }) => (
        <OvertimeTaxPage
          searchQuery={clientSearch}
          navSyncNonce={syncNonce}
          onNavigate={navigateMpa}
        />
      )}
    </IslandManifestShell>
  );
}
