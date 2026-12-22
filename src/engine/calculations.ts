import {
  ConductorMaterial,
  CoreCount,
  InstallationMethod,
  InsulationType,
  PhaseType,
  StandardsConfig,
  StartingMethod,
} from '../types/electro';
import {
  BASE_CABLE_TABLE,
  getBaseAmpacity,
  getConductorResistance,
  getCoreCountFactor,
  getGroupingFactor,
  getInstallationFactor,
  getSoilFactor,
  getTempDeratingFactor,
  STANDARD_DG_KVA,
  STANDARD_MCB_RATINGS,
  STANDARD_MCCB_RATINGS,
} from './standardsData';

export const HP_TO_KW = 0.745699872;
export const SQRT3 = Math.sqrt(3);

export function round(val: number, decimals = 2): number {
  if (!Number.isFinite(val)) return 0;
  const f = Math.pow(10, decimals);
  return Math.round(val * f) / f;
}

/* -------------------------------------------------------------------------- */
/* 1. Motor HP / KW to Current Calculator                                     */
/* -------------------------------------------------------------------------- */
export interface MotorCalcInput {
  powerValue: number;
  powerUnit: 'hp' | 'kw';
  phase: PhaseType;
  voltage: number;
  powerFactor: number;
  efficiencyPct: number;
  startingMethod: StartingMethod;
  ambientTempC: number;
}

export interface MotorCalcResult {
  hp: number;
  kwOutput: number;
  kwInput: number;
  kvaInput: number;
  flcAmps: number;
  startingCurrentLow: number;
  startingCurrentHigh: number;
  olrMin: number;
  olrMax: number;
  olrNote: string;
  indicativeCuSize: number;
  indicativeAlSize: number;
  cuDeratedAmps: number;
  alDeratedAmps: number;
  indicativeBreakerRange: string;
  formulaSymbolic: string;
  formulaSubstituted: string;
}

export function calculateMotor(input: MotorCalcInput, standards?: StandardsConfig): MotorCalcResult {
  const power = Math.max(0.05, input.powerValue || 0);
  const hp = input.powerUnit === 'hp' ? power : power / HP_TO_KW;
  const kwOutput = input.powerUnit === 'kw' ? power : power * HP_TO_KW;
  const eta = Math.max(0.2, Math.min(0.99, (input.efficiencyPct || 85) / 100));
  const pf = Math.max(0.2, Math.min(1.0, input.powerFactor || 0.85));
  const v = Math.max(50, input.voltage || (input.phase === '3p' ? 415 : 230));

  const kwInput = kwOutput / eta;
  const kvaInput = kwInput / pf;
  const wattsOut = kwOutput * 1000;

  const flcAmps =
    input.phase === '3p'
      ? wattsOut / (SQRT3 * v * pf * eta)
      : wattsOut / (v * pf * eta);

  let multLow = 5.5;
  let multHigh = 7.5;
  if (input.startingMethod === 'star_delta') {
    multLow = 1.9;
    multHigh = 2.6;
  } else if (input.startingMethod === 'soft_starter') {
    multLow = 2.5;
    multHigh = 3.5;
  } else if (input.startingMethod === 'vfd') {
    multLow = 1.0;
    multHigh = 1.5;
  }

  // OLR range (for Star-Delta, line OLR sees 0.58 * FLC if inside delta)
  const olrBase = input.startingMethod === 'star_delta' ? flcAmps * 0.58 : flcAmps;
  const olrMin = olrBase * 0.9;
  const olrMax = olrBase * 1.1;
  const olrNote =
    input.startingMethod === 'star_delta'
      ? 'If OLR is installed inside the delta/phase leg, set to 0.58 × FLC. For line-side OLR, set to 1.0 × FLC.'
      : 'Set thermal overload relay directly to nameplate Full Load Current (FLC) — verify trip class 10/20/30 for starting duration.';

  // Indicative cable sizing (1.25 × FLC continuous motor duty per IS/IEC, XLPE air tray at ambient)
  const requiredAmps = flcAmps * 1.25;
  const cuRec = findRecommendedCableSize('copper', requiredAmps, 'xlpe', 'air_tray', '3c', input.ambientTempC, 1, 1.5, standards);
  const alRec = findRecommendedCableSize('aluminium', requiredAmps, 'xlpe', 'air_tray', '3c', input.ambientTempC, 1, 1.5, standards);

  const breakerLow = Math.ceil(flcAmps * (input.startingMethod === 'dol' ? 1.5 : 1.25));
  const breakerHigh = Math.ceil(flcAmps * (input.startingMethod === 'dol' ? 2.5 : 1.75));
  const indicativeBreakerRange =
    flcAmps <= 63
      ? `Motor-duty MCCB / MPCB ~${breakerLow}–${breakerHigh} A (Type D / Mag trip coordinated with starting current)`
      : `Thermal-magnetic or LSIG MCCB ~${breakerLow}–${breakerHigh} A (verify Icu vs fault level)`;

  const formulaSymbolic =
    input.phase === '3p'
      ? 'I = (P_out × 1000) / (√3 × V × cosφ × η)'
      : 'I = (P_out × 1000) / (V × cosφ × η)';
  const formulaSubstituted =
    input.phase === '3p'
      ? `I = (${round(kwOutput, 2)} × 1000) / (1.732 × ${v} × ${pf} × ${round(eta, 3)}) = ${round(flcAmps, 2)} A`
      : `I = (${round(kwOutput, 2)} × 1000) / (${v} × ${pf} × ${round(eta, 3)}) = ${round(flcAmps, 2)} A`;

  return {
    hp: round(hp, 2),
    kwOutput: round(kwOutput, 2),
    kwInput: round(kwInput, 2),
    kvaInput: round(kvaInput, 2),
    flcAmps: round(flcAmps, 2),
    startingCurrentLow: round(flcAmps * multLow, 1),
    startingCurrentHigh: round(flcAmps * multHigh, 1),
    olrMin: round(olrMin, 2),
    olrMax: round(olrMax, 2),
    olrNote,
    indicativeCuSize: cuRec.size,
    indicativeAlSize: alRec.size,
    cuDeratedAmps: round(cuRec.deratedAmps, 1),
    alDeratedAmps: round(alRec.deratedAmps, 1),
    indicativeBreakerRange,
    formulaSymbolic,
    formulaSubstituted,
  };
}

