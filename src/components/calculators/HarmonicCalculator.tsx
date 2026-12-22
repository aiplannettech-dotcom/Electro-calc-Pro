import React, { useMemo, useState } from 'react';
import {
  calculateHarmonics,
  HARMONIC_ORDERS,
  HARMONIC_PRESETS,
  HarmonicPresetId,
  HarmonicSpectrumPct,
} from '../../engine/harmonicData';
import { useApp } from '../../context/AppContext';
import { CalcShell, FieldLabel, inputCls, ResultMetric } from '../CalcShell';

export const HarmonicCalculator: React.FC<{ onUpgrade: () => void }> = ({ onUpgrade }) => {
  const { standards } = useApp();
  const [presetId, setPresetId] = useState<HarmonicPresetId>('vfd_6p_3pct');
  const [spectrum, setSpectrum] = useState<HarmonicSpectrumPct>(HARMONIC_PRESETS[1].spectrum);
  const [fundamentalCurrentA, setFundamentalCurrentA] = useState(180);
  const [maxDemandCurrentA, setMaxDemandCurrentA] = useState(250);
  const [voltageV, setVoltageV] = useState(standards.defaultVoltage3P);
  const [transformerKva, setTransformerKva] = useState(1000);
  const [transformerZPct, setTransformerZPct] = useState(5);
  const [capacitorBankKvar, setCapacitorBankKvar] = useState(150);
  const [displacementPf, setDisplacementPf] = useState(0.96);
  const [targetThdPct, setTargetThdPct] = useState(5);

  const res = useMemo(
    () =>
      calculateHarmonics({
        fundamentalCurrentA,
        maxDemandCurrentA,
        voltageV,
        frequencyHz: standards.defaultFrequencyHz,
        transformerKva,
        transformerZPct,
        capacitorBankKvar,
        displacementPf,
        targetThdPct,
        spectrum,
      }),
    [
      fundamentalCurrentA,
      maxDemandCurrentA,
      voltageV,
      standards.defaultFrequencyHz,
      transformerKva,
      transformerZPct,
      capacitorBankKvar,
      displacementPf,
      targetThdPct,
      spectrum,
    ]
  );

  const applyPreset = (id: HarmonicPresetId) => {
    setPresetId(id);
    const p = HARMONIC_PRESETS.find((x) => x.id === id);
    if (p) {
      setSpectrum({ ...p.spectrum });
      setDisplacementPf(p.dpf);
    }
  };

  const updateOrder = (key: keyof HarmonicSpectrumPct, val: number) => {
    setPresetId('custom');
    setSpectrum((prev) => ({ ...prev, [key]: Math.max(0, Math.min(120, val)) }));
  };

  const maxChartPct = Math.max(
    10,
    ...res.rows.map((r) => r.pctOfI1)
  );

  const activePresetLabel =
    presetId === 'custom'
      ? 'Custom PQA Spectrum'
      : HARMONIC_PRESETS.find((p) => p.id === presetId)?.label ?? 'Custom';

  return (
    <CalcShell
      calculatorId="harmonics"
      title="Harmonic Distortion (THD) & Filter Sizing Calculator"
      subtitle="Evaluate THDi, IEEE 519-2022 TDD compliance, THDv, transformer K-factor, capacitor parallel resonance risk, neutral triplen current, AC line chokes, and Active Harmonic Filter (AHF) sizing."
      standardRef="IEEE 519-2022 / IEC 61000-2-4 / IEEE C57.110"
      onUpgradeClick={onUpgrade}
      rawInputs={{
        presetId,
        fundamentalCurrentA,
        maxDemandCurrentA,
        voltageV,
        transformerKva,
        transformerZPct,
        capacitorBankKvar,
        displacementPf,
        targetThdPct,
      }}
      rawResults={{
        thdIPct: res.thdIPct,
        tddPct: res.tddPct,
        ieeeLimitTddPct: res.ieeeLimitTddPct,
        rmsCurrentA: res.rmsCurrentA,
        truePowerFactor: res.truePowerFactor,
        kFactor: res.kFactor,
        recommendedAhfRatingA: res.recommendedAhfRatingA,
        resonanceOrder: res.resonanceOrder ?? 'None',
      }}
      report={{
        calculatorTitle: 'Harmonic Distortion (THD) & Filter Sizing Report',
        standardRef: 'IEEE 519-2022 / IEC 61000-2-4 / IEEE C57.110',
        summary: `THDi ${res.thdIPct}% | TDD ${res.tddPct}% (Limit ${res.ieeeLimitTddPct}%) | Rec. AHF: ${res.recommendedAhfRatingA > 0 ? res.recommendedAhfRatingA + ' A' : 'Not Required'}`,
        inputs: [
          { label: 'Load Topology Preset', value: activePresetLabel },
          { label: 'Fundamental Load Current (I1)', value: `${fundamentalCurrentA} A` },
          { label: 'Max Demand Current (IL at PCC)', value: `${maxDemandCurrentA} A` },
          { label: 'System Voltage / Frequency', value: `${voltageV} V / ${standards.defaultFrequencyHz} Hz` },
          { label: 'Supply Transformer', value: `${transformerKva} kVA (${transformerZPct}% Z)` },
          { label: 'APFC Capacitor Bank', value: capacitorBankKvar > 0 ? `${capacitorBankKvar} kVAR` : 'None' },
          { label: 'Displacement PF / Target THDi', value: `${displacementPf} / <= ${targetThdPct}%` },
        ],
        results: [
          { label: 'Current THD (THDi)', value: `${res.thdIPct}%`, highlight: true },
          { label: 'Total Demand Distortion (TDD)', value: `${res.tddPct}% (${res.ieeeStatus.toUpperCase()})`, highlight: true },
          { label: 'IEEE 519 TDD Limit', value: `<= ${res.ieeeLimitTddPct}%`, unit: `(Isc/IL=${res.iscOverIl})` },
          { label: 'Recommended Active Filter (AHF)', value: res.recommendedAhfRatingA > 0 ? `${res.recommendedAhfRatingA} A` : 'Not required', highlight: true },
          { label: 'Total RMS Current', value: String(res.rmsCurrentA), unit: 'A' },
          { label: 'Harmonic Current (Ih RMS)', value: String(res.harmonicCurrentTotalA), unit: 'A' },
          { label: 'True Power Factor', value: String(res.truePowerFactor), unit: `(DF ${res.distortionFactor})` },
          { label: 'Est. Voltage THD at PCC (THDv)', value: `${res.estimatedThdVPct}% (${res.thdVStatus.toUpperCase()})` },
          { label: 'Transformer K-Factor', value: `${res.kFactor}`, unit: res.recommendedKClass },
          { label: 'Neutral Triplen Current (3/9)', value: String(res.neutralTriplenCurrentA), unit: 'A' },
          { label: 'AC Line Choke (3% / 5%)', value: `${res.acLineChoke3PctMh} / ${res.acLineChoke5PctMh} mH` },
          { label: 'Parallel Resonance Order (hr)', value: res.resonanceOrder ? `h = ${res.resonanceOrder}` : 'N/A' },
        ],
        formula: res.formulaSymbolic,
        substitutedFormula: res.formulaSubstituted,
        assumptions: [
          `Harmonic spectrum entered as % of fundamental I1 (${activePresetLabel}).`,
          `Estimated THDv assumes balanced source reactance derived from ${transformerKva} kVA, ${transformerZPct}% Z transformer (infinite upstream HV grid).`,
          'AHF sizing includes a 15% continuous engineering margin above theoretical harmonic cancellation current.',
          'Neutral triplen calculation assumes balanced 3-phase 4-wire nonlinear loads (conservative worst-case RMS sum).',
        ],
        safetyNotes: [
          'Always verify site harmonics with a Class-A Power Quality Analyzer (PQA) logging 10-minute intervals over a representative production cycle before ordering AHF panels.',
          res.resonanceNote,
          res.detunedReactorRec,
          'Ensure upstream cables, neutral conductors, and transformer windings are sized for RMS current and K-factor heating.',
        ],
      }}
    >
      {/* Preset Selector */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2.5">
        <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Nonlinear Load / VFD Topology Preset
        </div>
        <div className="flex flex-wrap gap-1.5">
          {HARMONIC_PRESETS.map((p) => {
            const active = presetId === p.id;
            return (
              <button
                key={p.id}
                onClick={() => applyPreset(p.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                  active
                    ? 'bg-blue-700 border-blue-700 text-white'
                    : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-blue-400'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Inputs */}
        <div className="xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white pb-2 border-b border-slate-100 dark:border-slate-800">
            System &amp; PCC Parameters
          </h2>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel label="Nonlinear Load I₁ (A)" />
              <input
                type="number"
                min="1"
                value={fundamentalCurrentA}
                onChange={(e) => setFundamentalCurrentA(Math.max(1, Number(e.target.value)))}
                className={inputCls}
              />
            </div>
            <div>
              <FieldLabel label="Max Demand I_L (A)" hint="At PCC" />
              <input
                type="number"
                min="1"
                value={maxDemandCurrentA}
                onChange={(e) => setMaxDemandCurrentA(Math.max(1, Number(e.target.value)))}
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel label="Transformer (kVA)" />
              <input
                type="number"
                min="10"
                step="50"
                value={transformerKva}
                onChange={(e) => setTransformerKva(Math.max(10, Number(e.target.value)))}
                className={inputCls}
              />
            </div>
            <div>
              <FieldLabel label="Impedance (%Z)" />
              <input
                type="number"
                min="1"
                max="15"
                step="0.25"
                value={transformerZPct}
                onChange={(e) => setTransformerZPct(Math.max(1, Number(e.target.value)))}
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel label="System Voltage (V)" />
              <input
                type="number"
                min="100"
                value={voltageV}
                onChange={(e) => setVoltageV(Math.max(100, Number(e.target.value)))}
                className={inputCls}
              />
            </div>
            <div>
              <FieldLabel label="APFC Capacitors (kVAR)" hint="0 if none" />
              <input
                type="number"
                min="0"
                step="25"
                value={capacitorBankKvar}
                onChange={(e) => setCapacitorBankKvar(Math.max(0, Number(e.target.value)))}
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel label="Displacement PF" />
              <input
                type="number"
                min="0.4"
                max="1"
                step="0.01"
                value={displacementPf}
                onChange={(e) => setDisplacementPf(Number(e.target.value))}
                className={inputCls}
              />
            </div>
            <div>
              <FieldLabel label="Target THDᵢ (%)" hint="For AHF sizing" />
              <input
                type="number"
                min="2"
                max="15"
                step="0.5"
                value={targetThdPct}
                onChange={(e) => setTargetThdPct(Math.max(2, Number(e.target.value)))}
                className={inputCls}
              />
            </div>
          </div>

          {/* Individual Harmonic Spectrum Editor */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Harmonic Currents (% of I₁)
              </span>
              <span className="text-[11px] text-slate-400">Editable</span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {HARMONIC_ORDERS.map(({ key, order, triplen }) => (
                <div key={key}>
                  <label className="text-[10px] font-mono text-slate-500 block mb-0.5">
                    h{order}{triplen ? '*' : ''}
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.5"
                    value={spectrum[key]}
                    onChange={(e) => updateOrder(key, Number(e.target.value))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-md px-2 py-1.5 text-xs font-mono tabular-nums text-slate-900 dark:text-white"
                  />
                </div>
              ))}
            </div>
            <div className="text-[10px] text-slate-400">* Triplen harmonics (h3, h9) add in neutral conductor.</div>
          </div>
        </div>

        {/* Results */}
        <div className="xl:col-span-7 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <ResultMetric
              label="Current THD (THDᵢ)"
              value={`${res.thdIPct}%`}
              sub={`${res.harmonicCurrentTotalA} A harmonic RMS`}
              primary
              tone={res.thdIPct <= targetThdPct ? 'ok' : res.thdIPct <= 20 ? 'warn' : 'bad'}
            />
            <ResultMetric
              label="TDD vs IEEE 519"
              value={`${res.tddPct}%`}
              sub={`Limit ≤ ${res.ieeeLimitTddPct}% (Isc/IL = ${res.iscOverIl})`}
              tone={res.ieeeStatus === 'pass' ? 'ok' : 'bad'}
            />
            <ResultMetric
              label="Rec. Active Filter (AHF)"
              value={res.recommendedAhfRatingA > 0 ? res.recommendedAhfRatingA : 'None'}
              unit={res.recommendedAhfRatingA > 0 ? 'A' : undefined}
              sub={res.recommendedAhfRatingA > 0 ? `Min ${res.requiredAhfCurrentA} A (incl. 15% margin)` : `Already ≤ ${targetThdPct}%`}
              primary
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <ResultMetric label="Total RMS Current" value={res.rmsCurrentA} unit="A" sub={`I₁ = ${fundamentalCurrentA} A`} />
            <ResultMetric label="True Power Factor" value={res.truePowerFactor} sub={`DF ${res.distortionFactor} × DPF ${displacementPf}`} />
            <ResultMetric label="Est. Voltage THD" value={`${res.estimatedThdVPct}%`} sub={res.thdVStatus === 'pass' ? 'Within 5% limit' : 'Exceeds 5% limit'} tone={res.thdVStatus === 'pass' ? 'ok' : 'bad'} />
            <ResultMetric label="Transformer K-Factor" value={res.kFactor} sub={res.recommendedKClass} tone={res.kFactor > 4 ? 'warn' : 'default'} />
          </div>

          {/* Harmonic Spectrum SVG Bar Chart */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Harmonic Spectrum (% of I₁) — Unfiltered vs Target AHF
              </h3>
              <div className="flex items-center gap-4 text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-amber-600 inline-block" /> Unfiltered
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600 inline-block" /> After AHF (≤{targetThdPct}%)
                </span>
              </div>
            </div>

            <svg viewBox="0 0 560 190" className="w-full h-auto">
              {/* Horizontal baseline & gridlines */}
              {[0, 0.25, 0.5, 0.75, 1].map((g) => {
                const gy = 152 - g * 124;
                return (
                  <g key={g}>
                    <line x1="36" y1={gy} x2="545" y2={gy} stroke="currentColor" className="text-slate-200 dark:text-slate-800" strokeWidth="1" />
                    <text x="30" y={gy + 3} textAnchor="end" className="fill-slate-400 text-[9px] font-mono">
                      {Math.round(g * maxChartPct)}%
                    </text>
                  </g>
                );
              })}

              {res.rows.map((row, idx) => {
                const slotW = 500 / res.rows.length;
                const xBase = 44 + idx * slotW;
                const hRaw = (row.pctOfI1 / maxChartPct) * 124;
                const hFilt = (row.filteredPct / maxChartPct) * 124;
                return (
                  <g key={row.order}>
                    {/* Unfiltered bar */}
                    <rect
                      x={xBase + 6}
                      y={152 - Math.max(1, hRaw)}
                      width={16}
                      height={Math.max(1, hRaw)}
                      rx={2}
                      className={row.triplen ? 'fill-red-600' : 'fill-amber-600'}
                    />
                    {/* Post-filter bar */}
                    <rect
                      x={xBase + 24}
                      y={152 - Math.max(1, hFilt)}
                      width={16}
                      height={Math.max(1, hFilt)}
                      rx={2}
                      className="fill-emerald-600"
                    />
                    <text
                      x={xBase + 23}
                      y="170"
                      textAnchor="middle"
                      className="fill-slate-700 dark:fill-slate-300 text-[10px] font-mono font-medium"
                    >
                      h{row.order}
                    </text>
                    <text
                      x={xBase + 14}
                      y={Math.max(12, 148 - hRaw)}
                      textAnchor="middle"
                      className="fill-slate-500 dark:fill-slate-400 text-[8.5px] font-mono"
                    >
                      {row.pctOfI1 > 0 ? row.pctOfI1 : ''}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Filter, Line Choke & Resonance Panel */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Filter Sizing, Line Choke &amp; Capacitor Resonance Check
            </h3>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              <div className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <span className="text-slate-600 dark:text-slate-400">3% / 5% AC Input Line Choke (at {fundamentalCurrentA} A)</span>
                <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                  {res.acLineChoke3PctMh} mH (3%) · {res.acLineChoke5PctMh} mH (5%)
                </span>
              </div>
              <div className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <span className="text-slate-600 dark:text-slate-400">Neutral Triplen Current (h3, h9)</span>
                <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                  {res.neutralTriplenCurrentA} A {res.neutralTriplenCurrentA > fundamentalCurrentA * 0.8 ? '(Double-size neutral!)' : ''}
                </span>
              </div>
              <div className="py-2.5 space-y-1">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <span className="text-slate-600 dark:text-slate-400">APFC Parallel Resonance Order</span>
                  <span
                    className={`font-mono font-semibold tabular-nums ${
                      res.resonanceRisk === 'high'
                        ? 'text-red-600 dark:text-red-400'
                        : res.resonanceRisk === 'moderate'
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-emerald-700 dark:text-emerald-400'
                    }`}
                  >
                    {res.resonanceOrder ? `h = ${res.resonanceOrder} (${res.resonanceRisk.toUpperCase()} RISK)` : 'No Capacitor Bank'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">{res.resonanceNote}</p>
                <p className="text-[11px] text-blue-700 dark:text-blue-400 font-medium">{res.detunedReactorRec}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </CalcShell>
  );
};
