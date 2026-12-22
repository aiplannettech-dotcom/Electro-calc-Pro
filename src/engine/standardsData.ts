import {
  ConductorMaterial,
  CoreCount,
  InstallationMethod,
  InsulationType,
  PricingConfig,
  StandardsConfig,
} from '../types/electro';

export const STANDARD_CABLE_SIZES = [
  1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240, 300, 400,
] as const;

export const STANDARD_MOTOR_HP_LIST = [
  0.5, 1, 1.5, 2, 3, 5, 7.5, 10, 15, 20, 25, 30, 40, 50, 60, 75, 100, 125, 150, 200,
] as const;

export const STANDARD_TRANSFORMER_KVA_LIST = [
  10, 16, 25, 40, 63, 100, 160, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600, 2000, 2500,
] as const;

export const STANDARD_MCB_RATINGS = [6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125];
export const STANDARD_MCCB_RATINGS = [16, 25, 32, 40, 63, 80, 100, 125, 160, 200, 250, 320, 400, 500, 630, 800, 1000, 1250, 1600];
export const STANDARD_DG_KVA = [5, 7.5, 10, 15, 20, 25, 30, 40, 50, 62.5, 75, 82.5, 100, 125, 140, 160, 180, 200, 250, 320, 380, 400, 500, 625, 750, 1000, 1250, 1500, 2000];

/**
 * Reference base current-carrying capacities (Amperes) for multi-core cables
 * aligned with IS 1554 (Part 1) / IS 7098 (Part 1) / IEC 60364-5-52 Method E / D / B2.
 * Reference ambient: 40°C in air (Indian conditions), 30°C ground (1.5 K·m/W).
 */
export interface CableRow {
  size: number;
  // PVC 70°C base amps (3-core/3.5-core/4-core)
  cuPvcAir: number;
  cuPvcBuried: number;
  alPvcAir: number;
  alPvcBuried: number;
  // XLPE 90°C base amps
  cuXlpeAir: number;
  cuXlpeBuried: number;
  alXlpeAir: number;
  alXlpeBuried: number;
  // AC Resistance (Ohm/km) at operating temperature & Reactance (Ohm/km at 50Hz)
  cuR70: number;
  cuR90: number;
  alR70: number;
  alR90: number;
  reactanceX: number;
}