/* -------------------------------------------------------------------------- */
/* 2 & 3. Cable Ampacity Calculator (Aluminium & Copper)                      */
/* -------------------------------------------------------------------------- */
export interface CableCalcInput {
  material: ConductorMaterial;
  size: number;
  cores: CoreCount;
  phase: PhaseType;
  voltage: number;
  powerFactor: number;
  insulation: InsulationType;
  method: InstallationMethod;
  ambientTempC: number;
  groupingCircuits: number;
  soilResistivity: number;
  lengthMeters: number;
}

export interface CableCalcResult {
  baseAmps: number;
  tempFactor: number;
  installFactor: number;
  coreFactor: number;
  groupingFactor: number;
  soilFactor: number;
  combinedDerating: number;
  deratedAmps: number;
  maxLoadKw1P: number;
  maxLoadKw3P: number;
  maxLoadKva: number;
  recommendedLoadKw: number;
  voltageDropVolts: number;
  voltageDropPct: number;
  rOhmPerKm: number;
  xOhmPerKm: number;
  maxProtectionRatingA: number;
  overridden: boolean;
  formulaSymbolic: string;
  formulaSubstituted: string;
}

export function calculateCableCapacity(
  input: CableCalcInput,
  standards?: StandardsConfig
): CableCalcResult {
  const { baseAmps, overridden } = getBaseAmpacity(
    input.material,
    input.size,
    input.insulation,
    input.method,
    standards
  );
  const tempFactor = getTempDeratingFactor(input.ambientTempC, input.insulation, input.method);
  const installFactor = getInstallationFactor(input.method);
  const coreFactor = getCoreCountFactor(input.cores);
  const groupingFactor = getGroupingFactor(input.groupingCircuits);
  const soilFactor = getSoilFactor(input.soilResistivity, input.method);
  const combinedDerating = tempFactor * installFactor * coreFactor * groupingFactor * soilFactor;
  const deratedAmps = baseAmps * combinedDerating;

  const pf = Math.max(0.2, Math.min(1.0, input.powerFactor || 0.85));
  const v = Math.max(50, input.voltage || (input.phase === '3p' ? 415 : 230));
  const v1P = input.phase === '1p' ? v : 230;
  const v3P = input.phase === '3p' ? v : 415;

  const maxLoadKw1P = (v1P * deratedAmps * pf) / 1000;
  const maxLoadKw3P = (SQRT3 * v3P * deratedAmps * pf) / 1000;
  const maxLoadKva =
    input.phase === '3p' ? (SQRT3 * v3P * deratedAmps) / 1000 : (v1P * deratedAmps) / 1000;
  const recommendedLoadKw = input.phase === '3p' ? maxLoadKw3P : maxLoadKw1P;

  const { rOhmPerKm, xOhmPerKm } = getConductorResistance(
    input.material,
    input.size,
    input.insulation
  );
  const sinPhi = Math.sqrt(Math.max(0, 1 - pf * pf));
  const lengthKm = Math.max(0, input.lengthMeters) / 1000;
  const factor = input.phase === '3p' ? SQRT3 : 2;
  const voltageDropVolts = factor * deratedAmps * lengthKm * (rOhmPerKm * pf + xOhmPerKm * sinPhi);
  const voltageDropPct = (voltageDropVolts / v) * 100;

  // IEC 60364 coordination ceiling: I_n <= I_Z
  const stdBreakers = [...STANDARD_MCB_RATINGS, ...STANDARD_MCCB_RATINGS].filter(
    (b) => b <= Math.floor(deratedAmps)
  );
  const maxProtectionRatingA = stdBreakers.length > 0 ? stdBreakers[stdBreakers.length - 1] : Math.floor(deratedAmps);

  const formulaSymbolic = 'I_z = I_b × k_temp × k_inst × k_core × k_group × k_soil';
  const formulaSubstituted = `I_z = ${baseAmps} × ${tempFactor} × ${installFactor} × ${coreFactor} × ${groupingFactor} × ${soilFactor} = ${round(deratedAmps, 1)} A`;

  return {
    baseAmps,
    tempFactor,
    installFactor,
    coreFactor,
    groupingFactor,
    soilFactor,
    combinedDerating: round(combinedDerating, 3),
    deratedAmps: round(deratedAmps, 1),
    maxLoadKw1P: round(maxLoadKw1P, 2),
    maxLoadKw3P: round(maxLoadKw3P, 2),
    maxLoadKva: round(maxLoadKva, 2),
    recommendedLoadKw: round(recommendedLoadKw, 2),
    voltageDropVolts: round(voltageDropVolts, 2),
    voltageDropPct: round(voltageDropPct, 2),
    rOhmPerKm,
    xOhmPerKm,
    maxProtectionRatingA,
    overridden,
    formulaSymbolic,
    formulaSubstituted,
  };
}

