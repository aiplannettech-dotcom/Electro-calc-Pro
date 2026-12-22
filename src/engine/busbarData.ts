import { ConductorMaterial } from '../types/electro';

export interface StandardBusbar {
  widthMm: number;
  thicknessMm: number;
  label: string;
  /** DIN 43671 calibrated single bare vertical Cu bar amps (35°C ambient, 65°C bar = 30K rise, 50Hz AC) */
  cuBaseAmps: number;
  /** DIN 43670 calibrated single bare vertical Al bar amps (35°C ambient, 65°C bar = 30K rise, 50Hz AC) */
  alBaseAmps: number;
}

export const STANDARD_BUSBARS: StandardBusbar[] = [
  { widthMm: 12, thicknessMm: 2, label: '12 × 2', cuBaseAmps: 123, alBaseAmps: 96 },
  { widthMm: 15, thicknessMm: 3, label: '15 × 3', cuBaseAmps: 187, alBaseAmps: 148 },
  { widthMm: 20, thicknessMm: 3, label: '20 × 3', cuBaseAmps: 237, alBaseAmps: 186 },
  { widthMm: 20, thicknessMm: 5, label: '20 × 5', cuBaseAmps: 319, alBaseAmps: 251 },
  { widthMm: 25, thicknessMm: 3, label: '25 × 3', cuBaseAmps: 287, alBaseAmps: 226 },
  { widthMm: 25, thicknessMm: 5, label: '25 × 5', cuBaseAmps: 384, alBaseAmps: 302 },
  { widthMm: 30, thicknessMm: 5, label: '30 × 5', cuBaseAmps: 447, alBaseAmps: 352 },
  { widthMm: 30, thicknessMm: 10, label: '30 × 10', cuBaseAmps: 676, alBaseAmps: 531 },
  { widthMm: 40, thicknessMm: 5, label: '40 × 5', cuBaseAmps: 573, alBaseAmps: 451 },
  { widthMm: 40, thicknessMm: 6, label: '40 × 6', cuBaseAmps: 638, alBaseAmps: 502 },
  { widthMm: 40, thicknessMm: 10, label: '40 × 10', cuBaseAmps: 850, alBaseAmps: 668 },
  { widthMm: 50, thicknessMm: 5, label: '50 × 5', cuBaseAmps: 697, alBaseAmps: 549 },
  { widthMm: 50, thicknessMm: 6, label: '50 × 6', cuBaseAmps: 775, alBaseAmps: 610 },
  { widthMm: 50, thicknessMm: 10, label: '50 × 10', cuBaseAmps: 1025, alBaseAmps: 806 },
  { widthMm: 60, thicknessMm: 6, label: '60 × 6', cuBaseAmps: 909, alBaseAmps: 716 },
  { widthMm: 60, thicknessMm: 10, label: '60 × 10', cuBaseAmps: 1200, alBaseAmps: 944 },
  { widthMm: 75, thicknessMm: 6, label: '75 × 6', cuBaseAmps: 1106, alBaseAmps: 871 },
  { widthMm: 75, thicknessMm: 10, label: '75 × 10', cuBaseAmps: 1455, alBaseAmps: 1144 },
  { widthMm: 80, thicknessMm: 10, label: '80 × 10', cuBaseAmps: 1540, alBaseAmps: 1210 },
  { widthMm: 100, thicknessMm: 6, label: '100 × 6', cuBaseAmps: 1425, alBaseAmps: 1122 },
  { widthMm: 100, thicknessMm: 10, label: '100 × 10', cuBaseAmps: 1880, alBaseAmps: 1478 },
  { widthMm: 120, thicknessMm: 10, label: '120 × 10', cuBaseAmps: 2210, alBaseAmps: 1737 },
  { widthMm: 125, thicknessMm: 10, label: '125 × 10', cuBaseAmps: 2295, alBaseAmps: 1804 },
  { widthMm: 150, thicknessMm: 10, label: '150 × 10', cuBaseAmps: 2690, alBaseAmps: 2115 },
  { widthMm: 200, thicknessMm: 10, label: '200 × 10', cuBaseAmps: 3480, alBaseAmps: 2736 },
];

export type BusbarFinish = 'bare' | 'painted';
export type BusbarOrientation = 'vertical' | 'horizontal';
export type BusbarEnclosure = 'open' | 'ventilated_panel' | 'sealed_panel';
export type BusbarCurrentType = 'ac_50hz' | 'dc';

export interface BusbarCalcInput {
  material: ConductorMaterial;
  widthMm: number;
  thicknessMm: number;
  runsPerPhase: 1 | 2 | 3 | 4;
  finish: BusbarFinish;
  orientation: BusbarOrientation;
  enclosure: BusbarEnclosure;
  currentType: BusbarCurrentType;
  ambientTempC: number;
  maxBarTempC: number;
  lengthMeters: number;
  voltage: number;
}

