import React, { useMemo, useState } from 'react';
import { ArrowLeft, Search, Lock } from 'lucide-react';
import {
  calculateDgSize,
  calculateEarthingConductor,
  calculateElectricityBill,
  calculatePowerFactor,
  findRecommendedCableSize,
  HP_TO_KW,
  round,
  selectNextStandardRating,
  SQRT3,
} from '../../engine/calculations';
import {
  STANDARD_MCB_RATINGS,
  STANDARD_MCCB_RATINGS,
} from '../../engine/standardsData';
import { useApp } from '../../context/AppContext';
import { ConductorMaterial, InsulationType, PhaseType, StartingMethod } from '../../types/electro';
import { CalcShell, FieldLabel, inputCls, ResultMetric, selectCls } from '../CalcShell';

export interface UtilityToolDef {
  id: string;
  num: number;
  title: string;
  category: 'Conversions' | 'Power & Circuits' | 'Protection' | 'Sizing & Faults' | 'Energy & Billing';
  isPremium: boolean;
  standard: string;
}

export const UTILITY_TOOLS: UtilityToolDef[] = [
  { id: 'ohms-law', num: 1, title: "Ohm's Law Calculator", category: 'Power & Circuits', isPremium: false, standard: 'Circuit Theory' },
  { id: 'watt-to-kw', num: 2, title: 'Watt to kW Converter', category: 'Conversions', isPremium: false, standard: 'SI Units' },
  { id: 'kw-to-hp', num: 3, title: 'kW to HP Converter', category: 'Conversions', isPremium: false, standard: 'IS 12615' },
  { id: 'hp-to-kw', num: 4, title: 'HP to kW Converter', category: 'Conversions', isPremium: false, standard: 'IS 12615' },
  { id: 'amp-to-kw', num: 5, title: 'Ampere to kW Calculator', category: 'Power & Circuits', isPremium: false, standard: 'IS 732' },
  { id: 'kw-to-amp', num: 6, title: 'kW to Ampere Calculator', category: 'Power & Circuits', isPremium: false, standard: 'IS 732' },
  { id: 'kva-to-amp', num: 7, title: 'kVA to Ampere Calculator', category: 'Power & Circuits', isPremium: false, standard: 'IS 732' },
  { id: 'amp-to-kva', num: 8, title: 'Ampere to kVA Calculator', category: 'Power & Circuits', isPremium: false, standard: 'IS 732' },
  { id: 'kw-to-kva', num: 9, title: 'kW to kVA Calculator', category: 'Conversions', isPremium: false, standard: 'IEC 60038' },
  { id: 'kvar-calc', num: 10, title: 'kVAR Calculator', category: 'Power & Circuits', isPremium: false, standard: 'IS 13340' },
  { id: 'frequency-conv', num: 11, title: 'Frequency & Sync Speed Converter', category: 'Conversions', isPremium: false, standard: 'IEC 60034' },
  { id: 'energy-kwh', num: 12, title: 'Energy Consumption (kWh)', category: 'Energy & Billing', isPremium: false, standard: 'Tariff Basis' },
  { id: 'electricity-bill', num: 13, title: 'Electricity Bill Calculator (₹)', category: 'Energy & Billing', isPremium: false, standard: 'Indian LT Slabs' },
  { id: 'unit-consumption', num: 14, title: 'Unit Consumption Calculator', category: 'Energy & Billing', isPremium: false, standard: 'kWh Metering' },
  { id: 'resistance-calc', num: 15, title: 'Conductor Resistance Calculator', category: 'Power & Circuits', isPremium: false, standard: 'IS 8130' },
  { id: 'series-parallel', num: 16, title: 'Series & Parallel Resistance', category: 'Power & Circuits', isPremium: false, standard: 'Circuit Theory' },
  { id: 'capacitor-bank', num: 17, title: 'Capacitor Bank Sizing', category: 'Sizing & Faults', isPremium: true, standard: 'IS 13340' },
  { id: 'generator-sizing', num: 18, title: 'Generator (DG) Sizing Calculator', category: 'Sizing & Faults', isPremium: true, standard: 'ISO 8528' },
  { id: 'mcb-guide', num: 19, title: 'MCB Rating Selection Guide', category: 'Protection', isPremium: false, standard: 'IS/IEC 60898-1' },
  { id: 'mccb-guide', num: 20, title: 'MCCB Rating Selection Guide', category: 'Protection', isPremium: true, standard: 'IS/IEC 60947-2' },
  { id: 'rccb-guide', num: 21, title: 'RCCB / ELCB Selection Guide', category: 'Protection', isPremium: false, standard: 'IS 12640 / IEC 61008' },
  { id: 'olr-guide', num: 22, title: 'Overload Relay Selection Guide', category: 'Protection', isPremium: false, standard: 'IEC 60947-4-1' },
  { id: 'earthing-calc', num: 23, title: 'Earthing Conductor Calculator', category: 'Sizing & Faults', isPremium: true, standard: 'IS 3043 / IEC 60364' },
  { id: 'short-circuit', num: 24, title: 'Short Circuit Current Calculator', category: 'Sizing & Faults', isPremium: true, standard: 'IEC 60909' },
  { id: 'efficiency-calc', num: 25, title: 'Electrical Efficiency Calculator', category: 'Power & Circuits', isPremium: false, standard: 'IEC 60034-2' },
  { id: 'pf-quick', num: 26, title: 'Power Factor Correction (Quick)', category: 'Sizing & Faults', isPremium: true, standard: 'IS 13340' },
  { id: 'cable-select', num: 27, title: 'Auto Cable Size Selection', category: 'Sizing & Faults', isPremium: true, standard: 'IS 3961 / IS 7098' },
  { id: 'motor-starting', num: 28, title: 'Motor Starting Current Estimator', category: 'Sizing & Faults', isPremium: true, standard: 'IS 12615' },
];