export function findRecommendedCableSize(
  material: ConductorMaterial,
  requiredAmps: number,
  insulation: InsulationType,
  method: InstallationMethod,
  cores: CoreCount,
  ambientTempC: number,
  groupingCircuits: number,
  soilResistivity: number,
  standards?: StandardsConfig,
  maxVdPct?: number,
  lengthMeters?: number,
  voltage?: number,
  phase?: PhaseType,
  pf?: number
): { size: number; deratedAmps: number; vdPct: number; runsNeeded: number } {
  for (const row of BASE_CABLE_TABLE) {
    const res = calculateCableCapacity(
      {
        material,
        size: row.size,
        cores,
        phase: phase ?? '3p',
        voltage: voltage ?? 415,
        powerFactor: pf ?? 0.85,
        insulation,
        method,
        ambientTempC,
        groupingCircuits,
        soilResistivity,
        lengthMeters: lengthMeters ?? 0,
      },
      standards
    );
    const ampOk = res.deratedAmps >= requiredAmps;
    // Check voltage drop using actual requiredAmps if requested
    let vdOk = true;
    let actualVdPct = res.voltageDropPct;
    if (maxVdPct && lengthMeters && lengthMeters > 0) {
      const vdRes = calculateVoltageDrop({
        material,
        size: row.size,
        lengthMeters,
        currentAmps: requiredAmps,
        voltage: voltage ?? 415,
        phase: phase ?? '3p',
        powerFactor: pf ?? 0.85,
        insulation,
      });
      actualVdPct = vdRes.dropPct;
      vdOk = vdRes.dropPct <= maxVdPct;
    }
    if (ampOk && vdOk) {
      return { size: row.size, deratedAmps: res.deratedAmps, vdPct: actualVdPct, runsNeeded: 1 };
    }
  }
  const largest = BASE_CABLE_TABLE[BASE_CABLE_TABLE.length - 1];
  const largestRes = calculateCableCapacity(
    {
      material,
      size: largest.size,
      cores,
      phase: phase ?? '3p',
      voltage: voltage ?? 415,
      powerFactor: pf ?? 0.85,
      insulation,
      method,
      ambientTempC,
      groupingCircuits,
      soilResistivity,
      lengthMeters: lengthMeters ?? 0,
    },
    standards
  );
  const runsNeeded = Math.max(2, Math.ceil(requiredAmps / Math.max(1, largestRes.deratedAmps)));
  return { size: largest.size, deratedAmps: largestRes.deratedAmps * runsNeeded, vdPct: largestRes.voltageDropPct / runsNeeded, runsNeeded };
}

