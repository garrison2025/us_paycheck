import React from 'react';
import { navigateMpa } from '../../components/IslandManifestShell';
import { MethodologyView } from '../MethodologyView';

export function MethodologyIsland() {
  return <MethodologyView onNavigate={navigateMpa} />;
}
