export type HarmonicPresetId =
  | 'vfd_6p_bare'
  | 'vfd_6p_3pct'
  | 'vfd_6p_5pct'
  | 'rectifier_12p'
  | 'vfd_18p'
  | 'vfd_afe'
  | 'ups_smps'
  | 'custom';

export interface HarmonicSpectrumPct {
  h3: number;
  h5: number;
  h7: number;
  h9: number;
  h11: number;
  h13: number;
  h17: number;
  h19: number;
}

export interface HarmonicPreset {
  id: HarmonicPresetId;
  label: string;
  description: string;
  dpf: number;
  spectrum: HarmonicSpectrumPct;
}

/**
 * Typical harmonic current spectrum (% of fundamental I1) for industrial nonlinear loads & VFDs.
 */
export const HARMONIC_PRESETS: HarmonicPreset[] = [
  {
    id: 'vfd_6p_bare',
    label: '6-Pulse VFD (No Choke)',
    description: 'High 5th & 7th harmonics (typical 75–90% THDi)',
    dpf: 0.96,
    spectrum: { h3: 1.5, h5: 68, h7: 44, h9: 0.5, h11: 12, h13: 8, h17: 4, h19: 3 },
  },
  {
    id: 'vfd_6p_3pct',
    label: '6-Pulse VFD (3% Line Choke)',
    description: 'Standard industrial VFD with 3% AC reactor (~35–42% THDi)',
    dpf: 0.96,
    spectrum: { h3: 1.0, h5: 32, h7: 16, h9: 0.4, h11: 8.5, h13: 5.5, h17: 3.5, h19: 2.2 },
  },
  {
    id: 'vfd_6p_5pct',
    label: '6-Pulse VFD (5% Choke / DC Link)',
    description: 'Heavy-duty VFD with 5% equivalent impedance (~28–33% THDi)',
    dpf: 0.96,
    spectrum: { h3: 0.8, h5: 25, h7: 12, h9: 0.3, h11: 7, h13: 4.5, h17: 2.8, h19: 1.8 },
  },
  {
    id: 'rectifier_12p',
    label: '12-Pulse Rectifier / Drive',
    description: 'Phase-shifted transformer cancels 5th & 7th (~11–14% THDi)',
    dpf: 0.95,
    spectrum: { h3: 0.5, h5: 3.0, h7: 2.0, h9: 0.2, h11: 9.0, h13: 6.5, h17: 1.2, h19: 0.9 },
  },
  {
    id: 'vfd_18p',
    label: '18-Pulse VFD',
    description: 'Low-harmonic multi-pulse drive (~5–7% THDi)',
    dpf: 0.97,
    spectrum: { h3: 0.3, h5: 1.2, h7: 0.9, h9: 0.1, h11: 1.0, h13: 0.8, h17: 4.2, h19: 3.1 },
  },
  {
    id: 'vfd_afe',
    label: 'Active Front End (AFE)',
    description: 'IGBT regenerative front end (<5% THDi)',
    dpf: 0.99,
    spectrum: { h3: 0.2, h5: 2.2, h7: 1.8, h9: 0.1, h11: 1.4, h13: 1.1, h17: 0.8, h19: 0.7 },
  },
  {
    id: 'ups_smps',
    label: 'UPS / LED / IT SMPS Load',
    description: 'Dominant 3rd & 9th triplen harmonics (neutral overload risk)',
    dpf: 0.94,
    spectrum: { h3: 48, h5: 32, h7: 18, h9: 9, h11: 5, h13: 3.5, h17: 2, h19: 1.5 },
  },
];

export const HARMONIC_ORDERS: { key: keyof HarmonicSpectrumPct; order: number; triplen?: boolean }[] = [
  { key: 'h3', order: 3, triplen: true },
  { key: 'h5', order: 5 },
  { key: 'h7', order: 7 },
  { key: 'h9', order: 9, triplen: true },
  { key: 'h11', order: 11 },
  { key: 'h13', order: 13 },
  { key: 'h17', order: 17 },
  { key: 'h19', order: 19 },
];

export const STANDARD_AHF_RATINGS_A = [25, 30, 50, 60, 75, 100, 120, 150, 200, 250, 300, 400, 500, 600, 750, 900, 1000];

export interface HarmonicCalcInput {
  fundamentalCurrentA: number;
  maxDemandCurrentA: number;
  voltageV: number;
  frequencyHz: number;
  transformerKva: number;
  transformerZPct: number;
  capacitorBankKvar: number;
  displacementPf: number;
  targetThdPct: number;
  spectrum: HarmonicSpectrumPct;
}

export interface HarmonicOrderRow {
  order: number;
  key: keyof HarmonicSpectrumPct;
  pctOfI1: number;
  currentA: number;
  triplen: boolean;
  filteredPct: number;
}