/* -------------------------------------------------------------------------- */
/* 4. Electrical Power Calculator                                             */
/* -------------------------------------------------------------------------- */
export interface PowerCalcInput {
  mode: 'vi' | 'kw_pf' | 'kva_pf';
  phase: PhaseType;
  voltage: number;
  current: number;
  kw: number;
  kva: number;
  powerFactor: number;
}

export interface PowerCalcResult {
  kw: number;
  kva: number;
  kvar: number;
  current: number;
  phaseAngleDeg: number;
  formulaSymbolic: string;
  formulaSubstituted: string;
}

export function calculatePower(input: PowerCalcInput): PowerCalcResult {
  const v = Math.max(1, input.voltage || (input.phase === '3p' ? 415 : 230));
  const pf = Math.max(0.05, Math.min(1.0, input.powerFactor || 0.85));
  const mult = input.phase === '3p' ? SQRT3 : 1;

  let kva = 0;
  let kw = 0;
  let current = 0;
  let formulaSymbolic = '';
  let formulaSubstituted = '';

  if (input.mode === 'vi') {
    current = Math.max(0, input.current);
    kva = (mult * v * current) / 1000;
    kw = kva * pf;
    formulaSymbolic = input.phase === '3p' ? 'P = √3 × V × I × cosφ / 1000' : 'P = V × I × cosφ / 1000';
    formulaSubstituted = `P = ${input.phase === '3p' ? '1.732 × ' : ''}${v} × ${current} × ${pf} / 1000 = ${round(kw, 2)} kW`;
  } else if (input.mode === 'kw_pf') {
    kw = Math.max(0, input.kw);
    kva = kw / pf;
    current = (kva * 1000) / (mult * v);
    formulaSymbolic = input.phase === '3p' ? 'S = P / cosφ,  I = S × 1000 / (√3 × V)' : 'S = P / cosφ,  I = S × 1000 / V';
    formulaSubstituted = `S = ${kw} / ${pf} = ${round(kva, 2)} kVA,  I = ${round(current, 2)} A`;
  } else {
    kva = Math.max(0, input.kva);
    kw = kva * pf;
    current = (kva * 1000) / (mult * v);
    formulaSymbolic = 'P = S × cosφ,  Q = √(S² − P²)';
    formulaSubstituted = `P = ${kva} × ${pf} = ${round(kw, 2)} kW,  I = ${round(current, 2)} A`;
  }

  const kvar = Math.sqrt(Math.max(0, kva * kva - kw * kw));
  const phaseAngleDeg = (Math.acos(pf) * 180) / Math.PI;

  return {
    kw: round(kw, 2),
    kva: round(kva, 2),
    kvar: round(kvar, 2),
    current: round(current, 2),
    phaseAngleDeg: round(phaseAngleDeg, 2),
    formulaSymbolic,
    formulaSubstituted,
  };
}

/* -------------------------------------------------------------------------- */
/* 5. Power Factor & Correction Calculator                                    */
/* -------------------------------------------------------------------------- */
export interface PFCInput {
  mode: 'kw_kva' | 'kw_pf';
  kw: number;
  kva: number;
  existingPf: number;
  targetPf: number;
  voltage: number;
  phase: PhaseType;
  frequencyHz: number;
}