export const BASE_CABLE_TABLE: CableRow[] = [
  { size: 1.5, cuPvcAir: 15, cuPvcBuried: 22, alPvcAir: 11, alPvcBuried: 17, cuXlpeAir: 19, cuXlpeBuried: 27, alXlpeAir: 14, alXlpeBuried: 21, cuR70: 14.47, cuR90: 15.48, alR70: 23.60, alR90: 25.25, reactanceX: 0.115 },
  { size: 2.5, cuPvcAir: 20, cuPvcBuried: 29, alPvcAir: 16, alPvcBuried: 23, cuXlpeAir: 26, cuXlpeBuried: 35, alXlpeAir: 20, alXlpeBuried: 27, cuR70: 8.87, cuR90: 9.49, alR70: 14.48, alR90: 15.49, reactanceX: 0.108 },
  { size: 4, cuPvcAir: 27, cuPvcBuried: 38, alPvcAir: 21, alPvcBuried: 30, cuXlpeAir: 35, cuXlpeBuried: 46, alXlpeAir: 27, alXlpeBuried: 36, cuR70: 5.52, cuR90: 5.91, alR70: 9.02, alR90: 9.65, reactanceX: 0.102 },
  { size: 6, cuPvcAir: 34, cuPvcBuried: 47, alPvcAir: 27, alPvcBuried: 37, cuXlpeAir: 44, cuXlpeBuried: 58, alXlpeAir: 34, alXlpeBuried: 45, cuR70: 3.69, cuR90: 3.95, alR70: 6.02, alR90: 6.44, reactanceX: 0.097 },
  { size: 10, cuPvcAir: 47, cuPvcBuried: 63, alPvcAir: 37, alPvcBuried: 49, cuXlpeAir: 60, cuXlpeBuried: 77, alXlpeAir: 47, alXlpeBuried: 60, cuR70: 2.19, cuR90: 2.34, alR70: 3.58, alR90: 3.83, reactanceX: 0.092 },
  { size: 16, cuPvcAir: 63, cuPvcBuried: 81, alPvcAir: 49, alPvcBuried: 63, cuXlpeAir: 80, cuXlpeBuried: 99, alXlpeAir: 62, alXlpeBuried: 77, cuR70: 1.38, cuR90: 1.48, alR70: 2.25, alR90: 2.41, reactanceX: 0.088 },
  { size: 25, cuPvcAir: 84, cuPvcBuried: 104, alPvcAir: 65, alPvcBuried: 81, cuXlpeAir: 106, cuXlpeBuried: 127, alXlpeAir: 82, alXlpeBuried: 99, cuR70: 0.870, cuR90: 0.931, alR70: 1.42, alR90: 1.52, reactanceX: 0.086 },
  { size: 35, cuPvcAir: 104, cuPvcBuried: 125, alPvcAir: 80, alPvcBuried: 97, cuXlpeAir: 131, cuXlpeBuried: 153, alXlpeAir: 101, alXlpeBuried: 119, cuR70: 0.627, cuR90: 0.671, alR70: 1.02, alR90: 1.09, reactanceX: 0.083 },
  { size: 50, cuPvcAir: 125, cuPvcBuried: 148, alPvcAir: 97, alPvcBuried: 115, cuXlpeAir: 158, cuXlpeBuried: 180, alXlpeAir: 122, alXlpeBuried: 140, cuR70: 0.463, cuR90: 0.495, alR70: 0.755, alR90: 0.808, reactanceX: 0.082 },
  { size: 70, cuPvcAir: 160, cuPvcBuried: 183, alPvcAir: 124, alPvcBuried: 142, cuXlpeAir: 202, cuXlpeBuried: 223, alXlpeAir: 156, alXlpeBuried: 173, cuR70: 0.321, cuR90: 0.343, alR70: 0.523, alR90: 0.560, reactanceX: 0.080 },
  { size: 95, cuPvcAir: 194, cuPvcBuried: 216, alPvcAir: 151, alPvcBuried: 168, cuXlpeAir: 245, cuXlpeBuried: 263, alXlpeAir: 190, alXlpeBuried: 204, cuR70: 0.232, cuR90: 0.248, alR70: 0.378, alR90: 0.404, reactanceX: 0.079 },
  { size: 120, cuPvcAir: 225, cuPvcBuried: 246, alPvcAir: 175, alPvcBuried: 191, cuXlpeAir: 284, cuXlpeBuried: 299, alXlpeAir: 220, alXlpeBuried: 232, cuR70: 0.184, cuR90: 0.197, alR70: 0.299, alR90: 0.320, reactanceX: 0.078 },
  { size: 150, cuPvcAir: 259, cuPvcBuried: 277, alPvcAir: 201, alPvcBuried: 215, cuXlpeAir: 327, cuXlpeBuried: 336, alXlpeAir: 253, alXlpeBuried: 261, cuR70: 0.150, cuR90: 0.160, alR70: 0.244, alR90: 0.261, reactanceX: 0.078 },
  { size: 185, cuPvcAir: 297, cuPvcBuried: 312, alPvcAir: 231, alPvcBuried: 242, cuXlpeAir: 374, cuXlpeBuried: 379, alXlpeAir: 290, alXlpeBuried: 294, cuR70: 0.121, cuR90: 0.129, alR70: 0.196, alR90: 0.210, reactanceX: 0.077 },
  { size: 240, cuPvcAir: 350, cuPvcBuried: 360, alPvcAir: 272, alPvcBuried: 280, cuXlpeAir: 441, cuXlpeBuried: 438, alXlpeAir: 342, alXlpeBuried: 340, cuR70: 0.094, cuR90: 0.101, alR70: 0.152, alR90: 0.163, reactanceX: 0.077 },
  { size: 300, cuPvcAir: 403, cuPvcBuried: 406, alPvcAir: 313, alPvcBuried: 316, cuXlpeAir: 508, cuXlpeBuried: 493, alXlpeAir: 394, alXlpeBuried: 383, cuR70: 0.077, cuR90: 0.082, alR70: 0.123, alR90: 0.132, reactanceX: 0.076 },
  { size: 400, cuPvcAir: 472, cuPvcBuried: 462, alPvcAir: 366, alPvcBuried: 359, cuXlpeAir: 594, cuXlpeBuried: 562, alXlpeAir: 461, alXlpeBuried: 436, cuR70: 0.062, cuR90: 0.066, alR70: 0.098, alR90: 0.105, reactanceX: 0.076 },
];