export interface HarmonicCalcResult {
  thdIPct: number;
  tddPct: number;
  ieeeLimitTddPct: number;
  ieeeStatus: 'pass' | 'fail';
  iscOverIl: number;
  rmsCurrentA: number;
  harmonicCurrentTotalA: number;
  distortionFactor: number;
  truePowerFactor: number;
  kFactor: number;
  recommendedKClass: string;
  neutralTriplenCurrentA: number;
  estimatedThdVPct: number;
  thdVStatus: 'pass' | 'fail';
  // Resonance check
  resonanceOrder: number | null;
  resonanceRisk: 'none' | 'moderate' | 'high';
  resonanceNote: string;
  detunedReactorRec: string;
  // Filter sizing
  requiredAhfCurrentA: number;
  recommendedAhfRatingA: number;
  acLineChoke3PctMh: number;
  acLineChoke5PctMh: number;
  rows: HarmonicOrderRow[];
  formulaSymbolic: string;
  formulaSubstituted: string;
}

function r(v: number, d = 2): number {
  if (!Number.isFinite(v)) return 0;
  const f = Math.pow(10, d);
  return Math.round(v * f) / f;
}

export function getIeee519TddLimit(iscOverIl: number): number {
  if (iscOverIl < 20) return 5.0;
  if (iscOverIl < 50) return 8.0;
  if (iscOverIl < 100) return 12.0;
  if (iscOverIl < 1000) return 15.0;
  return 20.0;
}