export interface PFCResult {
  existingPf: number;
  targetPf: number;
  existingKva: number;
  targetKva: number;
  existingKvar: number;
  targetKvar: number;
  requiredKvar: number;
  angle1Deg: number;
  angle2Deg: number;
  currentBeforeA: number;
  currentAfterA: number;
  currentReductionPct: number;
  capacitorMicroFarads: number;
  suggestedApfcSteps: string;
  formulaSymbolic: string;
  formulaSubstituted: string;
}

export function calculatePowerFactor(input: PFCInput): PFCResult {
  const kw = Math.max(0.1, input.kw || 1);
  let pf1 = input.existingPf;
  let kva1 = input.kva;

  if (input.mode === 'kw_kva') {
    kva1 = Math.max(kw, input.kva || kw);
    pf1 = Math.min(1, Math.max(0.1, kw / kva1));
  } else {
    pf1 = Math.min(0.999, Math.max(0.1, input.existingPf || 0.72));
    kva1 = kw / pf1;
  }

  const pf2 = Math.min(0.999, Math.max(pf1, input.targetPf || 0.98));
  const phi1 = Math.acos(pf1);
  const phi2 = Math.acos(pf2);
  const kvar1 = kw * Math.tan(phi1);
  const kvar2 = kw * Math.tan(phi2);
  const requiredKvar = Math.max(0, kvar1 - kvar2);
  const kva2 = kw / pf2;

  const v = Math.max(50, input.voltage || 415);
  const mult = input.phase === '3p' ? SQRT3 : 1;
  const currentBeforeA = (kva1 * 1000) / (mult * v);
  const currentAfterA = (kva2 * 1000) / (mult * v);
  const currentReductionPct = currentBeforeA > 0 ? ((currentBeforeA - currentAfterA) / currentBeforeA) * 100 : 0;

  // Capacitance per phase (Delta connection for 3-phase)
  const freq = Math.max(40, input.frequencyHz || 50);
  const omega = 2 * Math.PI * freq;
  const cFarads =
    input.phase === '3p'
      ? (requiredKvar * 1000) / (3 * omega * v * v) // per phase in Delta
      : (requiredKvar * 1000) / (omega * v * v);
  const capacitorMicroFarads = cFarads * 1e6;

  // Practical APFC bank recommendation
  const stdBank = [5, 10, 15, 20, 25, 30, 40, 50, 60, 75, 100, 125, 150, 200, 250, 300, 400, 500].find(
    (s) => s >= requiredKvar
  ) ?? Math.ceil(requiredKvar / 50) * 50;
  const suggestedApfcSteps =
    requiredKvar <= 1
      ? 'No capacitor bank required'
      : `${stdBank} kVAR APFC Panel (e.g., 4–8 stepped banks, detuned 7% reactor if harmonic loads/VFDs exist)`;

  return {
    existingPf: round(pf1, 3),
    targetPf: round(pf2, 3),
    existingKva: round(kva1, 2),
    targetKva: round(kva2, 2),
    existingKvar: round(kvar1, 2),
    targetKvar: round(kvar2, 2),
    requiredKvar: round(requiredKvar, 2),
    angle1Deg: round((phi1 * 180) / Math.PI, 2),
    angle2Deg: round((phi2 * 180) / Math.PI, 2),
    currentBeforeA: round(currentBeforeA, 2),
    currentAfterA: round(currentAfterA, 2),
    currentReductionPct: round(currentReductionPct, 1),
    capacitorMicroFarads: round(capacitorMicroFarads, 1),
    suggestedApfcSteps,
    formulaSymbolic: 'Q_c = P × (tan(cos⁻¹(PF₁)) − tan(cos⁻¹(PF₂)))',
    formulaSubstituted: `Q_c = ${round(kw, 2)} × (${round(Math.tan(phi1), 3)} − ${round(Math.tan(phi2), 3)}) = ${round(requiredKvar, 2)} kVAR`,
  };
}

