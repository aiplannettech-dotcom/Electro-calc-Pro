export type SolarSystemType = 'on_grid' | 'hybrid' | 'off_grid';
export type BatteryChemistry = 'lifepo4' | 'tubular_la' | 'agm_vrla';
export type SolarPresetId = 'home_3kw' | 'home_5kw' | 'villa_10kw' | 'shop_25kw' | 'plant_50kw' | 'custom';

export interface BatteryChemistrySpec {
  id: BatteryChemistry;
  label: string;
  defaultDodPct: number;
  efficiencyPct: number;
  typicalUnitV: number;
  typicalUnitAh: number;
  cycleLife: string;
}

export const BATTERY_CHEMISTRIES: Record<BatteryChemistry, BatteryChemistrySpec> = {
  lifepo4: {
    id: 'lifepo4',
    label: 'LiFePO₄ Lithium',
    defaultDodPct: 85,
    efficiencyPct: 95,
    typicalUnitV: 48,
    typicalUnitAh: 100,
    cycleLife: '4000–6000 cycles',
  },
  tubular_la: {
    id: 'tubular_la',
    label: 'Lead-Acid Tubular (C10)',
    defaultDodPct: 50,
    efficiencyPct: 82,
    typicalUnitV: 12,
    typicalUnitAh: 150,
    cycleLife: '1200–1800 cycles',
  },
  agm_vrla: {
    id: 'agm_vrla',
    label: 'AGM / Gel VRLA',
    defaultDodPct: 50,
    efficiencyPct: 85,
    typicalUnitV: 12,
    typicalUnitAh: 100,
    cycleLife: '700–1100 cycles',
  },
};

export interface SolarPreset {
  id: Exclude<SolarPresetId, 'custom'>;
  label: string;
  systemType: SolarSystemType;
  dailyEnergyKwh: number;
  peakLoadKw: number;
  panelWattageWp: number;
  backupHours: number;
  backupLoadPct: number;
  batteryBusVoltageV: number;
}

export const SOLAR_PRESETS: SolarPreset[] = [
  {
    id: 'home_3kw',
    label: 'Home 3 kW',
    systemType: 'hybrid',
    dailyEnergyKwh: 12,
    peakLoadKw: 2.5,
    panelWattageWp: 550,
    backupHours: 4,
    backupLoadPct: 50,
    batteryBusVoltageV: 48,
  },
  {
    id: 'home_5kw',
    label: 'Home + AC 5 kW',
    systemType: 'hybrid',
    dailyEnergyKwh: 20,
    peakLoadKw: 4.5,
    panelWattageWp: 550,
    backupHours: 4,
    backupLoadPct: 60,
    batteryBusVoltageV: 48,
  },
  {
    id: 'villa_10kw',
    label: 'Villa / Office 10 kW',
    systemType: 'on_grid',
    dailyEnergyKwh: 42,
    peakLoadKw: 8,
    panelWattageWp: 550,
    backupHours: 3,
    backupLoadPct: 50,
    batteryBusVoltageV: 48,
  },
  {
    id: 'shop_25kw',
    label: 'Commercial 25 kW',
    systemType: 'on_grid',
    dailyEnergyKwh: 105,
    peakLoadKw: 20,
    panelWattageWp: 580,
    backupHours: 2,
    backupLoadPct: 40,
    batteryBusVoltageV: 240,
  },
  {
    id: 'plant_50kw',
    label: 'Industrial 50 kW',
    systemType: 'on_grid',
    dailyEnergyKwh: 215,
    peakLoadKw: 42,
    panelWattageWp: 580,
    backupHours: 2,
    backupLoadPct: 35,
    batteryBusVoltageV: 240,
  },
];

export const PANEL_WATTAGES_WP = [335, 400, 450, 500, 540, 550, 580, 600, 650];
export const BATTERY_BUS_VOLTAGES = [12, 24, 48, 96, 120, 240];
export const STANDARD_INVERTER_KW = [1, 2, 3, 3.3, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60, 75, 100, 125, 150];
export const STANDARD_AC_BREAKERS_A = [6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 315];