export function calculateHarmonics(input: HarmonicCalcInput): HarmonicCalcResult {
  const i1 = Math.max(1, input.fundamentalCurrentA || 1);
  const il = Math.max(i1, input.maxDemandCurrentA || i1);
  const v = Math.max(100, input.voltageV || 415);
  const f = Math.max(45, input.frequencyHz || 50);
  const sTx = Math.max(10, input.transformerKva || 500);
  const zPct = Math.max(1, input.transformerZPct || 5);
  const dpf = Math.max(0.3, Math.min(1, input.displacementPf || 0.96));
  const targetThd = Math.max(1, Math.min(20, input.targetThdPct || 5));

  // Fundamental harmonic sums
  let sumSqRatio = 0; // sum (Ih/I1)^2 for h >= 2
  let sumH2SqRatio = 1; // includes fundamental h=1
  let triplenSq = 0;
  let weightedVoltageDistSq = 0;

  // Prospective short-circuit current at PCC (3-phase)
  const iTxFlc = (sTx * 1000) / (Math.sqrt(3) * v);
  const iScA = iTxFlc * (100 / zPct);
  const iscOverIl = iScA / il;
  const sScMva = (sTx / 1000) * (100 / zPct);

  // Source reactance per phase at fundamental frequency (Ohms)
  const xSourceOhm = ((zPct / 100) * v * v) / (sTx * 1000);
  const vPhase = v / Math.sqrt(3);

  const rawRows = HARMONIC_ORDERS.map(({ key, order, triplen }) => {
    const pct = Math.max(0, Number(input.spectrum[key]) || 0);
    const ratio = pct / 100;
    const iH = i1 * ratio;
    sumSqRatio += ratio * ratio;
    sumH2SqRatio += ratio * ratio * order * order;
    if (triplen) {
      triplenSq += iH * iH;
    }
    const vH = iH * order * xSourceOhm;
    weightedVoltageDistSq += vH * vH;
    return { order, key, pctOfI1: r(pct, 1), currentA: r(iH, 1), triplen: Boolean(triplen) };
  });

  const thdIRatio = Math.sqrt(sumSqRatio);
  const thdIPct = thdIRatio * 100;
  const rmsCurrentA = i1 * Math.sqrt(1 + sumSqRatio);
  const harmonicCurrentTotalA = i1 * thdIRatio;
  const tddPct = (harmonicCurrentTotalA / il) * 100;
  const ieeeLimitTddPct = getIeee519TddLimit(iscOverIl);
  const ieeeStatus = tddPct <= ieeeLimitTddPct ? 'pass' : 'fail';

  const distortionFactor = 1 / Math.sqrt(1 + sumSqRatio);
  const truePowerFactor = dpf * distortionFactor;

  // IEEE C57.110 Transformer K-Factor
  const kFactor = sumH2SqRatio / (1 + sumSqRatio);
  let recommendedKClass = 'Standard (K-1 / K-4)';
  if (kFactor > 13) recommendedKClass = 'K-20 Converter-Duty Transformer';
  else if (kFactor > 9) recommendedKClass = 'K-13 Harmonic-Rated Transformer';
  else if (kFactor > 4) recommendedKClass = 'K-9 or K-13 Recommended';
  else if (kFactor > 2.2) recommendedKClass = 'K-4 Recommended';

  // Neutral current estimate for balanced 3-phase 4-wire triplen harmonics (3 × RMS triplen)
  const neutralTriplenCurrentA = 3 * Math.sqrt(triplenSq);

  // Estimated Voltage THD at PCC (%)
  const estimatedThdVPct = (Math.sqrt(weightedVoltageDistSq) / vPhase) * 100;
  const thdVStatus = estimatedThdVPct <= 5.0 ? 'pass' : 'fail';

  // Parallel Resonance check if capacitor bank > 0
  let resonanceOrder: number | null = null;
  let resonanceRisk: 'none' | 'moderate' | 'high' = 'none';
  let resonanceNote = 'No un-detuned capacitor bank entered.';
  let detunedReactorRec = 'If installing APFC capacitors with VFD loads, always use 7% (189 Hz) or 14% (134 Hz) detuned reactors.';

  if (input.capacitorBankKvar > 0) {
    const qcMvar = input.capacitorBankKvar / 1000;
    const hr = Math.sqrt(sScMva / qcMvar);
    resonanceOrder = r(hr, 2);
    const dominantOrders = [5, 7, 11, 13];
    const nearest = dominantOrders.reduce((best, o) =>
      Math.abs(hr - o) < Math.abs(hr - best) ? o : best
    );
    const delta = Math.abs(hr - nearest);
    if (delta <= 0.65) {
      resonanceRisk = 'high';
      resonanceNote = `Danger: Parallel resonance at h = ${resonanceOrder} is close to the ${nearest}th harmonic! High risk of capacitor overheating or tripping.`;
    } else if (delta <= 1.2 || (hr >= 2.7 && hr <= 3.3)) {
      resonanceRisk = 'moderate';
      resonanceNote = `Caution: Parallel resonance at h = ${resonanceOrder} may amplify nearby harmonic currents under partial load steps.`;
    } else {
      resonanceRisk = 'none';
      resonanceNote = `Resonance order h = ${resonanceOrder} is clear of major 5th/7th/11th/13th peaks at full step.`;
    }
    const hasHigh3rd = (input.spectrum.h3 || 0) >= 15;
    detunedReactorRec = hasHigh3rd
      ? `14% detuned reactor (~${r(f * Math.sqrt(1 / 0.14), 0)} Hz) recommended due to strong 3rd harmonic content.`
      : `7% detuned reactor (~${r(f * Math.sqrt(1 / 0.07), 0)} Hz) recommended to block resonance below the 5th harmonic.`;
  }

  // Active Harmonic Filter (AHF) sizing to reduce THDi down to targetThdPct
  const targetRatio = targetThd / 100;
  const ahfNeededRaw =
    thdIRatio > targetRatio
      ? i1 * Math.sqrt(Math.max(0, sumSqRatio - targetRatio * targetRatio)) * 1.15 // 15% safety margin
      : 0;
  const recommendedAhfRatingA =
    ahfNeededRaw <= 0
      ? 0
      : STANDARD_AHF_RATINGS_A.find((s) => s >= ahfNeededRaw) ?? Math.ceil(ahfNeededRaw / 100) * 100;

  // AC input line choke (inductance mH per phase) for single VFD feeder at I1
  const acLineChoke3PctMh = (0.03 * vPhase) / (2 * Math.PI * f * i1) * 1000;
  const acLineChoke5PctMh = (0.05 * vPhase) / (2 * Math.PI * f * i1) * 1000;

  // Attenuated spectrum preview after target AHF
  const attenFactor = thdIPct > targetThd ? targetThd / thdIPct : 1;
  const rows: HarmonicOrderRow[] = rawRows.map((row) => ({
    ...row,
    filteredPct: r(row.pctOfI1 * attenFactor, 1),
  }));

  return {
    thdIPct: r(thdIPct, 1),
    tddPct: r(tddPct, 1),
    ieeeLimitTddPct,
    ieeeStatus,
    iscOverIl: r(iscOverIl, 1),
    rmsCurrentA: r(rmsCurrentA, 1),
    harmonicCurrentTotalA: r(harmonicCurrentTotalA, 1),
    distortionFactor: r(distortionFactor, 3),
    truePowerFactor: r(truePowerFactor, 3),
    kFactor: r(kFactor, 2),
    recommendedKClass,
    neutralTriplenCurrentA: r(neutralTriplenCurrentA, 1),
    estimatedThdVPct: r(estimatedThdVPct, 2),
    thdVStatus,
    resonanceOrder,
    resonanceRisk,
    resonanceNote,
    detunedReactorRec,
    requiredAhfCurrentA: r(ahfNeededRaw, 1),
    recommendedAhfRatingA,
    acLineChoke3PctMh: r(acLineChoke3PctMh, 3),
    acLineChoke5PctMh: r(acLineChoke5PctMh, 3),
    rows,
    formulaSymbolic: 'THD_I = √(Σ I_h²) / I₁ × 100%,   I_AHF = I₁√(THD_cur² − THD_tgt²) × 1.15',
    formulaSubstituted: `THD_I = ${r(harmonicCurrentTotalA, 1)} / ${i1} × 100 = ${r(thdIPct, 1)}%,  I_AHF ≈ ${r(ahfNeededRaw, 1)} A (→ ${recommendedAhfRatingA} A std)`,
  };
}
