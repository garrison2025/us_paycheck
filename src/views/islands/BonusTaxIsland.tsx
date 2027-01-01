import React from 'react';
import { IslandManifestShell, navigateMpa } from '../../components/IslandManifestShell';
import { BonusTaxPage } from '../BonusTaxPage';

export function BonusTaxIsland() {
  return (
    <IslandManifestShell>
      {({ clientSearch, syncNonce }) => (
        <BonusTaxPage
          searchQuery={clientSearch}
          navSyncNonce={syncNonce}
          onNavigate={navigateMpa}
        />
      )}
    </IslandManifestShell>
  );
}