/* -------------------------------------------------------------------------- */
/* 6. Total Load & Demand Calculator                                          */
/* -------------------------------------------------------------------------- */
export interface LoadItem {
  id: string;
  name: string;
  qty: number;
  rating: number;
  unit: 'W' | 'kW' | 'HP' | 'kVA';
  demandFactor: number; // 0..1
  powerFactor: number;  // 0..1
}

export interface LoadCalcResult {
  connectedKw: number;
  connectedKva: number;
  maxDemandKw: number;
  maxDemandKva: number;
  overallDemandFactor: number;
  avgPowerFactor: number;
  totalCurrentA: number;
  afterDiversityKw: number;
  afterDiversityKva: number;
  diversityCurrentA: number;
}

export function calculateTotalLoad(
  items: LoadItem[],
  phase: PhaseType,
  voltage: number,
  diversityFactor: number
): LoadCalcResult {
  let connectedKw = 0;
  let connectedKva = 0;
  let maxDemandKw = 0;
  let maxDemandKva = 0;

  for (const item of items) {
    const qty = Math.max(0, item.qty || 0);
    const rating = Math.max(0, item.rating || 0);
    const df = Math.max(0, Math.min(1, item.demandFactor ?? 1));
    const pf = Math.max(0.2, Math.min(1, item.powerFactor ?? 0.85));

    let itemKw = 0;
    let itemKva = 0;
    if (item.unit === 'W') {
      itemKw = (qty * rating) / 1000;
      itemKva = itemKw / pf;
    } else if (item.unit === 'kW') {
      itemKw = qty * rating;
      itemKva = itemKw / pf;
    } else if (item.unit === 'HP') {
      itemKw = qty * rating * HP_TO_KW;
      itemKva = itemKw / pf;
    } else {
      itemKva = qty * rating;
      itemKw = itemKva * pf;
    }

    connectedKw += itemKw;
    connectedKva += itemKva;
    maxDemandKw += itemKw * df;
    maxDemandKva += itemKva * df;
  }

  const div = Math.max(1, diversityFactor || 1);
  const afterDiversityKw = maxDemandKw / div;
  const afterDiversityKva = maxDemandKva / div;
  const v = Math.max(50, voltage || (phase === '3p' ? 415 : 230));
  const mult = phase === '3p' ? SQRT3 : 1;

  return {
    connectedKw: round(connectedKw, 2),
    connectedKva: round(connectedKva, 2),
    maxDemandKw: round(maxDemandKw, 2),
    maxDemandKva: round(maxDemandKva, 2),
    overallDemandFactor: round(connectedKw > 0 ? maxDemandKw / connectedKw : 0, 3),
    avgPowerFactor: round(maxDemandKva > 0 ? maxDemandKw / maxDemandKva : 0.85, 3),
    totalCurrentA: round((maxDemandKva * 1000) / (mult * v), 2),
    afterDiversityKw: round(afterDiversityKw, 2),
    afterDiversityKva: round(afterDiversityKva, 2),
    diversityCurrentA: round((afterDiversityKva * 1000) / (mult * v), 2),
  };
}

/* -------------------------------------------------------------------------- */
/* 7. Transformer Calculator                                                  */
/* -------------------------------------------------------------------------- */
export interface TransformerInput {
  kva: number;
  phase: PhaseType;
  primaryVoltage: number;
  secondaryVoltage: number;
  actualLoadKw: number;
  loadPowerFactor: number;
  impedancePct: number;
}

export interface TransformerResult {
  primaryCurrentA: number;
  secondaryCurrentA: number;
  voltageRatio: number;
  actualLoadKva: number;
  loadingPct: number;
  shortCircuitSecondaryKA: number;
  recommendedMaxLoadPct: string;
  formulaSymbolic: string;
  formulaSubstituted: string;
}