export interface BusbarCalcResult {
  areaPerBarMm2: number;
  totalAreaMm2: number;
  baseSingleBarAmps: number;
  ratedAmps: number;
  currentDensityAPerMm2: number;
  tempFactor: number;
  finishFactor: number;
  orientationFactor: number;
  enclosureFactor: number;
  runsFactor: number;
  dcFactor: number;
  combinedFactor: number;
  weightKgPerM: number;
  totalWeightKg: number;
  resistanceOhmPerM: number;
  voltageDropVolts: number;
  voltageDropPct: number;
  powerLossWattsPerM: number;
  shortCircuit1sKA: number;
  formulaSymbolic: string;
  formulaSubstituted: string;
}

function r(v: number, d = 2): number {
  if (!Number.isFinite(v)) return 0;
  const f = Math.pow(10, d);
  return Math.round(v * f) / f;
}

/**
 * Estimates single bare vertical busbar base rating at 35°C ambient / 65°C bar (30K rise).
 * Exact table lookup when matching a standard DIN 43671/43670 size; otherwise perimeter-based
 * thermal convection/radiation scaling calibrated to DIN curves.
 */
export function getSingleBusbarBaseAmps(
  material: ConductorMaterial,
  widthMm: number,
  thicknessMm: number
): number {
  const exact = STANDARD_BUSBARS.find(
    (b) => b.widthMm === widthMm && b.thicknessMm === thicknessMm
  );
  if (exact) {
    return material === 'copper' ? exact.cuBaseAmps : exact.alBaseAmps;
  }

  // Fallback physical thermal model: I ∝ sqrt(Area * Perimeter)
  const w = Math.max(5, widthMm);
  const t = Math.max(1, thicknessMm);
  const area = w * t;
  const perimeter = 2 * (w + t);
  const kBase = material === 'copper' ? 1.88 : 1.48;
  // Mild AC skin/proximity penalty for thick bars (>6mm)
  const skinPenalty = t > 6 ? 1 - Math.min(0.14, (t - 6) * 0.015) : 1.0;
  return Math.round(kBase * Math.pow(area * perimeter, 0.508) * skinPenalty);
}

/** Multi-bar derating for spacing equal to bar thickness (DIN 43671/43670). */
export function getParallelRunsFactor(runs: 1 | 2 | 3 | 4, currentType: BusbarCurrentType): number {
  if (currentType === 'dc') {
    if (runs === 1) return 1.0;
    if (runs === 2) return 1.86;
    if (runs === 3) return 2.55;
    return 3.15;
  }
  if (runs === 1) return 1.0;
  if (runs === 2) return 1.72;
  if (runs === 3) return 2.28;
  return 2.75;
}