// Typical seasonal solar irradiation index (relative to annual average = 1.0, India/tropical profile)
const MONTHLY_SOLAR_PROFILE: { month: string; factor: number }[] = [
  { month: 'Jan', factor: 0.94 },
  { month: 'Feb', factor: 1.07 },
  { month: 'Mar', factor: 1.19 },
  { month: 'Apr', factor: 1.23 },
  { month: 'May', factor: 1.20 },
  { month: 'Jun', factor: 0.90 },
  { month: 'Jul', factor: 0.72 },
  { month: 'Aug', factor: 0.76 },
  { month: 'Sep', factor: 0.93 },
  { month: 'Oct', factor: 1.06 },
  { month: 'Nov', factor: 1.03 },
  { month: 'Dec', factor: 0.97 },
];

const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export interface SolarCalcInput {
  systemType: SolarSystemType;
  dailyEnergyKwh: number;
  peakLoadKw: number;
  peakSunHours: number;
  performanceRatioPct: number;
  dcAcRatio: number;
  panelWattageWp: number;
  inverterEffPct: number;
  surgeFactor: number;
  batteryChemistry: BatteryChemistry;
  batteryBusVoltageV: number;
  batteryUnitV: number;
  batteryUnitAh: number;
  maxDodPct: number;
  backupHours: number;
  backupLoadPct: number;
  tariffPerKwh: number;
  phaseVoltageV: number;
}

export interface MonthlyGenPoint {
  month: string;
  kwh: number;
  factor: number;
}

export interface SolarCalcResult {
  requiredPvKwp: number;
  panelCount: number;
  actualArrayKwp: number;
  roofAreaM2: number;
  roofAreaSqFt: number;
  dailyGenKwh: number;
  monthlyGenKwh: number;
  annualGenKwh: number;
  specificYieldKwhPerKwp: number;
  offsetCoveragePct: number;
  // Inverter sizing
  recommendedInverterKw: number;
  recommendedInverterKva: number;
  acPhaseLabel: string;
  acOutputCurrentA: number;
  recommendedAcBreakerA: number;
  dcCableSizeMm2: number;
  acCableRecText: string;
  mpptMaxStringsHint: string;
  // Battery sizing (used for hybrid & off-grid)
  batteryRequired: boolean;
  backupLoadKw: number;
  backupEnergyNeededKwh: number;
  usableBankNeededKwh: number;
  grossBankNeededKwh: number;
  requiredBankAh: number;
  seriesCount: number;
  parallelStrings: number;
  totalBatteryUnits: number;
  actualBankKwh: number;
  actualBankAh: number;
  estActualBackupHours: number;
  mpptChargeCurrentA: number;
  // Savings & environment
  monthlySavingsInr: number;
  annualSavingsInr: number;
  co2OffsetTonnesYr: number;
  monthlyProfile: MonthlyGenPoint[];
  formulaSymbolic: string;
  formulaSubstituted: string;
}

function r(v: number, d = 2): number {
  if (!Number.isFinite(v)) return 0;
  const f = Math.pow(10, d);
  return Math.round(v * f) / f;
}

