import React from 'react';
import { IslandManifestShell, navigateMpa } from '../../components/IslandManifestShell';
import { ContractorPage } from '../ContractorPage';

export function ContractorIsland() {
  return (
    <IslandManifestShell>
      {({ clientSearch, syncNonce }) => (
        <ContractorPage
          searchQuery={clientSearch}
          navSyncNonce={syncNonce}
          onNavigate={navigateMpa}
        />
      )}
    </IslandManifestShell>
  );
}