/**
 * Ambient temperature correction factor k_temp (IS 3961 / IEC 60364-5-52 Table B.52.14)
 */
export function getTempDeratingFactor(
  ambientTempC: number,
  insulation: InsulationType,
  method: InstallationMethod
): number {
  const isBuried = method === 'buried_direct' || method === 'buried_duct';
  const maxConductorTemp = insulation === 'xlpe' ? 90 : 70;
  const refAmbient = isBuried ? 30 : 40;
  if (ambientTempC >= maxConductorTemp - 5) return 0.35;
  const ratio = Math.sqrt((maxConductorTemp - ambientTempC) / (maxConductorTemp - refAmbient));
  return Math.max(0.35, Math.min(1.22, Number(ratio.toFixed(3))));
}

/**
 * Installation method factor relative to reference multi-core in air / direct buried.
 */
export function getInstallationFactor(method: InstallationMethod): number {
  switch (method) {
    case 'air_tray':
      return 1.0;
    case 'conduit':
      return 0.80; // Enclosed conduit/trunking derating
    case 'buried_direct':
      return 1.0;
    case 'buried_duct':
      return 0.85; // Underground pipe/duct derating
  }
}

/**
 * Core-count factor (single/2-core carry higher current than 3/4-core loaded).
 */
export function getCoreCountFactor(cores: CoreCount): number {
  switch (cores) {
    case '1c':
      return 1.12;
    case '2c':
      return 1.08;
    case '3c':
    case '3.5c':
      return 1.0;
    case '4c':
      return 0.96;
  }
}

/**
 * Grouping derating factor k_group (IEC 60364-5-52 Table B.52.17)
 */
export function getGroupingFactor(circuits: number): number {
  const c = Math.max(1, Math.round(circuits));
  if (c === 1) return 1.0;
  if (c === 2) return 0.80;
  if (c === 3) return 0.70;
  if (c === 4) return 0.65;
  if (c === 5) return 0.60;
  if (c === 6) return 0.57;
  if (c <= 9) return 0.52;
  if (c <= 12) return 0.45;
  return 0.40;
}

export function getSoilFactor(soilResistivity: number, method: InstallationMethod): number {
  if (method !== 'buried_direct' && method !== 'buried_duct') return 1.0;
  if (soilResistivity <= 1.0) return 1.12;
  if (soilResistivity <= 1.5) return 1.0;
  if (soilResistivity <= 2.0) return 0.90;
  if (soilResistivity <= 2.5) return 0.82;
  return 0.75;
}

export function getDefaultMotorSpec(hp: number): { efficiency: number; powerFactor: number } {
  if (hp <= 1) return { efficiency: 75, powerFactor: 0.74 };
  if (hp <= 3) return { efficiency: 81, powerFactor: 0.79 };
  if (hp <= 7.5) return { efficiency: 85, powerFactor: 0.82 };
  if (hp <= 20) return { efficiency: 89, powerFactor: 0.85 };
  if (hp <= 50) return { efficiency: 91.5, powerFactor: 0.87 };
  if (hp <= 100) return { efficiency: 93.5, powerFactor: 0.88 };
  return { efficiency: 95, powerFactor: 0.89 };
}

