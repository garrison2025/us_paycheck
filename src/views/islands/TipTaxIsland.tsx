import React from 'react';
import { IslandManifestShell, navigateMpa } from '../../components/IslandManifestShell';
import { TipTaxPage } from '../OvertimeTipsPages';

export function TipTaxIsland() {
  return (
    <IslandManifestShell>
      {({ clientSearch, syncNonce }) => (
        <TipTaxPage
          searchQuery={clientSearch}
          navSyncNonce={syncNonce}
          onNavigate={navigateMpa}
        />
      )}
    </IslandManifestShell>
  );
}