interface UtilityToolsHubProps {
  initialToolId?: string | null;
  onUpgrade: () => void;
}

export const UtilityToolsHub: React.FC<UtilityToolsHubProps> = ({ initialToolId, onUpgrade }) => {
  const [selectedId, setSelectedId] = useState<string | null>(initialToolId ?? null);
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<string>('All');
  const { isPremium } = useApp();

  const categories = ['All', 'Conversions', 'Power & Circuits', 'Protection', 'Sizing & Faults', 'Energy & Billing'];

  const filtered = UTILITY_TOOLS.filter((tool) => {
    const matchCat = cat === 'All' || tool.category === cat;
    const matchQ = !query.trim() || tool.title.toLowerCase().includes(query.toLowerCase()) || tool.standard.toLowerCase().includes(query.toLowerCase());
    return matchCat && matchQ;
  });

  if (selectedId) {
    const tool = UTILITY_TOOLS.find((t) => t.id === selectedId);
    if (tool) {
      return (
        <div className="space-y-4">
          <button
            onClick={() => setSelectedId(null)}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 dark:text-blue-400 hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            All 28 Electrical Tools
          </button>
          <SingleUtilityTool tool={tool} onUpgrade={onUpgrade} />
        </div>
      );
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <div className="text-xs text-slate-500 dark:text-slate-400">
          Specialized Suite · 28 Working Calculators &amp; Guides
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Electrical Calculators &amp; Selection Guides
        </h1>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter tools (e.g. MCB, earthing, DG, bill)..."
            className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
        <div className="flex items-center gap-1 overflow-x-auto pb-1">
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => setCat(c)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                cat === c
                  ? 'bg-slate-900 dark:bg-blue-700 text-white'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {filtered.map((tool) => (
          <button
            key={tool.id}
            onClick={() => setSelectedId(tool.id)}
            className="text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 hover:border-blue-400 dark:hover:border-blue-600 transition-colors space-y-1.5"
          >
            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span className="font-mono">{String(tool.num).padStart(2, '0')} · {tool.category}</span>
              {tool.isPremium && !isPremium && (
                <span className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-400 font-medium">
                  <Lock className="w-3 h-3" /> Pro
                </span>
              )}
            </div>
            <div className="text-sm font-semibold text-slate-900 dark:text-white">{tool.title}</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">{tool.standard}</div>
          </button>
        ))}
      </div>
    </div>
  );
};

/* ---------------- Individual Interactive Calculators (1–28) ---------------- */
const SingleUtilityTool: React.FC<{ tool: UtilityToolDef; onUpgrade: () => void }> = ({ tool, onUpgrade }) => {
  const { standards } = useApp();
  const [a, setA] = useState(10);
  const [b, setB] = useState(415);
  const [c, setC] = useState(0.85);
  const [d, setD] = useState(50);
  const [phase, setPhase] = useState<PhaseType>('3p');
  const [material, setMaterial] = useState<ConductorMaterial>('copper');
  const [insulation, setInsulation] = useState<InsulationType>('xlpe');
  const [startMethod, setStartMethod] = useState<StartingMethod>('star_delta');
  const [useSlab, setUseSlab] = useState(true);
  const [resistorsText, setResistorsText] = useState('10, 20, 30');
  const [appType, setAppType] = useState<'residential' | 'motor' | 'industrial'>('motor');

  const computed = useMemo((): {
    results: { label: string; value: string | number; unit?: string; primary?: boolean }[];
    formula: string;
    sub: string;
    notes: string[];
  } => {
    const mult = phase === '3p' ? SQRT3 : 1;
    switch (tool.id) {
      case 'ohms-law': {
        const v = a;
        const r = Math.max(0.01, d);
        const i = v / r;
        const p = v * i;
        return {
          results: [
            { label: 'Current (I)', value: round(i, 3), unit: 'A', primary: true },
            { label: 'Power (P)', value: round(p, 2), unit: 'W' },
            { label: 'Power (kW)', value: round(p / 1000, 3), unit: 'kW' },
          ],
          formula: 'I = V / R,   P = V × I',
          sub: `I = ${v} / ${r} = ${round(i, 3)} A`,
          notes: ['Valid for DC and purely resistive AC loads.'],
        };
      }
      case 'watt-to-kw': {
        const kw = a / 1000;
        const hp = kw / HP_TO_KW;
        return {
          results: [
            { label: 'Kilowatts (kW)', value: round(kw, 4), unit: 'kW', primary: true },
            { label: 'Horsepower (HP)', value: round(hp, 4), unit: 'HP' },
          ],
          formula: 'kW = W / 1000',
          sub: `${a} W / 1000 = ${round(kw, 4)} kW`,
          notes: ['1 kW = 1000 W = 1.341 HP (imperial mechanical).'],
        };
      }
      case 'kw-to-hp': {
        const hp = a / HP_TO_KW;
        return {
          results: [
            { label: 'Horsepower (HP)', value: round(hp, 3), unit: 'HP', primary: true },
            { label: 'Watts (W)', value: round(a * 1000, 0), unit: 'W' },
          ],
          formula: 'HP = kW / 0.7457',
          sub: `${a} / 0.7457 = ${round(hp, 3)} HP`,
          notes: ['Uses mechanical/imperial HP (745.7 W).'],
        };
      }
      case 'hp-to-kw': {
        const kw = a * HP_TO_KW;
        return {
          results: [
            { label: 'Kilowatts (kW)', value: round(kw, 3), unit: 'kW', primary: true },
            { label: 'Watts (W)', value: round(kw * 1000, 0), unit: 'W' },
          ],
          formula: 'kW = HP × 0.7457',
          sub: `${a} × 0.7457 = ${round(kw, 3)} kW`,
          notes: ['For motor electrical input kW, divide shaft kW by efficiency η.'],
        };
      }
      case 'amp-to-kw': {
        const kw = (mult * b * a * c) / 1000;
        const kva = (mult * b * a) / 1000;
        return {
          results: [
            { label: 'Active Power', value: round(kw, 2), unit: 'kW', primary: true },
            { label: 'Apparent Power', value: round(kva, 2), unit: 'kVA' },
          ],
          formula: phase === '3p' ? 'kW = (√3 × V × I × cosφ) / 1000' : 'kW = (V × I × cosφ) / 1000',
          sub: `kW = ${round(kw, 2)} kW at ${b} V, PF ${c}`,
          notes: ['Assumes balanced sinusoidal AC load.'],
        };
      }
      case 'kw-to-amp': {
        const amps = (a * 1000) / (mult * Math.max(1, b) * Math.max(0.1, c));
        return {
          results: [
            { label: 'Line Current', value: round(amps, 2), unit: 'A', primary: true },
            { label: 'Apparent Power', value: round(a / Math.max(0.1, c), 2), unit: 'kVA' },
          ],
          formula: phase === '3p' ? 'I = (kW × 1000) / (√3 × V × cosφ)' : 'I = (kW × 1000) / (V × cosφ)',
          sub: `I = ${round(amps, 2)} A`,
          notes: ['For motors, also divide by efficiency η (use Motor Calculator).'],
        };
      }
      case 'kva-to-amp': {
        const amps = (a * 1000) / (mult * Math.max(1, b));
        return {
          results: [{ label: 'Line Current', value: round(amps, 2), unit: 'A', primary: true }],
          formula: phase === '3p' ? 'I = (kVA × 1000) / (√3 × V)' : 'I = (kVA × 1000) / V',
          sub: `I = (${a} × 1000) / (${phase === '3p' ? '1.732 × ' : ''}${b}) = ${round(amps, 2)} A`,
          notes: ['Independent of power factor.'],
        };
      }
      case 'amp-to-kva': {
        const kva = (mult * b * a) / 1000;
        return {
          results: [{ label: 'Apparent Power', value: round(kva, 2), unit: 'kVA', primary: true }],
          formula: phase === '3p' ? 'kVA = (√3 × V × I) / 1000' : 'kVA = (V × I) / 1000',
          sub: `kVA = ${round(kva, 2)} kVA`,
          notes: ['Used for transformer, DG, and UPS sizing.'],
        };
      }
      case 'kw-to-kva': {
        const kva = a / Math.max(0.1, c);
        const kvar = Math.sqrt(Math.max(0, kva * kva - a * a));
        return {
          results: [
            { label: 'Apparent Power', value: round(kva, 2), unit: 'kVA', primary: true },
            { label: 'Reactive Power', value: round(kvar, 2), unit: 'kVAR' },
          ],
          formula: 'kVA = kW / cosφ',
          sub: `${a} / ${c} = ${round(kva, 2)} kVA`,
          notes: ['Lower PF increases required kVA capacity and cable current.'],
        };
      }
      case 'kvar-calc': {
        const phi = Math.acos(Math.min(1, Math.max(0.1, c)));
        const kvar = a * Math.tan(phi);
        const kva = a / Math.max(0.1, c);
        return {
          results: [
            { label: 'Reactive Power (Q)', value: round(kvar, 2), unit: 'kVAR', primary: true },
            { label: 'Apparent Power (S)', value: round(kva, 2), unit: 'kVA' },
            { label: 'Phase Angle', value: round((phi * 180) / Math.PI, 2), unit: 'deg' },
          ],
          formula: 'Q = P × tan(cos⁻¹(cosφ))',
          sub: `${a} × ${round(Math.tan(phi), 3)} = ${round(kvar, 2)} kVAR`,
          notes: ['Positive reactive power indicates inductive (lagging) load.'],
        };
      }
      case 'frequency-conv': {
        const freq = Math.max(1, d);
        const poles = Math.max(2, Math.round(a / 2) * 2);
        const syncRpm = (120 * freq) / poles;
        const radPerSec = 2 * Math.PI * freq;
        const periodMs = 1000 / freq;
        return {
          results: [
            { label: 'Sync Speed (Ns)', value: round(syncRpm, 0), unit: 'RPM', primary: true },
            { label: 'Angular Freq (ω)', value: round(radPerSec, 2), unit: 'rad/s' },
            { label: 'Cycle Period (T)', value: round(periodMs, 2), unit: 'ms' },
          ],
          formula: 'N_s = (120 × f) / P,   ω = 2πf',
          sub: `N_s = (120 × ${freq}) / ${poles} = ${round(syncRpm, 0)} RPM`,
          notes: ['Standard Indian grid frequency is 50 Hz.'],
        };
      }
      case 'energy-kwh':
      case 'unit-consumption': {
        const kw = a;
        const hrsPerDay = d;
        const daily = kw * hrsPerDay;
        const monthly = daily * 30;
        const yearly = daily * 365;
        return {
          results: [
            { label: 'Monthly Units', value: round(monthly, 1), unit: 'kWh', primary: true },
            { label: 'Daily Units', value: round(daily, 2), unit: 'kWh' },
            { label: 'Yearly Units', value: round(yearly, 0), unit: 'kWh' },
          ],
          formula: 'Energy (kWh) = Power (kW) × Hours',
          sub: `${kw} kW × ${hrsPerDay} h/day × 30 = ${round(monthly, 1)} kWh`,
          notes: ['1 Unit on Indian electricity meters = 1 kWh.'],
        };
      }
      case 'electricity-bill': {
        const bill = calculateElectricityBill(Math.max(0, a * 10), Math.max(0, d / 5), b / 2, Math.min(1, Math.max(0.5, c)), useSlab);
        return {
          results: [
            { label: 'Estimated Monthly Bill', value: `₹ ${bill.totalBill}`, primary: true },
            { label: 'Energy Charge', value: `₹ ${bill.energyCharge}` },
            { label: 'PF Adj. (Penalty/Rebate)', value: `₹ ${bill.pfAdjustment}` },
            { label: 'Electricity Duty (~9%)', value: `₹ ${bill.duty}` },
          ],
          formula: 'Total = Energy Charge + Fixed Charge + PF Adj. + Duty',
          sub: `${round(a * 10, 0)} kWh (${useSlab ? 'LT progressive slabs' : `₹${round(d / 5, 2)}/kWh flat`})`,
          notes: ['Indicative estimate only — actual DISCOM tariffs vary by Indian state and consumer category.'],
        };
      }
      case 'resistance-calc': {
        const rho20 = material === 'copper' ? 0.01724 : 0.02826;
        const alpha = material === 'copper' ? 0.00393 : 0.00403;
        const r = (rho20 * (1 + alpha * (c * 100 - 20)) * d) / Math.max(0.5, a);
        return {
          results: [
            { label: 'Resistance (R)', value: round(r, 4), unit: 'Ω', primary: true },
            { label: 'At Temp', value: `${round(c * 100, 0)}`, unit: '°C' },
          ],
          formula: 'R = ρ × (1 + α(T − 20)) × L / A',
          sub: `R = ${round(r, 4)} Ω for ${d} m of ${a} mm² ${material}`,
          notes: ['Resistivity ρ₂₀: Cu = 0.01724, Al = 0.02826 Ω·mm²/m.'],
        };
      }
      case 'series-parallel': {
        const nums = resistorsText
          .split(/[\s,]+/)
          .map(Number)
          .filter((n) => Number.isFinite(n) && n > 0);
        const rSeries = nums.reduce((s, x) => s + x, 0);
        const rParInv = nums.reduce((s, x) => s + 1 / x, 0);
        const rParallel = rParInv > 0 ? 1 / rParInv : 0;
        return {
          results: [
            { label: 'Series Total (R_s)', value: round(rSeries, 3), unit: 'Ω', primary: true },
            { label: 'Parallel Total (R_p)', value: round(rParallel, 3), unit: 'Ω', primary: true },
            { label: 'Resistor Count', value: nums.length },
          ],
          formula: 'R_s = ΣR_i,   1/R_p = Σ(1/R_i)',
          sub: `Values: ${nums.join(', ') || 'none'}`,
          notes: ['Enter positive comma-separated ohm values.'],
        };
      }
      case 'capacitor-bank':
      case 'pf-quick': {
        const pfRes = calculatePowerFactor({
          mode: 'kw_pf',
          kw: Math.max(1, a * 10),
          kva: 0,
          existingPf: Math.min(0.95, Math.max(0.3, c)),
          targetPf: 0.98,
          voltage: b,
          phase,
          frequencyHz: standards.defaultFrequencyHz,
        });
        return {
          results: [
            { label: 'Required Capacitor Bank', value: pfRes.requiredKvar, unit: 'kVAR', primary: true },
            { label: 'Delta Capacitance', value: pfRes.capacitorMicroFarads, unit: 'µF/φ' },
            { label: 'Current Reduction', value: `${pfRes.currentReductionPct}%` },
          ],
          formula: pfRes.formulaSymbolic,
          sub: pfRes.formulaSubstituted,
          notes: [pfRes.suggestedApfcSteps, 'Verify harmonics before switching un-detuned banks.'],
        };
      }
      case 'generator-sizing': {
        const dg = calculateDgSize(Math.max(1, a * 5), Math.min(1, Math.max(0.6, c)), d, startMethod, 0.92);
        return {
          results: [
            { label: 'Recommended DG Set', value: dg.recommendedDgKva, unit: 'kVA', primary: true },
            { label: 'Running Load', value: dg.runningKva, unit: 'kVA' },
            { label: 'Motor Start Surge', value: dg.startingSurgeKva, unit: 'kVA' },
            { label: 'Min Derated Size', value: dg.requiredKva, unit: 'kVA' },
          ],
          formula: 'kVA_DG ≥ max(kVA_run / 0.8, kVA_run + kVA_surge) / k_derate',
          sub: `Running ${round(a * 5, 1)} kW + ${d} HP (${startMethod})`,
          notes: ['Uses 80% continuous optimum loading and 0.92 site ambient/altitude derating factor.'],
        };
      }
      case 'mcb-guide': {
        const loadA = Math.max(0.5, a);
        const recIn = selectNextStandardRating(STANDARD_MCB_RATINGS, loadA * 1.15);
        const curve = appType === 'motor' ? 'Type D (10–20× In)' : appType === 'industrial' ? 'Type C (5–10× In)' : 'Type B (3–5× In)';
        return {
          results: [
            { label: 'Indicative MCB Rating', value: `${recIn}`, unit: 'A', primary: true },
            { label: 'Recommended Curve', value: curve },
            { label: 'Standard Breaking Cap.', value: appType === 'residential' ? '6–10 kA' : '10 kA' },
          ],
          formula: 'I_B ≤ I_n ≤ I_Z   (IEC 60898-1)',
          sub: `Load ${loadA} A × 1.15 margin → ${recIn} A ${curve}`,
          notes: ['CRITICAL: Always confirm cable derated ampacity Iz ≥ In AND loop impedance ensures magnetic tripping within 0.4 s.'],
        };
      }
      case 'mccb-guide': {
        const loadA = Math.max(5, a * 5);
        const recIn = selectNextStandardRating(STANDARD_MCCB_RATINGS, loadA * 1.25);
        return {
          results: [
            { label: 'Indicative MCCB Frame', value: `${recIn}`, unit: 'A', primary: true },
            { label: 'Release Type', value: recIn >= 250 ? 'LSIG Microprocessor' : 'Thermal-Magnetic Adj.' },
            { label: 'Icu Class', value: '36 / 50 kA (verify fault)' },
          ],
          formula: 'I_B ≤ I_r ≤ I_n ≤ I_Z   (IEC 60947-2)',
          sub: `Design ${loadA} A × 1.25 → ${recIn} A`,
          notes: ['Verify prospective short-circuit current (Icu ≥ Isc) and upstream selectivity/cascading tables before ordering.'],
        };
      }
      case 'rccb-guide': {
        const loadA = Math.max(5, a);
        const stdIn = [25, 40, 63, 80, 100].find((x) => x >= loadA * 1.1) ?? 100;
        const mA = appType === 'residential' ? '30 mA (Personal shock)' : appType === 'motor' ? '100 mA (Equipment/Fire)' : '300 mA (Fire protection)';
        return {
          results: [
            { label: 'RCCB Current Rating', value: `${stdIn}`, unit: 'A', primary: true },
            { label: 'Sensitivity (IΔn)', value: mA },
            { label: 'Waveform Type', value: appType === 'motor' ? 'Type A / F / B (VFD)' : 'Type A / AC' },
          ],
          formula: 'I_n(RCCB) ≥ Upstream MCB/Load,  IΔn ≤ 30 mA (life safety)',
          sub: `Selected ${stdIn} A · ${mA}`,
          notes: ['RCCB provides NO overload/short-circuit protection — always pair with MCB/MCCB or use an RCBO.'],
        };
      }
      case 'olr-guide': {
        const flc = Math.max(0.5, a);
        const mult = startMethod === 'star_delta' ? 0.58 : 1.0;
        const setVal = flc * mult;
        return {
          results: [
            { label: 'OLR Setting Current', value: round(setVal, 2), unit: 'A', primary: true },
            { label: 'Suggested Dial Range', value: `${round(setVal * 0.8, 1)}–${round(setVal * 1.25, 1)}`, unit: 'A' },
            { label: 'Trip Class', value: startMethod === 'dol' ? 'Class 10 / 10A' : 'Class 10 / 20' },
          ],
          formula: startMethod === 'star_delta' ? 'I_OLR (in delta) = 0.58 × FLC' : 'I_OLR = 1.0 × Nameplate FLC',
          sub: `FLC ${flc} A × ${mult} = ${round(setVal, 2)} A`,
          notes: ['Verify motor nameplate service factor and ambient temperature compensation.'],
        };
      }
      case 'earthing-calc': {
        const e = calculateEarthingConductor(Math.max(1, a), Math.max(0.1, c), material, insulation);
        return {
          results: [
            { label: 'Min Adiabatic Area (S)', value: e.minAreaSqMm, unit: 'mm²', primary: true },
            { label: 'Recommended Std Size', value: e.recommendedStdSqMm, unit: 'mm²' },
            { label: 'Material Constant (k)', value: e.kFactor },
          ],
          formula: 'S = (I_f × √t) / k   (IS 3043 / IEC 60364-5-54)',
          sub: `S = (${a * 1000} × √${c}) / ${e.kFactor} = ${e.minAreaSqMm} mm²`,
          notes: ['Always check minimum mechanical robustness size (e.g., ≥ 16 mm² Cu or 25 mm² Al/GI strip for main bonding per site spec).'],
        };
      }
      case 'short-circuit': {
        const kva = Math.max(10, d * 10);
        const zPct = Math.max(1, c * 5);
        const i2 = (kva * 1000) / (SQRT3 * Math.max(100, b));
        const iscKa = (i2 * (100 / zPct)) / 1000;
        const faultMva = (kva / 1000) * (100 / zPct);
        return {
          results: [
            { label: 'Secondary Isc (3φ)', value: round(iscKa, 2), unit: 'kA', primary: true },
            { label: 'Fault Level', value: round(faultMva, 2), unit: 'MVA' },
            { label: 'Secondary FLC', value: round(i2, 1), unit: 'A' },
          ],
          formula: 'I_sc = (I₂ × 100) / %Z',
          sub: `${kva} kVA, %Z = ${round(zPct, 2)}% → ${round(iscKa, 2)} kA`,
          notes: ['Assumes infinite HV bus. Include cable impedance downstream to reduce fault level at sub-panels.'],
        };
      }
      case 'efficiency-calc': {
        const pIn = Math.max(0.1, d);
        const pOut = Math.min(pIn, Math.max(0, a));
        const eta = (pOut / pIn) * 100;
        const loss = pIn - pOut;
        return {
          results: [
            { label: 'Efficiency (η)', value: `${round(eta, 2)}%`, primary: true },
            { label: 'Power Losses', value: round(loss, 3), unit: 'kW' },
          ],
          formula: 'η (%) = (P_out / P_in) × 100',
          sub: `(${pOut} / ${pIn}) × 100 = ${round(eta, 2)}%`,
          notes: ['Losses appear primarily as heat in windings, core, and mechanical friction.'],
        };
      }
      case 'cable-select': {
        const rec = findRecommendedCableSize(
          material,
          Math.max(1, a),
          insulation,
          'air_tray',
          '3.5c',
          40,
          1,
          1.5,
          standards,
          standards.maxVoltageDropPowerPct,
          d,
          b,
          phase,
          c
        );
        return {
          results: [
            { label: `Selected ${material === 'copper' ? 'Cu' : 'Al'} Cable`, value: `${rec.runsNeeded > 1 ? rec.runsNeeded + '×' : ''}${rec.size}`, unit: 'mm²', primary: true },
            { label: 'Derated Capacity', value: round(rec.deratedAmps, 1), unit: 'A' },
            { label: 'Est. Voltage Drop', value: `${round(rec.vdPct, 2)}%` },
          ],
          formula: 'Select min S where Iz ≥ Ib AND ΔV ≤ 5%',
          sub: `For ${a} A over ${d} m (${material}, ${insulation.toUpperCase()})`,
          notes: ['Re-verify exact grouping and ambient temperature in the dedicated Copper / Aluminium Cable Calculator.'],
        };
      }
      case 'motor-starting': {
        const flc = Math.max(1, a);
        const mult = startMethod === 'vfd' ? 1.3 : startMethod === 'soft_starter' ? 3.0 : startMethod === 'star_delta' ? 2.3 : 6.5;
        return {
          results: [
            { label: 'Peak Starting Current', value: round(flc * mult, 1), unit: 'A', primary: true },
            { label: 'Multiplier', value: `${mult}× FLC` },
            { label: 'Start Method', value: startMethod.replace('_', '-') },
          ],
          formula: 'I_start = k_start × I_FLC',
          sub: `${mult} × ${flc} A = ${round(flc * mult, 1)} A`,
          notes: ['Confirm supply transformer & DG transient voltage dip stays within ≤ 15% during motor acceleration.'],
        };
      }
      default:
        return { results: [], formula: '', sub: '', notes: [] };
    }
  }, [tool.id, a, b, c, d, phase, material, insulation, startMethod, useSlab, resistorsText, appType, standards]);

  const rawResults: Record<string, string | number> = {};
  computed.results.forEach((r) => {
    rawResults[r.label] = `${r.value}${r.unit ? ' ' + r.unit : ''}`;
  });

  return (
    <CalcShell
      calculatorId={`util-${tool.id}`}
      title={tool.title}
      subtitle={`Specialized engineering tool #${tool.num} · ${tool.category}`}
      standardRef={tool.standard}
      isPremiumFeature={tool.isPremium}
      onUpgradeClick={onUpgrade}
      rawInputs={{ a, b, c, d, phase, material }}
      rawResults={rawResults}
      report={{
        calculatorTitle: tool.title,
        standardRef: tool.standard,
        summary: computed.results[0] ? `${computed.results[0].label}: ${computed.results[0].value} ${computed.results[0].unit ?? ''}` : tool.title,
        inputs: [
          { label: 'Primary Input (A / kW / V / HP)', value: String(a) },
          { label: 'Voltage (V)', value: String(b) },
          { label: 'Factor / PF / t', value: String(c) },
          { label: 'Length / R / Hours / Freq', value: String(d) },
        ],
        results: computed.results.map((r) => ({
          label: r.label,
          value: String(r.value),
          unit: r.unit,
          highlight: r.primary,
        })),
        formula: computed.formula,
        substitutedFormula: computed.sub,
        assumptions: computed.notes,
        safetyNotes: [
          'Indicative calculation only. Verify all protection ratings, fault currents, and earthing per applicable IS/IEC standards and CEA Regulations.',
        ],
      }}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          {tool.id === 'series-parallel' ? (
            <div>
              <FieldLabel label="Resistor Values (Ω, comma-separated)" />
              <input
                type="text"
                value={resistorsText}
                onChange={(e) => setResistorsText(e.target.value)}
                className={inputCls}
              />
            </div>
          ) : (
            <>
              <div>
                <FieldLabel
                  label={
                    tool.id === 'ohms-law' ? 'Voltage (V)' :
                    tool.id === 'watt-to-kw' ? 'Power (Watts)' :
                    tool.id === 'hp-to-kw' ? 'Power (HP)' :
                    tool.id === 'kw-to-hp' || tool.id === 'kw-to-amp' || tool.id === 'kw-to-kva' || tool.id === 'kvar-calc' ? 'Power (kW)' :
                    tool.id === 'kva-to-amp' ? 'Apparent Power (kVA)' :
                    tool.id === 'frequency-conv' ? 'Motor Poles (2, 4, 6, 8)' :
                    tool.id === 'energy-kwh' || tool.id === 'unit-consumption' ? 'Load Power (kW)' :
                    tool.id === 'electricity-bill' ? 'Monthly Units (×10 kWh)' :
                    tool.id === 'resistance-calc' ? 'Cross-section Area (mm²)' :
                    tool.id === 'capacitor-bank' || tool.id === 'pf-quick' ? 'Active Load (×10 kW)' :
                    tool.id === 'generator-sizing' ? 'Running Load (×5 kW)' :
                    tool.id === 'mccb-guide' ? 'Load Current (×5 A)' :
                    tool.id === 'earthing-calc' ? 'Fault Current (kA)' :
                    tool.id === 'efficiency-calc' ? 'Output Power (kW)' :
                    'Current / Rating (A)'
                  }
                />
                <input type="number" step="0.5" value={a} onChange={(e) => setA(Number(e.target.value))} className={inputCls} />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <FieldLabel label="Voltage (V)" />
                  <input type="number" value={b} onChange={(e) => setB(Number(e.target.value))} className={inputCls} />
                </div>
                <div>
                  <FieldLabel label={tool.id === 'earthing-calc' ? 'Fault Time (s)' : tool.id === 'short-circuit' ? 'Impedance (×5%)' : 'PF / Factor'} />
                  <input type="number" step="0.05" value={c} onChange={(e) => setC(Number(e.target.value))} className={inputCls} />
                </div>
              </div>

              <div>
                <FieldLabel
                  label={
                    tool.id === 'ohms-law' ? 'Resistance (Ω)' :
                    tool.id === 'frequency-conv' ? 'Frequency (Hz)' :
                    tool.id === 'energy-kwh' || tool.id === 'unit-consumption' ? 'Hours per Day' :
                    tool.id === 'electricity-bill' ? 'Flat Tariff (×0.2 ₹/kWh)' :
                    tool.id === 'generator-sizing' ? 'Largest Motor (HP)' :
                    tool.id === 'short-circuit' ? 'Transformer (×10 kVA)' :
                    tool.id === 'efficiency-calc' ? 'Input Power (kW)' :
                    'Length (m) / Secondary Input'
                  }
                />
                <input type="number" value={d} onChange={(e) => setD(Number(e.target.value))} className={inputCls} />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <FieldLabel label="Phase" />
                  <select value={phase} onChange={(e) => setPhase(e.target.value as PhaseType)} className={selectCls}>
                    <option value="3p">3-Phase (3φ)</option>
                    <option value="1p">1-Phase (1φ)</option>
                  </select>
                </div>
                <div>
                  <FieldLabel label="Material" />
                  <select value={material} onChange={(e) => setMaterial(e.target.value as ConductorMaterial)} className={selectCls}>
                    <option value="copper">Copper</option>
                    <option value="aluminium">Aluminium</option>
                  </select>
                </div>
              </div>

              {(tool.id === 'earthing-calc' || tool.id === 'cable-select') && (
                <div>
                  <FieldLabel label="Insulation" />
                  <select value={insulation} onChange={(e) => setInsulation(e.target.value as InsulationType)} className={selectCls}>
                    <option value="xlpe">XLPE (90°C)</option>
                    <option value="pvc">PVC (70°C)</option>
                  </select>
                </div>
              )}

              {(tool.id === 'generator-sizing' || tool.id === 'olr-guide' || tool.id === 'motor-starting') && (
                <div>
                  <FieldLabel label="Starting Method" />
                  <select value={startMethod} onChange={(e) => setStartMethod(e.target.value as StartingMethod)} className={selectCls}>
                    <option value="dol">DOL</option>
                    <option value="star_delta">Star-Delta</option>
                    <option value="soft_starter">Soft Starter</option>
                    <option value="vfd">VFD</option>
                  </select>
                </div>
              )}

              {(tool.id === 'mcb-guide' || tool.id === 'rccb-guide') && (
                <div>
                  <FieldLabel label="Application" />
                  <select value={appType} onChange={(e) => setAppType(e.target.value as 'residential' | 'motor' | 'industrial')} className={selectCls}>
                    <option value="residential">Residential / Lighting</option>
                    <option value="motor">Motor / Inductive / VFD</option>
                    <option value="industrial">Industrial / Mixed</option>
                  </select>
                </div>
              )}

              {tool.id === 'electricity-bill' && (
                <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                  <input type="checkbox" checked={useSlab} onChange={(e) => setUseSlab(e.target.checked)} className="rounded accent-blue-700" />
                  Use Indian LT progressive slab tariff
                </label>
              )}
            </>
          )}
        </div>

        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {computed.results.map((r, i) => (
            <ResultMetric key={i} label={r.label} value={r.value} unit={r.unit} primary={r.primary} />
          ))}
        </div>
      </div>
    </CalcShell>
  );
};