export function calculateTransformer(input: TransformerInput): TransformerResult {
  const kva = Math.max(1, input.kva || 100);
  const v1 = Math.max(100, input.primaryVoltage || 11000);
  const v2 = Math.max(50, input.secondaryVoltage || 415);
  const mult = input.phase === '3p' ? SQRT3 : 1;

  const primaryCurrentA = (kva * 1000) / (mult * v1);
  const secondaryCurrentA = (kva * 1000) / (mult * v2);
  const voltageRatio = v1 / v2;

  const pf = Math.max(0.2, Math.min(1, input.loadPowerFactor || 0.85));
  const actualLoadKva = Math.max(0, input.actualLoadKw || 0) / pf;
  const loadingPct = (actualLoadKva / kva) * 100;
  const zPct = Math.max(1, input.impedancePct || 4.5);
  const shortCircuitSecondaryKA = (secondaryCurrentA * (100 / zPct)) / 1000;

  let recommendedMaxLoadPct = 'Optimal continuous range (50–80%)';
  if (loadingPct > 100) recommendedMaxLoadPct = 'Overloaded — upsize transformer or shed load';
  else if (loadingPct > 85) recommendedMaxLoadPct = 'High loading (>85%) — limited spare capacity';
  else if (loadingPct < 35) recommendedMaxLoadPct = 'Lightly loaded (<35%) — higher core loss share';

  const formulaSymbolic =
    input.phase === '3p'
      ? 'I = (kVA × 1000) / (√3 × V),  I_sc = I₂ × (100 / %Z)'
      : 'I = (kVA × 1000) / V,  I_sc = I₂ × (100 / %Z)';
  const formulaSubstituted = `I₁ = ${round(primaryCurrentA, 2)} A,  I₂ = ${round(secondaryCurrentA, 2)} A,  Ratio = ${round(voltageRatio, 2)}:1`;

  return {
    primaryCurrentA: round(primaryCurrentA, 2),
    secondaryCurrentA: round(secondaryCurrentA, 2),
    voltageRatio: round(voltageRatio, 2),
    actualLoadKva: round(actualLoadKva, 2),
    loadingPct: round(loadingPct, 1),
    shortCircuitSecondaryKA: round(shortCircuitSecondaryKA, 2),
    recommendedMaxLoadPct,
    formulaSymbolic,
    formulaSubstituted,
  };
}

/* -------------------------------------------------------------------------- */
/* 8. Voltage Drop Calculator                                                 */
/* -------------------------------------------------------------------------- */
export interface VoltageDropInput {
  material: ConductorMaterial;
  size: number;
  lengthMeters: number;
  currentAmps: number;
  voltage: number;
  phase: PhaseType;
  powerFactor: number;
  insulation: InsulationType;
}

export interface VoltageDropResult {
  dropVolts: number;
  dropPct: number;
  loadEndVoltage: number;
  powerLossWatts: number;
  rOhmPerKm: number;
  xOhmPerKm: number;
  lightingStatus: 'pass' | 'fail';
  powerStatus: 'pass' | 'fail';
  formulaSymbolic: string;
  formulaSubstituted: string;
}

export function calculateVoltageDrop(input: VoltageDropInput): VoltageDropResult {
  const v = Math.max(12, input.voltage || (input.phase === '3p' ? 415 : 230));
  const i = Math.max(0, input.currentAmps || 0);
  const lengthKm = Math.max(0, input.lengthMeters || 0) / 1000;
  const pf = Math.max(0.1, Math.min(1, input.powerFactor || 0.85));
  const sinPhi = Math.sqrt(Math.max(0, 1 - pf * pf));

  const { rOhmPerKm, xOhmPerKm } = getConductorResistance(
    input.material,
    input.size,
    input.insulation
  );
  const mult = input.phase === '3p' ? SQRT3 : 2;
  const dropVolts = mult * i * lengthKm * (rOhmPerKm * pf + xOhmPerKm * sinPhi);
  const dropPct = (dropVolts / v) * 100;
  const loadEndVoltage = Math.max(0, v - dropVolts);
  const powerLossWatts = (input.phase === '3p' ? 3 : 2) * i * i * rOhmPerKm * lengthKm;

  const formulaSymbolic =
    input.phase === '3p'
      ? 'ΔV = √3 × I × (L/1000) × (R cosφ + X sinφ)'
      : 'ΔV = 2 × I × (L/1000) × (R cosφ + X sinφ)';
  const formulaSubstituted = `ΔV = ${input.phase === '3p' ? '1.732' : '2'} × ${i} × ${round(lengthKm, 3)} × (${rOhmPerKm}×${pf} + ${xOhmPerKm}×${round(sinPhi, 3)}) = ${round(dropVolts, 2)} V`;

  return {
    dropVolts: round(dropVolts, 2),
    dropPct: round(dropPct, 2),
    loadEndVoltage: round(loadEndVoltage, 2),
    powerLossWatts: round(powerLossWatts, 1),
    rOhmPerKm,
    xOhmPerKm,
    lightingStatus: dropPct <= 3 ? 'pass' : 'fail',
    powerStatus: dropPct <= 5 ? 'pass' : 'fail',
    formulaSymbolic,
    formulaSubstituted,
  };
}

