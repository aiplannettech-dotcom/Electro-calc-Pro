import React, { useMemo, useState } from 'react';
import { calculateCableCapacity, findRecommendedCableSize } from '../../engine/calculations';
import {
  CORE_LABELS,
  INSTALLATION_METHOD_LABELS,
  STANDARD_CABLE_SIZES,
} from '../../engine/standardsData';
import { useApp } from '../../context/AppContext';
import {
  ConductorMaterial,
  CoreCount,
  InstallationMethod,
  InsulationType,
  PhaseType,
} from '../../types/electro';
import { CalcShell, FieldLabel, inputCls, ResultMetric, selectCls } from '../CalcShell';

interface CableCalculatorProps {
  defaultMaterial: ConductorMaterial;
  onUpgrade: () => void;
}

export const CableCalculator: React.FC<CableCalculatorProps> = ({ defaultMaterial, onUpgrade }) => {
  const { standards } = useApp();
  const [size, setSize] = useState(25);
  const [cores, setCores] = useState<CoreCount>('3.5c');
  const [phase, setPhase] = useState<PhaseType>('3p');
  const [voltage, setVoltage] = useState(standards.defaultVoltage3P);
  const [powerFactor, setPowerFactor] = useState(0.85);
  const [insulation, setInsulation] = useState<InsulationType>('xlpe');
  const [method, setMethod] = useState<InstallationMethod>('air_tray');
  const [ambientTempC, setAmbientTempC] = useState(40);
  const [groupingCircuits, setGroupingCircuits] = useState(1);
  const [soilResistivity, setSoilResistivity] = useState(1.5);
  const [lengthMeters, setLengthMeters] = useState(50);
  const [targetLoadAmps, setTargetLoadAmps] = useState(60);

  const primaryRes = useMemo(
    () =>
      calculateCableCapacity(
        {
          material: defaultMaterial,
          size,
          cores,
          phase,
          voltage,
          powerFactor,
          insulation,
          method,
          ambientTempC,
          groupingCircuits,
          soilResistivity,
          lengthMeters,
        },
        standards
      ),
    [defaultMaterial, size, cores, phase, voltage, powerFactor, insulation, method, ambientTempC, groupingCircuits, soilResistivity, lengthMeters, standards]
  );

  const altMaterial: ConductorMaterial = defaultMaterial === 'copper' ? 'aluminium' : 'copper';
  const compareRes = useMemo(
    () =>
      calculateCableCapacity(
        {
          material: altMaterial,
          size,
          cores,
          phase,
          voltage,
          powerFactor,
          insulation,
          method,
          ambientTempC,
          groupingCircuits,
          soilResistivity,
          lengthMeters,
        },
        standards
      ),
    [altMaterial, size, cores, phase, voltage, powerFactor, insulation, method, ambientTempC, groupingCircuits, soilResistivity, lengthMeters, standards]
  );

  const recForTarget = useMemo(
    () =>
      findRecommendedCableSize(
        defaultMaterial,
        targetLoadAmps,
        insulation,
        method,
        cores,
        ambientTempC,
        groupingCircuits,
        soilResistivity,
        standards,
        standards.maxVoltageDropPowerPct,
        lengthMeters,
        voltage,
        phase,
        powerFactor
      ),
    [defaultMaterial, targetLoadAmps, insulation, method, cores, ambientTempC, groupingCircuits, soilResistivity, standards, lengthMeters, voltage, phase, powerFactor]
  );

  const cuAmps = defaultMaterial === 'copper' ? primaryRes.deratedAmps : compareRes.deratedAmps;
  const alAmps = defaultMaterial === 'aluminium' ? primaryRes.deratedAmps : compareRes.deratedAmps;
  const maxBar = Math.max(cuAmps, alAmps, 1);

  const isBuried = method === 'buried_direct' || method === 'buried_duct';
  const matLabel = defaultMaterial === 'copper' ? 'Copper' : 'Aluminium';
  const altLabel = altMaterial === 'copper' ? 'Copper' : 'Aluminium';

  return (
    <CalcShell
      calculatorId={defaultMaterial === 'copper' ? 'copper-cable' : 'aluminium-cable'}
      title={`${matLabel} Cable Current Capacity Calculator`}
      subtitle={`Derated ampacity, load capacity, voltage drop, protection ceiling, and side-by-side Copper vs Aluminium comparison using IS 3961 / IS 7098 / IEC 60364-5-52 factors.`}
      standardRef="IS 3961 / IS 1554 / IS 7098 / IEC 60364-5-52"
      onUpgradeClick={onUpgrade}
      rawInputs={{
        material: defaultMaterial,
        size,
        cores,
        phase,
        voltage,
        powerFactor,
        insulation,
        method,
        ambientTempC,
        groupingCircuits,
        soilResistivity,
        lengthMeters,
      }}
      rawResults={{
        baseAmps: primaryRes.baseAmps,
        deratedAmps: primaryRes.deratedAmps,
        combinedDerating: primaryRes.combinedDerating,
        recommendedLoadKw: primaryRes.recommendedLoadKw,
        voltageDropPct: primaryRes.voltageDropPct,
        maxProtectionRatingA: primaryRes.maxProtectionRatingA,
      }}
      report={{
        calculatorTitle: `${matLabel} Cable Current Capacity`,
        standardRef: 'IS 3961 / IS 1554 / IS 7098 / IEC 60364-5-52',
        summary: `${size} mm² ${matLabel} ${insulation.toUpperCase()} (${cores}) · ${INSTALLATION_METHOD_LABELS[method]} → ${primaryRes.deratedAmps} A derated`,
        inputs: [
          { label: 'Conductor Material', value: matLabel },
          { label: 'Cable Size', value: `${size} sq.mm` },
          { label: 'Cores / Insulation', value: `${CORE_LABELS[cores]} · ${insulation.toUpperCase()} (${insulation === 'xlpe' ? '90°C' : '70°C'})` },
          { label: 'Installation Method', value: INSTALLATION_METHOD_LABELS[method] },
          { label: 'Supply System', value: `${phase === '3p' ? '3-Phase' : '1-Phase'} · ${voltage} V · PF ${powerFactor}` },
          { label: 'Ambient Temperature', value: `${ambientTempC} °C` },
          { label: 'Grouped Circuits', value: String(groupingCircuits) },
          { label: 'Run Length', value: `${lengthMeters} m` },
        ],
        results: [
          { label: 'Base Rated Ampacity (Ib)', value: String(primaryRes.baseAmps), unit: 'A' },
          { label: 'Combined Derating Factor', value: String(primaryRes.combinedDerating) },
          { label: 'Derated Current Capacity (Iz)', value: String(primaryRes.deratedAmps), unit: 'A', highlight: true },
          { label: 'Max Recommended Load', value: String(primaryRes.recommendedLoadKw), unit: 'kW' },
          { label: 'Single-Phase Load Capacity', value: String(primaryRes.maxLoadKw1P), unit: 'kW' },
          { label: 'Three-Phase Load Capacity', value: String(primaryRes.maxLoadKw3P), unit: 'kW' },
          { label: `Voltage Drop at ${primaryRes.deratedAmps} A`, value: `${primaryRes.voltageDropVolts} V (${primaryRes.voltageDropPct}%)` },
          { label: 'Max Protection Rating Ceiling (In ≤ Iz)', value: `≤ ${primaryRes.maxProtectionRatingA}`, unit: 'A' },
        ],
        formula: primaryRes.formulaSymbolic,
        substitutedFormula: primaryRes.formulaSubstituted,
        assumptions: [
          `Base ampacity references ${isBuried ? '30°C ground' : '40°C ambient air'} (Indian standard basis).`,
          `Derating breakdown: k_temp = ${primaryRes.tempFactor}, k_inst = ${primaryRes.installFactor}, k_core = ${primaryRes.coreFactor}, k_group = ${primaryRes.groupingFactor}, k_soil = ${primaryRes.soilFactor}.`,
          `Conductor impedance at operating temperature: R = ${primaryRes.rOhmPerKm} Ω/km, X = ${primaryRes.xOhmPerKm} Ω/km.`,
          primaryRes.overridden ? 'Base ampacity includes an active Admin standards override.' : 'Using built-in verified IS/IEC reference baseline table.',
        ],
        safetyNotes: [
          'Cable ampacity ALWAYS depends on installation method, ambient temperature, insulation grade, and circuit grouping. Never rely on cross-sectional area alone.',
          'Protection device rating (In) must satisfy IB ≤ In ≤ Iz AND withstand prospective short-circuit thermal energy (k²S² ≥ I²t).',
          'Confirm manufacturer datasheet ampacity for armoured/unarmoured cable construction before procurement.',
        ],
      }}
    >
      {/* Cable size quick picker */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2.5">
        <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Standard Conductor Cross-Section (sq.mm)
        </div>
        <div className="flex flex-wrap gap-1.5">
          {STANDARD_CABLE_SIZES.map((s) => (
            <button
              key={s}
              onClick={() => setSize(s)}
              className={`px-2.5 py-1.5 text-xs font-mono tabular-nums rounded-md border transition-colors ${
                size === s
                  ? 'bg-blue-700 border-blue-700 text-white font-semibold'
                  : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-blue-400'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Inputs */}
        <div className="xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white pb-2 border-b border-slate-100 dark:border-slate-800">
            Installation &amp; Derating Conditions
          </h2>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel label="Number of Cores" />
              <select value={cores} onChange={(e) => setCores(e.target.value as CoreCount)} className={selectCls}>
                {Object.entries(CORE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <FieldLabel label="Insulation Type" />
              <select value={insulation} onChange={(e) => setInsulation(e.target.value as InsulationType)} className={selectCls}>
                <option value="xlpe">XLPE (90°C)</option>
                <option value="pvc">PVC (70°C)</option>
              </select>
            </div>
          </div>

          <div>
            <FieldLabel label="Installation Method" />
            <select value={method} onChange={(e) => setMethod(e.target.value as InstallationMethod)} className={selectCls}>
              {Object.entries(INSTALLATION_METHOD_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel label="Phase System" />
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-950 rounded-lg">
                <button
                  onClick={() => {
                    setPhase('1p');
                    setVoltage(standards.defaultVoltage1P);
                  }}
                  className={`py-2 text-xs font-medium rounded-md ${
                    phase === '1p' ? 'bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-400 shadow-sm' : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  1-Phase
                </button>
                <button
                  onClick={() => {
                    setPhase('3p');
                    setVoltage(standards.defaultVoltage3P);
                  }}
                  className={`py-2 text-xs font-medium rounded-md ${
                    phase === '3p' ? 'bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-400 shadow-sm' : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  3-Phase
                </button>
              </div>
            </div>
            <div>
              <FieldLabel label="System Voltage (V)" />
              <input
                type="number"
                value={voltage}
                onChange={(e) => setVoltage(Math.max(50, Number(e.target.value)))}
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel label={isBuried ? 'Ground Temp (°C)' : 'Ambient Temp (°C)'} hint={`k=${primaryRes.tempFactor}`} />
              <input
                type="number"
                min="15"
                max="65"
                value={ambientTempC}
                onChange={(e) => setAmbientTempC(Number(e.target.value))}
                className={inputCls}
              />
            </div>
            <div>
              <FieldLabel label="Grouped Circuits" hint={`k=${primaryRes.groupingFactor}`} />
              <input
                type="number"
                min="1"
                max="20"
                value={groupingCircuits}
                onChange={(e) => setGroupingCircuits(Math.max(1, Number(e.target.value)))}
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel label="Run Length (m)" />
              <input
                type="number"
                min="0"
                value={lengthMeters}
                onChange={(e) => setLengthMeters(Math.max(0, Number(e.target.value)))}
                className={inputCls}
              />
            </div>
            <div>
              <FieldLabel label="Power Factor" />
              <input
                type="number"
                min="0.2"
                max="1"
                step="0.01"
                value={powerFactor}
                onChange={(e) => setPowerFactor(Number(e.target.value))}
                className={inputCls}
              />
            </div>
          </div>

          {isBuried && (
            <div>
              <FieldLabel label="Soil Thermal Resistivity (K·m/W)" hint={`k=${primaryRes.soilFactor}`} />
              <select
                value={soilResistivity}
                onChange={(e) => setSoilResistivity(Number(e.target.value))}
                className={selectCls}
              >
                <option value={1.0}>1.0 K·m/W (Wet clay / sand)</option>
                <option value={1.5}>1.5 K·m/W (Standard Indian soil)</option>
                <option value={2.0}>2.0 K·m/W (Dry loam)</option>
                <option value={2.5}>2.5 K·m/W (Dry sand)</option>
                <option value={3.0}>3.0 K·m/W (Very dry rocky)</option>
              </select>
            </div>
          )}
        </div>

        {/* Results */}
        <div className="xl:col-span-7 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <ResultMetric
              label={`Derated ${matLabel} Capacity (Iz)`}
              value={primaryRes.deratedAmps}
              unit="A"
              sub={`Base ${primaryRes.baseAmps} A × ${primaryRes.combinedDerating} derating`}
              primary
            />
            <ResultMetric
              label={`Max Load (${phase === '3p' ? '3-Phase' : '1-Phase'})`}
              value={primaryRes.recommendedLoadKw}
              unit="kW"
              sub={`${primaryRes.maxLoadKva} kVA at PF ${powerFactor}`}
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <ResultMetric label="1φ Capacity" value={primaryRes.maxLoadKw1P} unit="kW" />
            <ResultMetric label="3φ Capacity" value={primaryRes.maxLoadKw3P} unit="kW" />
            <ResultMetric
              label="V-Drop @ Full Cap."
              value={`${primaryRes.voltageDropPct}%`}
              sub={`${primaryRes.voltageDropVolts} V over ${lengthMeters}m`}
              tone={primaryRes.voltageDropPct <= 5 ? 'ok' : 'warn'}
            />
            <ResultMetric
              label="Breaker Ceiling"
              value={`≤ ${primaryRes.maxProtectionRatingA}`}
              unit="A"
              sub="Verify Isc & IB ≤ In ≤ Iz"
            />
          </div>

          {/* Copper vs Aluminium Comparison Card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Copper vs Aluminium Comparison ({size} sq.mm {insulation.toUpperCase()})
              </h3>
              <span className="text-xs text-slate-500 dark:text-slate-400">Same derating</span>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-mono tabular-nums">
                  <span className="font-sans font-medium text-slate-700 dark:text-slate-300">Copper (Cu)</span>
                  <span className="font-semibold text-amber-700 dark:text-amber-400">{cuAmps} A</span>
                </div>
                <div className="h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-600 rounded-full transition-all duration-200"
                    style={{ width: `${(cuAmps / maxBar) * 100}%` }}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs font-mono tabular-nums">
                  <span className="font-sans font-medium text-slate-700 dark:text-slate-300">Aluminium (Al)</span>
                  <span className="font-semibold text-blue-700 dark:text-blue-400">{alAmps} A</span>
                </div>
                <div className="h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-600 rounded-full transition-all duration-200"
                    style={{ width: `${(alAmps / maxBar) * 100}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-4 text-xs text-slate-600 dark:text-slate-400">
              <div>
                {altLabel} capacity: <strong className="font-mono text-slate-900 dark:text-white">{compareRes.deratedAmps} A</strong> ({compareRes.recommendedLoadKw} kW)
              </div>
              <div className="text-right">
                Ratio (Cu / Al): <strong className="font-mono text-slate-900 dark:text-white">{alAmps > 0 ? (cuAmps / alAmps).toFixed(2) : '—'}×</strong>
              </div>
            </div>
          </div>

          {/* Recommended Cable Size Finder for Entered Load */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-sm font-semibold text-slate-900 dark:text-white">
                Find Recommended {matLabel} Size for Your Load
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Accounts for entered derating factors and max {standards.maxVoltageDropPowerPct}% voltage drop over {lengthMeters} m.
              </div>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <div className="w-28">
                <input
                  type="number"
                  min="1"
                  value={targetLoadAmps}
                  onChange={(e) => setTargetLoadAmps(Math.max(1, Number(e.target.value)))}
                  className={inputCls + ' py-2 text-sm'}
                  aria-label="Target load current in amperes"
                />
                <div className="text-[10px] text-slate-400 mt-0.5 text-center">Load Current (A)</div>
              </div>
              <div className="text-right">
                <div className="font-mono text-xl font-bold text-blue-700 dark:text-blue-400 tabular-nums">
                  {recForTarget.runsNeeded > 1 ? `${recForTarget.runsNeeded}×` : ''}
                  {recForTarget.size} mm²
                </div>
                <div className="text-[11px] font-mono text-slate-500 tabular-nums">
                  {recForTarget.deratedAmps} A · {recForTarget.vdPct}% VD
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </CalcShell>
  );
};
