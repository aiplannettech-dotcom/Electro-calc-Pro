import React, { useMemo, useState } from 'react';
import { calculatePowerFactor } from '../../engine/calculations';
import { useApp } from '../../context/AppContext';
import { PhaseType } from '../../types/electro';
import { CalcShell, FieldLabel, inputCls, ResultMetric } from '../CalcShell';

export const PowerFactorCalculator: React.FC<{ onUpgrade: () => void }> = ({ onUpgrade }) => {
  const { standards } = useApp();
  const [mode, setMode] = useState<'kw_kva' | 'kw_pf'>('kw_kva');
  const [kw, setKw] = useState(80);
  const [kva, setKva] = useState(110);
  const [existingPf, setExistingPf] = useState(0.73);
  const [targetPf, setTargetPf] = useState(0.98);
  const [phase, setPhase] = useState<PhaseType>('3p');
  const [voltage, setVoltage] = useState(standards.defaultVoltage3P);

  const res = useMemo(
    () =>
      calculatePowerFactor({
        mode,
        kw,
        kva,
        existingPf,
        targetPf,
        voltage,
        phase,
        frequencyHz: standards.defaultFrequencyHz,
      }),
    [mode, kw, kva, existingPf, targetPf, voltage, phase, standards.defaultFrequencyHz]
  );

  // Dual triangle overlay SVG
  const baseW = 190;
  const maxQ = Math.max(res.existingKvar, 1);
  const h1 = Math.min(115, (res.existingKvar / maxQ) * 110);
  const h2 = Math.min(115, (res.targetKvar / maxQ) * 110);

  return (
    <CalcShell
      calculatorId="power-factor"
      title="Power Factor & Capacitor Bank Calculator"
      subtitle="Calculate power factor, reactive power (kVAR), phase angle, and exact capacitor bank sizing to improve from existing PF to target PF."
      standardRef="IS 13340 / IEC 60831"
      onUpgradeClick={onUpgrade}
      rawInputs={{ mode, kw, kva, existingPf: res.existingPf, targetPf: res.targetPf, phase, voltage }}
      rawResults={{
        existingPf: res.existingPf,
        requiredKvar: res.requiredKvar,
        currentBeforeA: res.currentBeforeA,
        currentAfterA: res.currentAfterA,
        currentReductionPct: res.currentReductionPct,
      }}
      report={{
        calculatorTitle: 'Power Factor & Capacitor Bank Calculator',
        standardRef: 'IS 13340 / IEC 60831',
        summary: `PF ${res.existingPf} → ${res.targetPf} at ${kw} kW requires ${res.requiredKvar} kVAR`,
        inputs: [
          { label: 'Active Load (kW)', value: `${kw} kW` },
          { label: mode === 'kw_kva' ? 'Apparent Load (kVA)' : 'Existing PF', value: mode === 'kw_kva' ? `${kva} kVA` : String(existingPf) },
          { label: 'Target Power Factor', value: String(targetPf) },
          { label: 'Supply', value: `${phase === '3p' ? '3φ' : '1φ'} · ${voltage} V · ${standards.defaultFrequencyHz} Hz` },
        ],
        results: [
          { label: 'Required Capacitor Bank (Qc)', value: String(res.requiredKvar), unit: 'kVAR', highlight: true },
          { label: 'Existing Power Factor', value: String(res.existingPf), unit: `(${res.angle1Deg}°)` },
          { label: 'Target Apparent Power', value: String(res.targetKva), unit: 'kVA' },
          { label: 'Current Before → After', value: `${res.currentBeforeA} → ${res.currentAfterA}`, unit: 'A' },
          { label: 'Current Reduction', value: `${res.currentReductionPct}%` },
          { label: 'Per-Phase Capacitance (Δ)', value: String(res.capacitorMicroFarads), unit: 'µF' },
          { label: 'Indicative APFC Panel', value: res.suggestedApfcSteps },
        ],
        formula: res.formulaSymbolic,
        substitutedFormula: res.formulaSubstituted,
        assumptions: [
          'Assumes lagging inductive load corrected toward target lagging PF (avoid leading PF > 1.0 under light load).',
          'For 3-phase banks, capacitance per phase is computed assuming Delta (Δ) connection.',
        ],
        safetyNotes: [
          'Where VFDs, rectifiers, welding sets, or arc furnaces contribute >15% THD, use 7% or 14% detuned reactor capacitor banks to prevent harmonic resonance.',
          'Provide capacitor-duty contactors/thyristor switches, discharge resistors, and properly rated HRC/MCCB protection.',
        ],
      }}
    >
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-950 rounded-lg">
            <button
              onClick={() => setMode('kw_kva')}
              className={`py-2 text-xs font-medium rounded-md ${mode === 'kw_kva' ? 'bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-400 shadow-sm' : 'text-slate-500'}`}
            >
              From kW &amp; kVA
            </button>
            <button
              onClick={() => setMode('kw_pf')}
              className={`py-2 text-xs font-medium rounded-md ${mode === 'kw_pf' ? 'bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-400 shadow-sm' : 'text-slate-500'}`}
            >
              From kW &amp; PF
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel label="Active Power (kW)" />
              <input type="number" min="0.5" value={kw} onChange={(e) => setKw(Math.max(0.5, Number(e.target.value)))} className={inputCls} />
            </div>
            {mode === 'kw_kva' ? (
              <div>
                <FieldLabel label="Apparent Power (kVA)" />
                <input type="number" min={kw} value={kva} onChange={(e) => setKva(Math.max(0.5, Number(e.target.value)))} className={inputCls} />
              </div>
            ) : (
              <div>
                <FieldLabel label="Existing PF (cos φ₁)" />
                <input type="number" min="0.2" max="0.99" step="0.01" value={existingPf} onChange={(e) => setExistingPf(Number(e.target.value))} className={inputCls} />
              </div>
            )}
          </div>

          <div>
            <FieldLabel label="Target Power Factor (cos φ₂)" hint={String(targetPf)} />
            <input
              type="range"
              min={Math.min(0.99, res.existingPf)}
              max="0.99"
              step="0.01"
              value={targetPf}
              onChange={(e) => setTargetPf(Number(e.target.value))}
              className="w-full accent-blue-700"
            />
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
              <FieldLabel label="Voltage (V)" />
              <input type="number" value={voltage} onChange={(e) => setVoltage(Math.max(50, Number(e.target.value)))} className={inputCls} />
            </div>
          </div>
        </div>

        <div className="xl:col-span-7 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <ResultMetric
              label="Capacitor Bank Required"
              value={res.requiredKvar}
              unit="kVAR"
              sub={`Raises PF from ${res.existingPf} to ${res.targetPf}`}
              primary
            />
            <ResultMetric
              label="Current Reduction"
              value={`${res.currentReductionPct}%`}
              sub={`${res.currentBeforeA} A → ${res.currentAfterA} A`}
              tone="ok"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <ResultMetric label="Existing PF" value={res.existingPf} sub={`${res.angle1Deg}°`} />
            <ResultMetric label="Target kVA" value={res.targetKva} unit="kVA" sub={`was ${res.existingKva} kVA`} />
            <ResultMetric label="Existing Q" value={res.existingKvar} unit="kVAR" />
            <ResultMetric label="Capacitance (Δ)" value={res.capacitorMicroFarads} unit="µF/φ" />
          </div>

          {/* Correction Vector Diagram */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Correction Vector Diagram</h3>
              <span className="text-xs text-slate-500 dark:text-slate-400">{res.suggestedApfcSteps}</span>
            </div>
            <svg viewBox="0 0 330 155" className="w-full max-w-md h-auto mx-auto">
              {/* P base */}
              <line x1="30" y1="130" x2={30 + baseW} y2="130" stroke="#2563eb" strokeWidth="3" />
              {/* Original Q & S */}
              <line x1={30 + baseW} y1="130" x2={30 + baseW} y2={130 - h1} stroke="#d97706" strokeWidth="3" />
              <line x1="30" y1="130" x2={30 + baseW} y2={130 - h1} stroke="#94a3b8" strokeWidth="2" strokeDasharray="4 4" />
              {/* Corrected Q & S */}
              <line x1="30" y1="130" x2={30 + baseW} y2={130 - h2} stroke="#059669" strokeWidth="2.5" />
              <line x1={30 + baseW + 6} y1={130 - h1} x2={30 + baseW + 6} y2={130 - h2} stroke="#dc2626" strokeWidth="2" />
              <text x={30 + baseW / 2} y="148" textAnchor="middle" className="fill-blue-700 dark:fill-blue-400 text-[11px] font-mono">
                P = {kw} kW
              </text>
              <text x={42 + baseW} y={130 - (h1 + h2) / 2} className="fill-red-600 dark:fill-red-400 text-[10px] font-mono font-semibold">
                Qc = {res.requiredKvar} kVAR
              </text>
              <text x={28 + baseW / 2} y={122 - h1 / 2} textAnchor="end" className="fill-slate-500 text-[10px] font-mono">
                S₁ = {res.existingKva} kVA
              </text>
              <text x={42 + baseW / 2} y={125 - h2 / 2} className="fill-emerald-700 dark:fill-emerald-400 text-[10px] font-mono font-semibold">
                S₂ = {res.targetKva} kVA
              </text>
            </svg>
          </div>
        </div>
      </div>
    </CalcShell>
  );
};
