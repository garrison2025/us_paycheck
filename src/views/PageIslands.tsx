import React from 'react';
import {
  IslandManifestShell,
  navigateMpa,
  syncModeQueryInPlace,
} from '../components/IslandManifestShell';
import { PaycheckWorkbench } from '../components/PaycheckWorkbench';
import { BonusTaxPage } from './BonusTaxPage';
import { ComparePage } from './ComparePage';
import { ContractorPage } from './ContractorPage';
import {
  HourlyPaycheckPage,
  NetToGrossPage,
  PayStubCalculatorPage,
} from './IntentLandingPages';
import { MethodologyView } from './MethodologyView';
import { OvertimeTaxPage, TipTaxPage } from './OvertimeTipsPages';

export function HomeWorkbenchIsland() {
  return (
    <IslandManifestShell>
      {({ clientSearch, syncNonce }) => (
        <PaycheckWorkbench
          initialStateCode="TX"
          initialMode="stub"
          urlSearch={clientSearch}
          modeSyncNonce={syncNonce}
          onModeChange={syncModeQueryInPlace}
        />
      )}
    </IslandManifestShell>
  );
}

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

export function ContractorIsland() {
  return (
    <IslandManifestShell>
      {() => <ContractorPage onNavigate={navigateMpa} />}
    </IslandManifestShell>
  );
}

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

export function MethodologyIsland() {
  return <MethodologyView onNavigate={navigateMpa} />;
}