export function calculateBusbar(input: BusbarCalcInput): BusbarCalcResult {
  const w = Math.max(5, input.widthMm || 50);
  const t = Math.max(1, input.thicknessMm || 6);
  const runs = input.runsPerPhase;
  const areaPerBarMm2 = w * t;
  const totalAreaMm2 = areaPerBarMm2 * runs;

  const baseSingleBarAmps = getSingleBusbarBaseAmps(input.material, w, t);

  // Temperature correction factor k_T = sqrt((T_max - T_amb) / (65 - 35))
  const maxTemp = Math.max(input.ambientTempC + 5, input.maxBarTempC || 75);
  const tempFactor = Math.max(0.4, Math.min(1.55, Math.sqrt((maxTemp - input.ambientTempC) / 30)));
  const finishFactor = input.finish === 'painted' ? 1.12 : 1.0;
  const orientationFactor = input.orientation === 'horizontal' ? 0.90 : 1.0;
  const enclosureFactor =
    input.enclosure === 'sealed_panel' ? 0.78 : input.enclosure === 'ventilated_panel' ? 0.88 : 1.0;
  const runsFactor = getParallelRunsFactor(runs, input.currentType);
  // DC has no skin/proximity effect (~+6% on thick bars >= 6mm)
  const dcFactor = input.currentType === 'dc' ? (t >= 6 ? 1.08 : 1.02) : 1.0;

  const combinedFactor =
    tempFactor * finishFactor * orientationFactor * enclosureFactor * runsFactor * dcFactor;

  const ratedAmps = baseSingleBarAmps * combinedFactor;
  const currentDensityAPerMm2 = ratedAmps / totalAreaMm2;

  // Physical properties
  const density = input.material === 'copper' ? 8.96 : 2.70; // g/cm³
  const weightKgPerM = (totalAreaMm2 * density) / 1000;
  const totalWeightKg = weightKgPerM * Math.max(0, input.lengthMeters);

  // Resistance at operating temperature (incl. mild AC skin factor)
  const rho20 = input.material === 'copper' ? 0.01724 : 0.02826; // Ohm·mm²/m
  const alpha = input.material === 'copper' ? 0.00393 : 0.00403;
  const acSkinMult = input.currentType === 'ac_50hz' && t >= 8 ? 1.05 : 1.0;
  const resistanceOhmPerM = ((rho20 * (1 + alpha * (maxTemp - 20))) / totalAreaMm2) * acSkinMult;

  const vDropFactor = input.currentType === 'dc' ? 2 : Math.sqrt(3);
  const voltageDropVolts = vDropFactor * ratedAmps * resistanceOhmPerM * Math.max(0, input.lengthMeters);
  const voltageDropPct = (voltageDropVolts / Math.max(12, input.voltage)) * 100;
  const powerLossWattsPerM =
    (input.currentType === 'dc' ? 2 : 3) * ratedAmps * ratedAmps * resistanceOhmPerM;

  // 1-second adiabatic short-circuit withstand (Copper k≈160, Aluminium k≈105 for typical bolted panel bars)
  const kSc = input.material === 'copper' ? 160 : 105;
  const shortCircuit1sKA = (kSc * totalAreaMm2) / 1000;

  return {
    areaPerBarMm2: r(areaPerBarMm2, 0),
    totalAreaMm2: r(totalAreaMm2, 0),
    baseSingleBarAmps,
    ratedAmps: r(ratedAmps, 0),
    currentDensityAPerMm2: r(currentDensityAPerMm2, 2),
    tempFactor: r(tempFactor, 3),
    finishFactor,
    orientationFactor,
    enclosureFactor,
    runsFactor,
    dcFactor,
    combinedFactor: r(combinedFactor, 3),
    weightKgPerM: r(weightKgPerM, 2),
    totalWeightKg: r(totalWeightKg, 2),
    resistanceOhmPerM: r(resistanceOhmPerM, 6),
    voltageDropVolts: r(voltageDropVolts, 3),
    voltageDropPct: r(voltageDropPct, 3),
    powerLossWattsPerM: r(powerLossWattsPerM, 1),
    shortCircuit1sKA: r(shortCircuit1sKA, 1),
    formulaSymbolic: 'I_rated = I_base × k_temp × k_finish × k_orient × k_encl × k_runs × k_dc',
    formulaSubstituted: `I_rated = ${baseSingleBarAmps} × ${r(tempFactor, 2)} × ${finishFactor} × ${orientationFactor} × ${enclosureFactor} × ${runsFactor} × ${dcFactor} = ${r(ratedAmps, 0)} A`,
  };
}

export interface BusbarRecommendation {
  bar: StandardBusbar;
  runs: 1 | 2 | 3 | 4;
  result: BusbarCalcResult;
  utilizationPct: number;
}

/**
 * Finds the smallest standard busbar (trying entered runs first, then 1..4 runs)
 * that meets targetAmps under the exact specified thermal/enclosure conditions.
 */
export function recommendBusbarForAmps(
  targetAmps: number,
  material: ConductorMaterial,
  preferredRuns: 1 | 2 | 3 | 4,
  options: Omit<BusbarCalcInput, 'material' | 'widthMm' | 'thicknessMm' | 'runsPerPhase'>
): BusbarRecommendation | null {
  const needed = Math.max(1, targetAmps || 0);
  const runOrder: (1 | 2 | 3 | 4)[] = [preferredRuns, ...([1, 2, 3, 4] as const).filter((x) => x !== preferredRuns)];

  // First try exact preferred runs
  for (const runs of runOrder) {
    for (const bar of STANDARD_BUSBARS) {
      const res = calculateBusbar({
        ...options,
        material,
        widthMm: bar.widthMm,
        thicknessMm: bar.thicknessMm,
        runsPerPhase: runs,
      });
      if (res.ratedAmps >= needed) {
        return {
          bar,
          runs,
          result: res,
          utilizationPct: r((needed / res.ratedAmps) * 100, 1),
        };
      }
    }
  }

  // Fallback to largest bar × 4 runs
  const largest = STANDARD_BUSBARS[STANDARD_BUSBARS.length - 1];
  const fallbackRes = calculateBusbar({
    ...options,
    material,
    widthMm: largest.widthMm,
    thicknessMm: largest.thicknessMm,
    runsPerPhase: 4,
  });
  return {
    bar: largest,
    runs: 4,
    result: fallbackRes,
    utilizationPct: r((needed / Math.max(1, fallbackRes.ratedAmps)) * 100, 1),
  };
}
