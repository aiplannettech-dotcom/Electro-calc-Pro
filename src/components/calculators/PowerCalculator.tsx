import React, { useMemo, useState } from 'react';
import { calculatePower } from '../../engine/calculations';
import { useApp } from '../../context/AppContext';
import { PhaseType } from '../../types/electro';
import { CalcShell, FieldLabel, inputCls, ResultMetric } from '../CalcShell';

export const PowerCalculator: React.FC<{ onUpgrade: () => void }> = ({ onUpgrade }) => {
  const { standards } = useApp();
  const [mode, setMode] = useState<'vi' | 'kw_pf' | 'kva_pf'>('vi');
  const [phase, setPhase] = useState<PhaseType>('3p');
  const [voltage, setVoltage] = useState(standards.defaultVoltage3P);
  const [current, setCurrent] = useState(45);
  const [kw, setKw] = useState(25);
  const [kva, setKva] = useState(30);
  const [powerFactor, setPowerFactor] = useState(0.85);

  const res = useMemo(
    () => calculatePower({ mode, phase, voltage, current, kw, kva, powerFactor }),
    [mode, phase, voltage, current, kw, kva, powerFactor]
  );

  // Power triangle SVG scaling
  const maxDim = Math.max(res.kw, res.kvar, 1);
  const px = (res.kw / maxDim) * 190;
  const py = (res.kvar / maxDim) * 120;

  return (
    <CalcShell
      calculatorId="power"
      title="Electrical Power Calculator"
      subtitle="Calculate active power (kW), apparent power (kVA), reactive power (kVAR), current, and phase angle for single-phase and three-phase systems."
      standardRef="IS 732 / IEC 60038"
      onUpgradeClick={onUpgrade}
      rawInputs={{ mode, phase, voltage, current, kw, kva, powerFactor }}
      rawResults={{ kw: res.kw, kva: res.kva, kvar: res.kvar, current: res.current, phaseAngleDeg: res.phaseAngleDeg }}
      report={{
        calculatorTitle: 'Electrical Power Calculator',
        standardRef: 'IS 732 / IEC 60038',
        summary: `${res.kw} kW · ${res.kva} kVA · ${res.kvar} kVAR · ${res.current} A`,
        inputs: [
          { label: 'Supply System', value: `${phase === '3p' ? 'Three Phase (3φ)' : 'Single Phase (1φ)'} · ${voltage} V` },
          { label: 'Power Factor (cos φ)', value: String(powerFactor) },
          { label: 'Input Mode', value: mode === 'vi' ? 'From Voltage & Current' : mode === 'kw_pf' ? 'From kW & PF' : 'From kVA & PF' },
        ],
        results: [
          { label: 'Active Power (P)', value: String(res.kw), unit: 'kW', highlight: true },
          { label: 'Apparent Power (S)', value: String(res.kva), unit: 'kVA' },
          { label: 'Reactive Power (Q)', value: String(res.kvar), unit: 'kVAR' },
          { label: 'Line Current (I)', value: String(res.current), unit: 'A' },
          { label: 'Phase Angle (φ)', value: String(res.phaseAngleDeg), unit: 'deg' },
        ],
        formula: res.formulaSymbolic,
        substitutedFormula: res.formulaSubstituted,
        assumptions: [
          'Assumes balanced sinusoidal three-phase load (for 3φ mode) without significant harmonic distortion.',
          'For non-linear loads (VFDs, UPS, LED drivers), true PF = cosφ × distortion factor.',
        ],
        safetyNotes: [
          'Always verify neutral current separately on unbalanced single-phase or harmonic-rich three-phase feeders.',
        ],
      }}
    >
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="space-y-2">
            <FieldLabel label="Calculate From" />
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-950 rounded-lg">
              {([
                { id: 'vi', label: 'V & I' },
                { id: 'kw_pf', label: 'kW & PF' },
                { id: 'kva_pf', label: 'kVA & PF' },
              ] as const).map((m) => (
                <button
                  key={m.id}
                  onClick={() => setMode(m.id)}
                  className={`py-2 text-xs font-medium rounded-md transition-colors ${
                    mode === m.id ? 'bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-400 shadow-sm' : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {m.label}
                </button>
              ))}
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
              <FieldLabel label="Voltage (V)" />
              <input type="number" value={voltage} onChange={(e) => setVoltage(Math.max(1, Number(e.target.value)))} className={inputCls} />
            </div>
          </div>

          {mode === 'vi' && (
            <div>
              <FieldLabel label="Line Current (A)" />
              <input type="number" min="0" step="0.5" value={current} onChange={(e) => setCurrent(Math.max(0, Number(e.target.value)))} className={inputCls} />
            </div>
          )}
          {mode === 'kw_pf' && (
            <div>
              <FieldLabel label="Active Power (kW)" />
              <input type="number" min="0" step="0.5" value={kw} onChange={(e) => setKw(Math.max(0, Number(e.target.value)))} className={inputCls} />
            </div>
          )}
          {mode === 'kva_pf' && (
            <div>
              <FieldLabel label="Apparent Power (kVA)" />
              <input type="number" min="0" step="0.5" value={kva} onChange={(e) => setKva(Math.max(0, Number(e.target.value)))} className={inputCls} />
            </div>
          )}

          <div>
            <FieldLabel label="Power Factor (cos φ)" hint={`${powerFactor}`} />
            <input
              type="range"
              min="0.3"
              max="1"
              step="0.01"
              value={powerFactor}
              onChange={(e) => setPowerFactor(Number(e.target.value))}
              className="w-full accent-blue-700"
            />
          </div>
        </div>

        <div className="xl:col-span-7 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <ResultMetric label="Active Power" value={res.kw} unit="kW" primary />
            <ResultMetric label="Apparent Power" value={res.kva} unit="kVA" />
            <ResultMetric label="Reactive Power" value={res.kvar} unit="kVAR" />
            <ResultMetric label="Line Current" value={res.current} unit="A" />
          </div>

          {/* Power Triangle SVG */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Power Triangle</h3>
              <span className="text-xs font-mono text-slate-500 tabular-nums">φ = {res.phaseAngleDeg}°</span>
            </div>
            <svg viewBox="0 0 320 170" className="w-full max-w-md h-auto mx-auto">
              <line x1="40" y1="140" x2={40 + Math.max(20, px)} y2="140" stroke="#2563eb" strokeWidth="3" />
              <line x1={40 + Math.max(20, px)} y1="140" x2={40 + Math.max(20, px)} y2={140 - Math.max(4, py)} stroke="#d97706" strokeWidth="3" />
              <line x1="40" y1="140" x2={40 + Math.max(20, px)} y2={140 - Math.max(4, py)} stroke="#0f172a" className="dark:stroke-slate-200" strokeWidth="2.5" strokeDasharray="5 3" />
              <circle cx="40" cy="140" r="4" fill="#2563eb" />
              <text x={40 + Math.max(20, px) / 2} y="158" textAnchor="middle" className="fill-blue-700 dark:fill-blue-400 text-[11px] font-mono">
                P = {res.kw} kW
              </text>
              <text x={46 + Math.max(20, px)} y={140 - Math.max(4, py) / 2} className="fill-amber-700 dark:fill-amber-400 text-[11px] font-mono">
                Q = {res.kvar} kVAR
              </text>
              <text x={32 + Math.max(20, px) / 2} y={132 - Math.max(4, py) / 2} textAnchor="end" className="fill-slate-800 dark:fill-slate-200 text-[11px] font-mono font-semibold">
                S = {res.kva} kVA
              </text>
            </svg>
          </div>
        </div>
      </div>
    </CalcShell>
  );
};
