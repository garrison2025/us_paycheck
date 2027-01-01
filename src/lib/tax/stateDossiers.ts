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
  return ALL_STATE_DOSSIERS[stateCode](taxYear);
}
