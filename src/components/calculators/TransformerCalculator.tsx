import React, { useMemo, useState } from 'react';
import { calculateTransformer } from '../../engine/calculations';
import { STANDARD_TRANSFORMER_KVA_LIST } from '../../engine/standardsData';
import { useApp } from '../../context/AppContext';
import { PhaseType } from '../../types/electro';
import { CalcShell, FieldLabel, inputCls, ResultMetric } from '../CalcShell';

export const TransformerCalculator: React.FC<{ onUpgrade: () => void }> = ({ onUpgrade }) => {
  const { standards } = useApp();
  const [kva, setKva] = useState(500);
  const [phase, setPhase] = useState<PhaseType>('3p');
  const [primaryVoltage, setPrimaryVoltage] = useState(11000);
  const [secondaryVoltage, setSecondaryVoltage] = useState(standards.defaultVoltage3P);
  const [actualLoadKw, setActualLoadKw] = useState(310);
  const [loadPowerFactor, setLoadPowerFactor] = useState(0.85);
  const [impedancePct, setImpedancePct] = useState(4.5);

  const res = useMemo(
    () =>
      calculateTransformer({
        kva,
        phase,
        primaryVoltage,
        secondaryVoltage,
        actualLoadKw,
        loadPowerFactor,
        impedancePct,
      }),
    [kva, phase, primaryVoltage, secondaryVoltage, actualLoadKw, loadPowerFactor, impedancePct]
  );

  const barPct = Math.min(100, res.loadingPct);
  const loadTone = res.loadingPct > 100 ? 'bad' : res.loadingPct > 85 ? 'warn' : 'ok';

  return (
    <CalcShell
      calculatorId="transformer"
      title="Transformer Current & Loading Calculator"
      subtitle="Compute primary (HV) and secondary (LV) full load currents, voltage ratio, % loading, and prospective secondary short-circuit fault current."
      standardRef="IS 1180 / IS 2026 / IEC 60076"
      isPremiumFeature
      onUpgradeClick={onUpgrade}
      rawInputs={{ kva, phase, primaryVoltage, secondaryVoltage, actualLoadKw, loadPowerFactor, impedancePct }}
      rawResults={{
        primaryCurrentA: res.primaryCurrentA,
        secondaryCurrentA: res.secondaryCurrentA,
        voltageRatio: res.voltageRatio,
        loadingPct: res.loadingPct,
        shortCircuitSecondaryKA: res.shortCircuitSecondaryKA,
      }}
      report={{
        calculatorTitle: 'Transformer Current & Loading Calculator',
        standardRef: 'IS 1180 / IS 2026 / IEC 60076',
        summary: `${kva} kVA ${primaryVoltage / 1000}kV/${secondaryVoltage}V → I₁ ${res.primaryCurrentA} A · I₂ ${res.secondaryCurrentA} A · ${res.loadingPct}% loaded`,
        inputs: [
          { label: 'Transformer Rating', value: `${kva} kVA` },
          { label: 'Phase', value: phase === '3p' ? 'Three Phase (3φ)' : 'Single Phase (1φ)' },
          { label: 'Primary / Secondary Voltage', value: `${primaryVoltage} V / ${secondaryVoltage} V` },
          { label: 'Actual Load', value: `${actualLoadKw} kW at PF ${loadPowerFactor}` },
          { label: 'Impedance (%Z)', value: `${impedancePct}%` },
        ],
        results: [
          { label: 'Primary Full Load Current (HV)', value: String(res.primaryCurrentA), unit: 'A', highlight: true },
          { label: 'Secondary Full Load Current (LV)', value: String(res.secondaryCurrentA), unit: 'A', highlight: true },
          { label: 'Voltage Ratio', value: `${res.voltageRatio}:1` },
          { label: 'Actual Load Apparent Power', value: String(res.actualLoadKva), unit: 'kVA' },
          { label: 'Loading Percentage', value: `${res.loadingPct}%` },
          { label: 'Prospective Secondary Isc', value: String(res.shortCircuitSecondaryKA), unit: 'kA' },
        ],
        formula: res.formulaSymbolic,
        substitutedFormula: res.formulaSubstituted,
        assumptions: [
          'Prospective secondary short-circuit current assumes an infinite HV upstream grid and bolted 3φ fault at transformer terminals.',
          'Standard Indian distribution transformers (IS 1180) typically have 4%–5% impedance up to 1000 kVA.',
        ],
        safetyNotes: [
          'Verify LV main ACB/MCCB breaking capacity (Icu) exceeds prospective short-circuit current with safety margin.',
          'Check transformer vector group (e.g., Dyn11), OLTC tap settings, and neutral earthing arrangement per CEA Regulations.',
        ],
      }}
    >
      {/* Standard ratings */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2.5">
        <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Standard Transformer Rating (kVA)
        </div>
        <div className="flex flex-wrap gap-1.5">
          {STANDARD_TRANSFORMER_KVA_LIST.map((r) => (
            <button
              key={r}
              onClick={() => setKva(r)}
              className={`px-2.5 py-1.5 text-xs font-mono tabular-nums rounded-md border transition-colors ${
                kva === r
                  ? 'bg-blue-700 border-blue-700 text-white font-semibold'
                  : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-blue-400'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel label="Rating (kVA)" />
              <input type="number" min="1" value={kva} onChange={(e) => setKva(Math.max(1, Number(e.target.value)))} className={inputCls} />
            </div>
            <div>
              <FieldLabel label="Phase" />
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-950 rounded-lg">
                <button
                  onClick={() => { setPhase('1p'); setSecondaryVoltage(230); }}
                  className={`py-2 text-xs font-medium rounded-md ${phase === '1p' ? 'bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-400 shadow-sm' : 'text-slate-500'}`}
                >
                  1-Phase
                </button>
                <button
                  onClick={() => { setPhase('3p'); setSecondaryVoltage(415); }}
                  className={`py-2 text-xs font-medium rounded-md ${phase === '3p' ? 'bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-400 shadow-sm' : 'text-slate-500'}`}
                >
                  3-Phase
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel label="Primary HV (V)" />
              <input type="number" min="100" step="100" value={primaryVoltage} onChange={(e) => setPrimaryVoltage(Math.max(100, Number(e.target.value)))} className={inputCls} />
            </div>
            <div>
              <FieldLabel label="Secondary LV (V)" />
              <input type="number" min="50" value={secondaryVoltage} onChange={(e) => setSecondaryVoltage(Math.max(50, Number(e.target.value)))} className={inputCls} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel label="Actual Load (kW)" />
              <input type="number" min="0" value={actualLoadKw} onChange={(e) => setActualLoadKw(Math.max(0, Number(e.target.value)))} className={inputCls} />
            </div>
            <div>
              <FieldLabel label="Load PF" />
              <input type="number" min="0.2" max="1" step="0.01" value={loadPowerFactor} onChange={(e) => setLoadPowerFactor(Number(e.target.value))} className={inputCls} />
            </div>
          </div>

          <div>
            <FieldLabel label="Nameplate Impedance (%Z)" hint="Typical 4%–6.25%" />
            <input type="number" min="1" max="15" step="0.25" value={impedancePct} onChange={(e) => setImpedancePct(Math.max(1, Number(e.target.value)))} className={inputCls} />
          </div>
        </div>

        <div className="xl:col-span-7 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <ResultMetric label="Primary Current (HV)" value={res.primaryCurrentA} unit="A" sub={`at ${primaryVoltage} V`} primary />
            <ResultMetric label="Secondary Current (LV)" value={res.secondaryCurrentA} unit="A" sub={`at ${secondaryVoltage} V`} primary />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <ResultMetric label="Voltage Ratio" value={`${res.voltageRatio}:1`} />
            <ResultMetric label="Loading" value={`${res.loadingPct}%`} sub={`${res.actualLoadKva} kVA`} tone={loadTone} />
            <ResultMetric label="Est. Secondary Isc" value={res.shortCircuitSecondaryKA} unit="kA" sub={`at ${impedancePct}% Z`} tone="warn" />
          </div>

          {/* Loading Gauge Bar */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-slate-900 dark:text-white">Transformer Utilization</span>
              <span className="font-mono font-semibold tabular-nums text-slate-700 dark:text-slate-300">{res.loadingPct}%</span>
            </div>
            <div className="h-4 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-200 rounded-full ${
                  res.loadingPct > 100 ? 'bg-red-600' : res.loadingPct > 85 ? 'bg-amber-500' : 'bg-emerald-600'
                }`}
                style={{ width: `${barPct}%` }}
              />
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-400">{res.recommendedMaxLoadPct}</div>
          </div>
        </div>
      </div>
    </CalcShell>
  );
};
