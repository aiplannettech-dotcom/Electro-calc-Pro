export type Language = 'en' | 'hi' | 'mr';

export type PhaseType = '1p' | '3p';
export type ConductorMaterial = 'copper' | 'aluminium';
export type InsulationType = 'pvc' | 'xlpe';
export type InstallationMethod = 'air_tray' | 'conduit' | 'buried_direct' | 'buried_duct';
export type CoreCount = '1c' | '2c' | '3c' | '3.5c' | '4c';
export type StartingMethod = 'dol' | 'star_delta' | 'soft_starter' | 'vfd';

export type PlanTier = 'free' | 'premium';
export type UserRole = 'user' | 'admin';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  role: UserRole;
  plan: PlanTier;
  planBillingCycle: 'none' | 'monthly' | 'yearly';
  planExpiresAtMs?: number;
  preferredLanguage: Language;
  favorites: string[];
  savedCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SavedCalculation {
  id: string;
  ownerId: string;
  calculatorId: string;
  calculatorTitle: string;
  summary: string;
  notes: string;
  formula: string;
  standardRef: string;
  inputs: Record<string, string | number | boolean>;
  results: Record<string, string | number | boolean>;
  createdAtMs: number;
}

export type FormulaCategory =
  | 'single_phase'
  | 'three_phase'
  | 'motor'
  | 'cable'
  | 'transformer'
  | 'power_factor'
  | 'protection'
  | 'fundamentals';

export interface FormulaEntry {
  formulaId: string;
  title: string;
  category: FormulaCategory;
  equation: string;
  explanation: string;
  example: string;
  units: string;
  standardRef: string;
  isPremium: boolean;
}

export interface PricingConfig {
  monthlyPriceInr: number;
  yearlyPriceInr: number;
  currency: 'INR' | 'USD';
  freeHistoryLimit: number;
  premiumHeadline: string;
  upiId?: string;
  upiPayeeName?: string;
}

export interface StandardsConfig {
  standardsVersion: string;
  copperTempRef: number;
  aluminiumTempRef: number;
  defaultVoltage1P: number;
  defaultVoltage3P: number;
  defaultFrequencyHz: number;
  defaultPowerFactor: number;
  maxVoltageDropLightingPct: number;
  maxVoltageDropPowerPct: number;
  copperAmpacityOverrides: Record<string, number>;
  aluminiumAmpacityOverrides: Record<string, number>;
}

export interface SubscriptionRequest {
  id: string;
  ownerId: string;
  userEmail: string;
  displayName: string;
  billingCycle: 'monthly' | 'yearly';
  amountInr: number;
  status: 'pending' | 'approved' | 'rejected';
  transactionNote: string;
  proofImageDataUrl?: string;
  createdAtMs: number;
}

export type NavSectionId =
  | 'home'
  | 'motor'
  | 'aluminium-cable'
  | 'copper-cable'
  | 'power'
  | 'power-factor'
  | 'load'
  | 'transformer'
  | 'voltage-drop'
  | 'busbar'
  | 'harmonics'
  | 'solar'
  | 'boq-builder'
  | 'utilities'
  | 'formulas'
  | 'saved'
  | 'plans'
  | 'admin'
  | 'profile'
  | 'legal';

export interface CalcMeta {
  id: string;
  titleKey: string;
  defaultTitle: string;
  description: string;
  group: 'core' | 'utility';
  isPremium: boolean;
  standardRef: string;
  navSection: NavSectionId;
  utilityId?: string;
}

export interface ReportPayload {
  calculatorTitle: string;
  standardRef: string;
  summary: string;
  inputs: { label: string; value: string }[];
  results: { label: string; value: string; unit?: string; highlight?: boolean }[];
  formula: string;
  substitutedFormula: string;
  assumptions: string[];
  safetyNotes: string[];
  notes?: string;
}

export interface PdfReportMetadata {
  projectName?: string;
  clientSite?: string;
  preparedBy?: string;
  checkedBy?: string;
  reportId?: string;
  revision?: string;
  notes?: string;
  includeSignOff?: boolean;
  includeSafetyDisclaimer?: boolean;
}