export function getBaseAmpacity(
  material: ConductorMaterial,
  size: number,
  insulation: InsulationType,
  method: InstallationMethod,
  standards?: StandardsConfig
): { baseAmps: number; row: CableRow; overridden: boolean } {
  const row = BASE_CABLE_TABLE.find((r) => r.size === size) ?? BASE_CABLE_TABLE[0];
  const isBuried = method === 'buried_direct' || method === 'buried_duct';
  let baseAmps = 0;

  if (material === 'copper') {
    if (insulation === 'pvc') baseAmps = isBuried ? row.cuPvcBuried : row.cuPvcAir;
    else baseAmps = isBuried ? row.cuXlpeBuried : row.cuXlpeAir;
  } else {
    if (insulation === 'pvc') baseAmps = isBuried ? row.alPvcBuried : row.alPvcAir;
    else baseAmps = isBuried ? row.alXlpeBuried : row.alXlpeAir;
  }

  const key = String(size);
  const overrideVal =
    material === 'copper'
      ? standards?.copperAmpacityOverrides?.[key]
      : standards?.aluminiumAmpacityOverrides?.[key];

  if (typeof overrideVal === 'number' && overrideVal > 0 && !isBuried && insulation === 'xlpe') {
    return { baseAmps: overrideVal, row, overridden: true };
  }

  return { baseAmps, row, overridden: false };
}

export function getConductorResistance(
  material: ConductorMaterial,
  size: number,
  insulation: InsulationType
): { rOhmPerKm: number; xOhmPerKm: number } {
  const row = BASE_CABLE_TABLE.find((r) => r.size === size) ?? BASE_CABLE_TABLE[0];
  const rOhmPerKm =
    material === 'copper'
      ? insulation === 'xlpe'
        ? row.cuR90
        : row.cuR70
      : insulation === 'xlpe'
      ? row.alR90
      : row.alR70;
  return { rOhmPerKm, xOhmPerKm: row.reactanceX };
}

export const DEFAULT_PRICING_CONFIG: PricingConfig = {
  monthlyPriceInr: 199,
  yearlyPriceInr: 1499,
  currency: 'INR',
  freeHistoryLimit: 10,
  premiumHeadline: 'Unlock all 28 engineering tools, PDF reports & unlimited history',
  upiId: 'samadhan.psutar-1@okhdfcbank',
  upiPayeeName: 'Samadhan Sutar',
};

export const DEFAULT_STANDARDS_CONFIG: StandardsConfig = {
  standardsVersion: 'IS 3961 / IS 7098 / IEC 60364-5-52 (2026 Baseline)',
  copperTempRef: 40,
  aluminiumTempRef: 40,
  defaultVoltage1P: 230,
  defaultVoltage3P: 415,
  defaultFrequencyHz: 50,
  defaultPowerFactor: 0.85,
  maxVoltageDropLightingPct: 3,
  maxVoltageDropPowerPct: 5,
  copperAmpacityOverrides: {},
  aluminiumAmpacityOverrides: {},
};

export const INSTALLATION_METHOD_LABELS: Record<InstallationMethod, string> = {
  air_tray: 'In Air / Perforated Cable Tray',
  conduit: 'Enclosed in Conduit / Trunking',
  buried_direct: 'Buried Directly in Ground',
  buried_duct: 'Underground Duct / Pipe',
};

export const CORE_LABELS: Record<CoreCount, string> = {
  '1c': '1 Core (Single)',
  '2c': '2 Core',
  '3c': '3 Core',
  '3.5c': '3.5 Core',
  '4c': '4 Core',
};