export function calculateSolarPV(input: SolarCalcInput): SolarCalcResult {
  const dailyKwh = Math.max(0.5, input.dailyEnergyKwh || 1);
  const peakKw = Math.max(0.3, input.peakLoadKw || 1);
  const psh = Math.max(1.5, Math.min(8.5, input.peakSunHours || 5));
  const pr = Math.max(0.5, Math.min(0.95, (input.performanceRatioPct || 78) / 100));
  const dcAcRatio = Math.max(0.9, Math.min(1.5, input.dcAcRatio || 1.15));
  const panelWp = Math.max(100, input.panelWattageWp || 550);
  const invEff = Math.max(0.8, Math.min(0.99, (input.inverterEffPct || 96) / 100));
  const surge = Math.max(1.0, Math.min(2.0, input.surgeFactor || 1.25));

  const chem = BATTERY_CHEMISTRIES[input.batteryChemistry];
  const battEff = chem.efficiencyPct / 100;
  const dod = Math.max(0.2, Math.min(0.95, (input.maxDodPct || chem.defaultDodPct) / 100));
  const busV = Math.max(12, input.batteryBusVoltageV || 48);
  const unitV = Math.max(6, Math.min(busV, input.batteryUnitV || chem.typicalUnitV));
  const unitAh = Math.max(20, input.batteryUnitAh || chem.typicalUnitAh);
  const backupHrs = Math.max(0.5, input.backupHours || 4);
  const backupPct = Math.max(10, Math.min(100, input.backupLoadPct || 50)) / 100;
  const tariff = Math.max(0, input.tariffPerKwh || 0);

  // Off-grid systems include battery round-trip recharge losses for the entire daily load
  const effectiveDailyKwh =
    input.systemType === 'off_grid' ? dailyKwh / (battEff * invEff) : dailyKwh;

  // Required PV array (kWp)
  const requiredPvKwp = effectiveDailyKwh / (psh * pr);
  const panelCount = Math.max(1, Math.ceil((requiredPvKwp * 1000) / panelWp));
  const actualArrayKwp = (panelCount * panelWp) / 1000;

  // Typical modern module power density ~215 W/m² plus 30% maintenance/tilt walkway allowance
  const singlePanelAreaM2 = panelWp / 213;
  const roofAreaM2 = panelCount * singlePanelAreaM2 * 1.28;
  const roofAreaSqFt = roofAreaM2 * 10.7639;

  // Generation estimates
  const dailyGenKwh = actualArrayKwp * psh * pr;
  const annualGenKwh = dailyGenKwh * 365;
  const monthlyGenKwh = annualGenKwh / 12;
  const specificYieldKwhPerKwp = annualGenKwh / actualArrayKwp;
  const offsetCoveragePct = (dailyGenKwh / dailyKwh) * 100;

  // Monthly profile normalized so sum = annualGenKwh
  const avgDailyProfile = dailyGenKwh;
  const rawMonthly = MONTHLY_SOLAR_PROFILE.map((m, i) => ({
    month: m.month,
    factor: m.factor,
    raw: avgDailyProfile * DAYS_IN_MONTH[i] * m.factor,
  }));
  const rawSum = rawMonthly.reduce((acc, m) => acc + m.raw, 0);
  const normFactor = rawSum > 0 ? annualGenKwh / rawSum : 1;
  const monthlyProfile: MonthlyGenPoint[] = rawMonthly.map((m) => ({
    month: m.month,
    factor: m.factor,
    kwh: r(m.raw * normFactor, 0),
  }));

  // Inverter sizing: must handle both PV array (with DC/AC ratio) and peak load surge
  const invByPvKw = actualArrayKwp / dcAcRatio;
  const invByLoadKw = peakKw * surge;
  const minInverterKw =
    input.systemType === 'on_grid' ? invByPvKw : Math.max(invByPvKw, invByLoadKw);
  const recommendedInverterKw =
    STANDARD_INVERTER_KW.find((s) => s >= minInverterKw) ?? Math.ceil(minInverterKw / 25) * 25;
  const recommendedInverterKva = r(recommendedInverterKw / 0.85, 1);

  // AC output sizing: 1-phase (230 V) up to 6 kW, 3-phase (415 V) above 6 kW
  const isThreePhase = recommendedInverterKw > 6;
  const acVoltage = isThreePhase ? Math.max(380, input.phaseVoltageV || 415) : 230;
  const acPhaseLabel = isThreePhase ? `3φ · ${acVoltage} V` : `1φ · ${acVoltage} V`;
  const acOutputCurrentA = isThreePhase
    ? (recommendedInverterKw * 1000) / (Math.sqrt(3) * acVoltage * 0.95)
    : (recommendedInverterKw * 1000) / (acVoltage * 0.95);
  const breakerMinA = acOutputCurrentA * 1.25;
  const recommendedAcBreakerA =
    STANDARD_AC_BREAKERS_A.find((b) => b >= breakerMinA) ?? Math.ceil(breakerMinA / 50) * 50;

  // Indicative DC solar cable & AC cable
  const dcCableSizeMm2 = actualArrayKwp > 30 ? 10 : actualArrayKwp > 12 ? 6 : 4;
  let acCableRecText = '4 mm² Cu (or 6 mm² Al)';
  if (recommendedAcBreakerA > 160) acCableRecText = '95–120 mm² Al / 50–70 mm² Cu';
  else if (recommendedAcBreakerA > 100) acCableRecText = '50–70 mm² Al / 35 mm² Cu';
  else if (recommendedAcBreakerA > 63) acCableRecText = '35 mm² Al / 16–25 mm² Cu';
  else if (recommendedAcBreakerA > 40) acCableRecText = '16 mm² Al / 10 mm² Cu';
  else if (recommendedAcBreakerA > 25) acCableRecText = '10 mm² Al / 6 mm² Cu';
  else if (recommendedAcBreakerA > 16) acCableRecText = '6 mm² Al / 4 mm² Cu';

  // Rough module-per-string guidance (~49.5 V Voc typical 550W module with 1.12 cold temp factor)
  const estVocCold = panelWp >= 500 ? 55 : panelWp >= 400 ? 43 : 49;
  const maxPerString1000V = Math.floor(950 / estVocCold);
  const maxPerString600V = Math.floor(570 / estVocCold);
  const mpptMaxStringsHint =
    recommendedInverterKw <= 6
      ? `Up to ~${Math.min(panelCount, maxPerString600V)} panels/string (600 V MPPT)`
      : `Up to ~${Math.min(panelCount, maxPerString1000V)} panels/string (1000 V MPPT)`;

  // Battery backup calculations
  const batteryRequired = input.systemType !== 'on_grid';
  const backupLoadKw = peakKw * backupPct;
  const backupEnergyNeededKwh = backupLoadKw * backupHrs;
  const usableBankNeededKwh = backupEnergyNeededKwh / invEff;
  const grossBankNeededKwh = usableBankNeededKwh / (dod * battEff);
  const requiredBankAh = (grossBankNeededKwh * 1000) / busV;

  const seriesCount = Math.max(1, Math.round(busV / unitV));
  const actualBusV = seriesCount * unitV;
  const parallelStrings = batteryRequired ? Math.max(1, Math.ceil(requiredBankAh / unitAh)) : 0;
  const totalBatteryUnits = seriesCount * parallelStrings;
  const actualBankAh = parallelStrings * unitAh;
  const actualBankKwh = (actualBankAh * actualBusV) / 1000;
  const estActualBackupHours =
    batteryRequired && backupLoadKw > 0
      ? (actualBankKwh * dod * battEff * invEff) / backupLoadKw
      : 0;
  const mpptChargeCurrentA = ((actualArrayKwp * 1000) / busV) * 1.25;

  // Savings & CO2 offset (0.82 kg CO2/kWh India grid baseline)
  const annualSavingsInr = annualGenKwh * tariff;
  const monthlySavingsInr = annualSavingsInr / 12;
  const co2OffsetTonnesYr = (annualGenKwh * 0.82) / 1000;

  return {
    requiredPvKwp: r(requiredPvKwp, 2),
    panelCount,
    actualArrayKwp: r(actualArrayKwp, 2),
    roofAreaM2: r(roofAreaM2, 1),
    roofAreaSqFt: r(roofAreaSqFt, 0),
    dailyGenKwh: r(dailyGenKwh, 1),
    monthlyGenKwh: r(monthlyGenKwh, 0),
    annualGenKwh: r(annualGenKwh, 0),
    specificYieldKwhPerKwp: r(specificYieldKwhPerKwp, 0),
    offsetCoveragePct: r(offsetCoveragePct, 0),
    recommendedInverterKw,
    recommendedInverterKva,
    acPhaseLabel,
    acOutputCurrentA: r(acOutputCurrentA, 1),
    recommendedAcBreakerA,
    dcCableSizeMm2,
    acCableRecText,
    mpptMaxStringsHint,
    batteryRequired,
    backupLoadKw: r(backupLoadKw, 2),
    backupEnergyNeededKwh: r(backupEnergyNeededKwh, 2),
    usableBankNeededKwh: r(usableBankNeededKwh, 2),
    grossBankNeededKwh: r(grossBankNeededKwh, 2),
    requiredBankAh: r(requiredBankAh, 0),
    seriesCount,
    parallelStrings,
    totalBatteryUnits,
    actualBankKwh: r(actualBankKwh, 2),
    actualBankAh: r(actualBankAh, 0),
    estActualBackupHours: r(estActualBackupHours, 1),
    mpptChargeCurrentA: r(mpptChargeCurrentA, 0),
    monthlySavingsInr: r(monthlySavingsInr, 0),
    annualSavingsInr: r(annualSavingsInr, 0),
    co2OffsetTonnesYr: r(co2OffsetTonnesYr, 2),
    monthlyProfile,
    formulaSymbolic:
      'PV_kWp = E_day / (PSH × PR),   Bank_kWh = (P_bkp × t) / (η_inv × η_bat × DoD)',
    formulaSubstituted: `PV = ${r(effectiveDailyKwh, 1)} / (${psh} × ${r(pr, 2)}) = ${r(requiredPvKwp, 2)} kWp → ${panelCount} × ${panelWp}W = ${r(actualArrayKwp, 2)} kWp`,
  };
}