/* -------------------------------------------------------------------------- */
/* Helper functions for specialized utility calculators (1–28)                */
/* -------------------------------------------------------------------------- */
export function selectNextStandardRating(ratings: number[], minAmps: number): number {
  return ratings.find((r) => r >= minAmps) ?? ratings[ratings.length - 1];
}

export function calculateDgSize(runningKw: number, runningPf: number, largestMotorHp: number, motorStartMethod: StartingMethod, deratingFactor: number) {
  const pf = Math.max(0.5, Math.min(1, runningPf || 0.8));
  const runningKva = runningKw / pf;
  const motorKw = largestMotorHp * HP_TO_KW;
  const startMult = motorStartMethod === 'vfd' ? 1.2 : motorStartMethod === 'soft_starter' ? 2.5 : motorStartMethod === 'star_delta' ? 2.2 : 6.0;
  const startingSurgeKva = (motorKw / 0.85) * (startMult / 0.85) * 0.45; // effective step-load factor
  const rawRequiredKva = Math.max(runningKva / 0.8, (runningKva + startingSurgeKva) / 1.0) / Math.max(0.5, deratingFactor || 1);
  const recommendedDgKva = selectNextStandardRating(STANDARD_DG_KVA, rawRequiredKva);
  return {
    runningKva: round(runningKva, 2),
    startingSurgeKva: round(startingSurgeKva, 2),
    requiredKva: round(rawRequiredKva, 2),
    recommendedDgKva,
  };
}

export function calculateEarthingConductor(faultCurrentKA: number, faultDurationSec: number, material: ConductorMaterial, insulation: InsulationType) {
  // IS 3043 / IEC 60364 adiabatic equation S = I * sqrt(t) / k
  const k =
    material === 'copper'
      ? insulation === 'xlpe'
        ? 176
        : 143
      : insulation === 'xlpe'
      ? 116
      : 94;
  const faultAmps = Math.max(0.1, faultCurrentKA) * 1000;
  const sMin = (faultAmps * Math.sqrt(Math.max(0.05, faultDurationSec))) / k;
  const recommendedStd = BASE_CABLE_TABLE.find((r) => r.size >= sMin)?.size ?? Math.ceil(sMin);
  return {
    kFactor: k,
    minAreaSqMm: round(sMin, 2),
    recommendedStdSqMm: recommendedStd,
  };
}

export function calculateElectricityBill(unitsKwh: number, flatRate: number, fixedCharge: number, pf: number, useSlab: boolean) {
  let energyCharge = 0;
  if (!useSlab) {
    energyCharge = unitsKwh * flatRate;
  } else {
    // Representative Indian LT residential/commercial progressive slabs
    let rem = Math.max(0, unitsKwh);
    const slabs = [
      { limit: 100, rate: 4.5 },
      { limit: 200, rate: 7.0 },
      { limit: 200, rate: 9.5 },
      { limit: Infinity, rate: 11.5 },
    ];
    for (const s of slabs) {
      const take = Math.min(rem, s.limit);
      energyCharge += take * s.rate;
      rem -= take;
      if (rem <= 0) break;
    }
  }
  const pfAdjPct = pf < 0.9 ? (0.9 - pf) * 100 * 0.5 : pf > 0.95 ? -(pf - 0.95) * 100 * 0.25 : 0;
  const pfAdjustment = (energyCharge * pfAdjPct) / 100;
  const subtotal = energyCharge + fixedCharge + pfAdjustment;
  const duty = subtotal * 0.09; // indicative electricity duty
  return {
    energyCharge: round(energyCharge, 2),
    pfAdjustment: round(pfAdjustment, 2),
    duty: round(duty, 2),
    totalBill: round(subtotal + duty, 2),
  };
}
