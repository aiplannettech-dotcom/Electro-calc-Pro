import React, { useMemo, useState } from 'react';
import { calculateVoltageDrop } from '../../engine/calculations';
import { STANDARD_CABLE_SIZES } from '../../engine/standardsData';
import { useApp } from '../../context/AppContext';
import { ConductorMaterial, InsulationType, PhaseType } from '../../types/electro';
import { CalcShell, FieldLabel, inputCls, ResultMetric, selectCls } from '../CalcShell';

export const VoltageDropCalculator: React.FC<{ onUpgrade: () => void }> = ({ onUpgrade }) => {
  const { standards } = useApp();
  const [size, setSize] = useState(50);
  const [material, setMaterial] = useState<ConductorMaterial>('aluminium');
  const [insulation, setInsulation] = useState<InsulationType>('xlpe');
  const [lengthMeters, setLengthMeters] = useState(120);
  const [currentAmps, setCurrentAmps] = useState(75);
  const [phase, setPhase] = useState<PhaseType>('3p');
  const [voltage, setVoltage] = useState(standards.defaultVoltage3P);
  const [powerFactor, setPowerFactor] = useState(0.85);

  const res = useMemo(
    () =>
      calculateVoltageDrop({
        material,
        size,
        lengthMeters,
        currentAmps,
        voltage,
        phase,
        powerFactor,
        insulation,
      }),
    [material, size, lengthMeters, currentAmps, voltage, phase, powerFactor, insulation]
  );

  const barScale = Math.min(100, (res.dropPct / 10) * 100);

  return (
    <CalcShell
      calculatorId="voltage-drop"
      title="Voltage Drop Calculator"
      subtitle="Compute phasor voltage drop (Volts & %), load-end terminal voltage, and I²R line loss against IS 732 / IEC 60364 limits."
      standardRef="IS 732 / IEC 60364-5-52"
      onUpgradeClick={onUpgrade}
      rawInputs={{ size, material, insulation, lengthMeters, currentAmps, phase, voltage, powerFactor }}
      rawResults={{
        dropVolts: res.dropVolts,
        dropPct: res.dropPct,
        loadEndVoltage: res.loadEndVoltage,
        powerLossWatts: res.powerLossWatts,
      }}
      report={{
        calculatorTitle: 'Voltage Drop Analysis',
        standardRef: 'IS 732 / IEC 60364-5-52',
        summary: `${size} mm² ${material} · ${lengthMeters} m · ${currentAmps} A → ${res.dropVolts} V (${res.dropPct}%)`,
        inputs: [
          { label: 'Conductor', value: `${size} sq.mm ${material === 'copper' ? 'Copper' : 'Aluminium'} (${insulation.toUpperCase()})` },
          { label: 'One-Way Length', value: `${lengthMeters} m` },
          { label: 'Load Current', value: `${currentAmps} A` },
          { label: 'System Voltage & Phase', value: `${voltage} V · ${phase === '3p' ? '3-Phase' : '1-Phase'}` },
          { label: 'Load Power Factor', value: String(powerFactor) },
        ],
        results: [
          { label: 'Voltage Drop (Volts)', value: String(res.dropVolts), unit: 'V', highlight: true },
          { label: 'Voltage Drop (%)', value: `${res.dropPct}%`, highlight: true },
          { label: 'Estimated Load-End Voltage', value: String(res.loadEndVoltage), unit: 'V' },
          { label: 'Conductor I²R Power Loss', value: String(res.powerLossWatts), unit: 'W' },
          { label: 'Lighting Limit (≤ 3%)', value: res.lightingStatus === 'pass' ? 'PASS' : 'EXCEEDS LIMIT' },
          { label: 'Power Feeder Limit (≤ 5%)', value: res.powerStatus === 'pass' ? 'PASS' : 'EXCEEDS LIMIT' },
        ],
        formula: res.formulaSymbolic,
        substitutedFormula: res.formulaSubstituted,
        assumptions: [
          `Uses operating-temperature AC resistance R = ${res.rOhmPerKm} Ω/km and inductive reactance X = ${res.xOhmPerKm} Ω/km (50 Hz).`,
          'One-way route length entered (return path already accounted for via ×2 in 1φ and ×√3 in 3φ).',
        ],
        safetyNotes: [
          'For motor starting voltage dip (which can reach 10–15% under DOL), verify starting current separately so starter contactors do not drop out.',
          'Check derated ampacity in Aluminium/Copper Cable Calculator in parallel — passing voltage drop does not guarantee thermal compliance.',
        ],
      }}
    >
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel label="Material" />
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-950 rounded-lg">
                <button
                  onClick={() => setMaterial('copper')}
                  className={`py-2 text-xs font-medium rounded-md ${material === 'copper' ? 'bg-white dark:bg-slate-800 text-amber-700 dark:text-amber-400 shadow-sm' : 'text-slate-500'}`}
                >
                  Copper
                </button>
                <button
                  onClick={() => setMaterial('aluminium')}
                  className={`py-2 text-xs font-medium rounded-md ${material === 'aluminium' ? 'bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-400 shadow-sm' : 'text-slate-500'}`}
                >
                  Aluminium
                </button>
              </div>
            </div>
            <div>
              <FieldLabel label="Cable Size (sq.mm)" />
              <select value={size} onChange={(e) => setSize(Number(e.target.value))} className={selectCls}>
                {STANDARD_CABLE_SIZES.map((s) => (
                  <option key={s} value={s}>{s} sq.mm</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel label="Length (meters)" />
              <input type="number" min="1" value={lengthMeters} onChange={(e) => setLengthMeters(Math.max(0, Number(e.target.value)))} className={inputCls} />
            </div>
            <div>
              <FieldLabel label="Load Current (A)" />
              <input type="number" min="0" value={currentAmps} onChange={(e) => setCurrentAmps(Math.max(0, Number(e.target.value)))} className={inputCls} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel label="Phase" />
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-950 rounded-lg">
                <button
                  onClick={() => { setPhase('1p'); setVoltage(standards.defaultVoltage1P); }}
                  className={`py-2 text-xs font-medium rounded-md ${phase === '1p' ? 'bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-400 shadow-sm' : 'text-slate-500'}`}
                >
                  1-Phase
                </button>
                <button
                  onClick={() => { setPhase('3p'); setVoltage(standards.defaultVoltage3P); }}
                  className={`py-2 text-xs font-medium rounded-md ${phase === '3p' ? 'bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-400 shadow-sm' : 'text-slate-500'}`}
                >
                  3-Phase
                </button>
              </div>
            </div>
            <div>
              <FieldLabel label="Supply Voltage (V)" />
              <input type="number" min="12" value={voltage} onChange={(e) => setVoltage(Math.max(12, Number(e.target.value)))} className={inputCls} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel label="Power Factor" />
              <input type="number" min="0.1" max="1" step="0.01" value={powerFactor} onChange={(e) => setPowerFactor(Number(e.target.value))} className={inputCls} />
            </div>
            <div>
              <FieldLabel label="Insulation" />
              <select value={insulation} onChange={(e) => setInsulation(e.target.value as InsulationType)} className={selectCls}>
                <option value="xlpe">XLPE (90°C)</option>
                <option value="pvc">PVC (70°C)</option>
              </select>
            </div>
          </div>
        </div>

        <div className="xl:col-span-7 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <ResultMetric
              label="Voltage Drop (%)"
              value={`${res.dropPct}%`}
              sub={`${res.dropVolts} V across ${lengthMeters} m`}
              primary
              tone={res.powerStatus === 'pass' ? (res.lightingStatus === 'pass' ? 'ok' : 'warn') : 'bad'}
            />
            <ResultMetric
              label="Voltage at Load End"
              value={res.loadEndVoltage}
              unit="V"
              sub={`Supply ${voltage} V − ${res.dropVolts} V`}
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <ResultMetric label="I²R Line Loss" value={res.powerLossWatts} unit="W" />
            <ResultMetric label="Lighting (≤ 3%)" value={res.lightingStatus === 'pass' ? 'PASS' : 'Exceeds'} tone={res.lightingStatus === 'pass' ? 'ok' : 'warn'} />
            <ResultMetric label="Power (≤ 5%)" value={res.powerStatus === 'pass' ? 'PASS' : 'Exceeds'} tone={res.powerStatus === 'pass' ? 'ok' : 'bad'} />
          </div>

          {/* Threshold bar */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>0%</span>
              <span>3% Lighting Limit</span>
              <span>5% Power Limit</span>
              <span>10%+</span>
            </div>
            <div className="relative h-4 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-200 rounded-full ${
                  res.dropPct <= 3 ? 'bg-emerald-600' : res.dropPct <= 5 ? 'bg-amber-500' : 'bg-red-600'
                }`}
                style={{ width: `${barScale}%` }}
              />
              <div className="absolute top-0 bottom-0 left-[30%] w-0.5 bg-slate-900/40 dark:bg-white/40" />
              <div className="absolute top-0 bottom-0 left-[50%] w-0.5 bg-slate-900/60 dark:bg-white/60" />
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
              R = {res.rOhmPerKm} Ω/km · X = {res.xOhmPerKm} Ω/km · {material === 'copper' ? 'Copper' : 'Aluminium'} {size} sq.mm
            </div>
          </div>
        </div>
      </div>
    </CalcShell>
  );
};
