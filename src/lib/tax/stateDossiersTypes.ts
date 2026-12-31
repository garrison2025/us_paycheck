import type { StateFaqItem } from './stateFaq';
import type { StateCode, SupportedTaxYear } from './types';

export type StateLayoutArchetype =
  | 'zero_tax_focus'
  | 'mandatory_leave_focus'
  | 'metro_local_focus'
  | 'reciprocity_corridor'
  | 'rate_reform_focus'
  | 'progressive_bracket_focus';

export interface StatePayStubCheckpoint {
  title: string;
  detail: string;
}

export interface StateEditorialDossier {
  code: StateCode;
  layoutArchetype: StateLayoutArchetype;
  /** Short editorial thesis displayed beneath H1 (distinct from summaryNote) */
  heroLead: string;
  /** Journal-style kicker above the main editorial research module */
  editorialKicker: string;
  /** Bespoke headline for the state's editorial analysis section */
  editorialHeading: string;
  /** Primary researched analysis paragraph */
  researchLead: string;
  /** Secondary researched analysis paragraph covering payroll mechanics & legislative shifts */
  researchBody: string;
  /** Official state withholding certificate form (or federal W-4 only for 0% states) */
  withholdingForm: string;
  /** State supplemental / bonus withholding guidance */
  supplementalBonusNote: string;
  /** Optional spotlight card title & copy tailored to the layoutArchetype */
  spotlightTitle: string;
  spotlightBody: string;
  /** 3 state-specific pay stub audit checkpoints */
  checkpoints: [StatePayStubCheckpoint, StatePayStubCheckpoint, StatePayStubCheckpoint];
  /** Custom wage table heading & context tailored to local earnings & bracket jumps */
  benchmarkHeading: string;
  benchmarkCaption: string;
  referenceSalaries: [number, number, number, number, number];
  referenceHourlyRates: [number, number, number, number, number];
  /** Bespoke FAQ section heading */
  faqHeading: string;
  /** 4 independently researched, state-specific Q&A items (zero cloned templates) */
  faqs: [StateFaqItem, StateFaqItem, StateFaqItem, StateFaqItem];
  /** Bespoke, non-repetitive SERP metadata (45-68 char title, 120-162 char description) */
  seoTitle: string;
  seoDescription: string;
  alternateNames: string[];
  featureList: string[];
}

export type StateDossierBuilder = (taxYear: SupportedTaxYear) => StateEditorialDossier;
