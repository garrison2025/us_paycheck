import React from 'react';
import { IslandManifestShell, navigateMpa } from '../../components/IslandManifestShell';
import { ComparePage } from '../ComparePage';

export function CompareIsland() {
  return (
    <IslandManifestShell>
      {({ clientSearch, syncNonce }) => (
        <ComparePage
          searchQuery={clientSearch}
          navSyncNonce={syncNonce}
          onNavigate={navigateMpa}
        />
      )}
    </IslandManifestShell>
  );
}
