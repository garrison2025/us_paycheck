import React from 'react';
import { IslandManifestShell, navigateMpa } from '../../components/IslandManifestShell';
import { ContractorPage } from '../ContractorPage';

export function ContractorIsland() {
  return (
    <IslandManifestShell>
      {() => <ContractorPage onNavigate={navigateMpa} />}
    </IslandManifestShell>
  );
}
