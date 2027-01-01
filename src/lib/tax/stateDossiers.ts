import { STATE_DOSSIERS_A } from './stateDossiersA';
import { STATE_DOSSIERS_B } from './stateDossiersB';
import type { StateDossierBuilder, StateEditorialDossier } from './stateDossiersTypes';
import type { StateCode, SupportedTaxYear } from './types';

export type {
  StateEditorialDossier,
  StateLayoutArchetype,
  StatePayStubCheckpoint,
} from './stateDossiersTypes';

const ALL_STATE_DOSSIERS: Record<StateCode, StateDossierBuilder> = {
  ...STATE_DOSSIERS_A,
  ...STATE_DOSSIERS_B,
};

/**
 * Returns the independently researched editorial dossier for any of the 51 US jurisdictions
 * (50 states + Washington, D.C.) for the active tax year (2026 or 2027).
 */
export function getStateDossier(
  stateCode: StateCode,
  taxYear: SupportedTaxYear
): StateEditorialDossier {
  const dossier = ALL_STATE_DOSSIERS[stateCode](taxYear);
  if (taxYear !== 2027 || stateCode !== 'CA') return dossier;
  // The CASDI rate also appears in example costs and the questions.
  return JSON.parse(JSON.stringify(dossier)
    .replaceAll('1.30%', '1.40%').replaceAll('$2,600/year', '$2,800/year')
    .replaceAll('$6,500/year', '$7,000/year'));
}
