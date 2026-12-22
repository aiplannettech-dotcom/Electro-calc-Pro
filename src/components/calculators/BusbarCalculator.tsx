import React, { useMemo, useState } from 'react';
import {
  BusbarCurrentType,
  BusbarEnclosure,
  BusbarFinish,
  BusbarOrientation,
  calculateBusbar,
  recommendBusbarForAmps,
  STANDARD_BUSBARS,
} from '../../engine/busbarData';
import { useApp } from '../../context/AppContext';
import { ConductorMaterial } from '../../types/electro';
import { CalcShell, FieldLabel, inputCls, ResultMetric, selectCls } from '../CalcShell';

export const BusbarCalculator: React.FC<{ onUpgrade: () => void }> = ({ onUpgrade }) => {
  const { standards } = useApp();
  const [mode, setMode] = useState<'by_amp' | 'by_size'>('by_amp');
  const [material, setMaterial] = useState<ConductorMaterial>('copper');
  const [targetAmps, setTargetAmps] = useState(800);
  const [widthMm, setWidthMm] = useState(50);
  const [thicknessMm, setThicknessMm] = useState(10);
  const [runsPerPhase, setRunsPerPhase] = useState<1 | 2 | 3 | 4>(1);
  const [finish, setFinish] = useState<BusbarFinish>('bare');
  const [orientation, setOrientation] = useState<BusbarOrientation>('vertical');
  const [enclosure, setEnclosure] = useState<BusbarEnclosure>('ventilated_panel');
  const [currentType, setCurrentType] = useState<BusbarCurrentType>('ac_50hz');
  const [ambientTempC, setAmbientTempC] = useState(40);
  const [maxBarTempC, setMaxBarTempC] = useState(75);
  const [lengthMeters, setLengthMeters] = useState(3);
  const [voltage, setVoltage] = useState(standards.defaultVoltage3P);

  const sharedOpts = useMemo(
    () => ({
      finish,
      orientation,
      enclosure,
      currentType,
      ambientTempC,
      maxBarTempC,
      lengthMeters,
      voltage,
    }),
    [finish, orientation, enclosure, currentType, ambientTempC, maxBarTempC, lengthMeters, voltage]
  );

  // Mode: By Amp -> Recommend both Cu and Al
  const cuRec = useMemo(
    () => recommendBusbarForAmps(targetAmps, 'copper', runsPerPhase, sharedOpts),
    [targetAmps, runsPerPhase, sharedOpts]
  );
  const alRec = useMemo(
    () => recommendBusbarForAmps(targetAmps, 'aluminium', runsPerPhase, sharedOpts),
    [targetAmps, runsPerPhase, sharedOpts]
  );

  // Mode: By Size -> Calculate exact selected size for both Cu and Al
  const cuBySize = useMemo(
    () =>
      calculateBusbar({
        ...sharedOpts,
        material: 'copper',
        widthMm,
        thicknessMm,
        runsPerPhase,
      }),
    [sharedOpts, widthMm, thicknessMm, runsPerPhase]
  );
  const alBySize = useMemo(
    () =>
      calculateBusbar({
        ...sharedOpts,
        material: 'aluminium',
        widthMm,
        thicknessMm,
        runsPerPhase,
      }),
    [sharedOpts, widthMm, thicknessMm, runsPerPhase]
  );

  const activeRes =
    mode === 'by_amp'
      ? (material === 'copper' ? cuRec?.result : alRec?.result) ?? cuBySize
      : material === 'copper'
      ? cuBySize
      : alBySize;

  const activeSizeLabel =
    mode === 'by_amp'
      ? (() => {
          const rec = material === 'copper' ? cuRec : alRec;
          return rec ? `${rec.runs > 1 ? rec.runs + ' × ' : ''}${rec.bar.widthMm} × ${rec.bar.thicknessMm} mm` : '—';
        })()
      : `${runsPerPhase > 1 ? runsPerPhase + ' × ' : ''}${widthMm} × ${thicknessMm} mm`;

  const cuCompareAmps = mode === 'by_size' ? cuBySize.ratedAmps : cuRec?.result.ratedAmps ?? 0;
  const alCompareAmps = mode === 'by_size' ? alBySize.ratedAmps : alRec?.result.ratedAmps ?? 0;
  const maxBar = Math.max(cuCompareAmps, alCompareAmps, 1);

  const matLabel = material === 'copper' ? 'Copper (EC Grade)' : 'Aluminium (E91E)';
  const finishLabel = finish === 'painted' ? 'Painted / Sleeved' : 'Bare Bright';
  const enclLabel =
    enclosure === 'open'
      ? 'Open Air'
      : enclosure === 'ventilated_panel'
      ? 'Ventilated Panel'
      : 'Sealed Enclosure (IP54)';

  // Live derated table rows
  const refTable = useMemo(
    () =>
      STANDARD_BUSBARS.map((b) => {
        const cu = calculateBusbar({
          ...sharedOpts,
          material: 'copper',
          widthMm: b.widthMm,
          thicknessMm: b.thicknessMm,
          runsPerPhase,
        });
        const al = calculateBusbar({
          ...sharedOpts,
          material: 'aluminium',
          widthMm: b.widthMm,
          thicknessMm: b.thicknessMm,
          runsPerPhase,
        });
        return { bar: b, cuAmps: cu.ratedAmps, alAmps: al.ratedAmps, area: cu.totalAreaMm2 };
      }),
    [sharedOpts, runsPerPhase]
  );

  return (
    <CalcShell
      calculatorId="busbar"
      title="Copper & Aluminium Busbar Calculator"
      subtitle="Size rectangular copper and aluminium busbars by required current (A), or calculate derated ampacity, current density, weight, voltage drop, and 1-sec short-circuit withstand from busbar dimensions."
      standardRef="DIN 43671 / DIN 43670 / IS 8084 / IEC 61439"
      onUpgradeClick={onUpgrade}
      rawInputs={{
        mode,
        material,
        targetAmps,
        widthMm,
        thicknessMm,
        runsPerPhase,
        finish,
        orientation,
        enclosure,
        currentType,
        ambientTempC,
        maxBarTempC,
        lengthMeters,
      }}
      rawResults={{
        selectedSize: activeSizeLabel,
        ratedAmps: activeRes.ratedAmps,
        totalAreaMm2: activeRes.totalAreaMm2,
        currentDensityAPerMm2: activeRes.currentDensityAPerMm2,
        weightKgPerM: activeRes.weightKgPerM,
        shortCircuit1sKA: activeRes.shortCircuit1sKA,
      }}
      report={{
        calculatorTitle: 'Copper & Aluminium Busbar Calculation',
        standardRef: 'DIN 43671 / DIN 43670 / IS 8084 / IEC 61439',
        summary:
          mode === 'by_amp'
            ? `${targetAmps} A (${matLabel}) -> Recommended ${activeSizeLabel} (${activeRes.ratedAmps} A rated)`
            : `${activeSizeLabel} (${matLabel}) -> ${activeRes.ratedAmps} A (${activeRes.currentDensityAPerMm2} A/mm2)`,
        inputs: [
          { label: 'Calculation Mode', value: mode === 'by_amp' ? 'Recommend Size by Current (A)' : 'Calculate Amps by Bar Size' },
          { label: 'Conductor Material', value: matLabel },
          mode === 'by_amp'
            ? { label: 'Required Design Current', value: `${targetAmps} A` }
            : { label: 'Entered Bar Size (W x T)', value: `${widthMm} x ${thicknessMm} mm` },
          { label: 'Parallel Runs / Phase', value: `${runsPerPhase} run(s)` },
          { label: 'Surface Finish / Orientation', value: `${finishLabel} / ${orientation}` },
          { label: 'Enclosure & Current Type', value: `${enclLabel} / ${currentType === 'dc' ? 'DC' : 'AC 50 Hz'}` },
          { label: 'Ambient / Max Bar Temp', value: `${ambientTempC} °C / ${maxBarTempC} °C (${maxBarTempC - ambientTempC} K rise)` },
          { label: 'Busbar Run Length & Voltage', value: `${lengthMeters} m @ ${voltage} V` },
        ],
        results: [
          { label: mode === 'by_amp' ? 'Recommended Busbar Size' : 'Selected Busbar Size', value: activeSizeLabel, highlight: true },
          { label: 'Derated Current Capacity', value: String(activeRes.ratedAmps), unit: 'A', highlight: true },
          { label: 'Current Density', value: String(activeRes.currentDensityAPerMm2), unit: 'A/mm²' },
          { label: 'Total Cross-Section / Phase', value: String(activeRes.totalAreaMm2), unit: 'mm²' },
          { label: 'Copper vs Aluminium Comparison', value: `Cu: ${cuCompareAmps} A | Al: ${alCompareAmps} A` },
          { label: 'Weight per Phase (per m)', value: String(activeRes.weightKgPerM), unit: 'kg/m' },
          { label: `Total 1-Phase Weight (${lengthMeters} m)`, value: String(activeRes.totalWeightKg), unit: 'kg' },
          { label: 'Voltage Drop at Rated Current', value: `${activeRes.voltageDropVolts} V (${activeRes.voltageDropPct}%)` },
          { label: 'Heat Dissipation (Loss / m)', value: String(activeRes.powerLossWattsPerM), unit: 'W/m' },
          { label: 'Est. 1s Short-Circuit Withstand', value: String(activeRes.shortCircuit1sKA), unit: 'kA' },
        ],
        formula: activeRes.formulaSymbolic,
        substitutedFormula: activeRes.formulaSubstituted,
        assumptions: [
          'Base single-bar ampacity calibrated to DIN 43671 (Copper) / DIN 43670 (Aluminium) at 35°C ambient, 65°C bar temp (30K rise), bare vertical orientation.',
          `Derating factors applied: k_temp=${activeRes.tempFactor}, k_finish=${activeRes.finishFactor}, k_orient=${activeRes.orientationFactor}, k_encl=${activeRes.enclosureFactor}, k_runs=${activeRes.runsFactor}, k_dc=${activeRes.dcFactor}.`,
          'Multi-bar spacing assumed equal to single bar thickness between adjacent laminations.',
          'Copper density 8.96 g/cm³ (EC Grade ETP), Aluminium density 2.70 g/cm³ (EC Grade E91E).',
        ],
        safetyNotes: [
          'Actual switchgear panel temperature rise MUST be verified per IEC 61439-1/2 (type-tested temperature-rise verification) considering internal heat dissipation from breakers, CT blocks, and enclosures.',
          'Short-circuit electrodynamic force (peak kA) between phases requires verified insulator support spacing — check mechanical bracing separately.',
          'Apply bi-metallic washers/plates or tin/silver plating at Copper-to-Aluminium bolted joints to prevent galvanic corrosion and hot spots.',
        ],
      }}
    >
      {/* Mode Toggle + Quick Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-950 rounded-lg self-start">
          <button
            onClick={() => setMode('by_amp')}
            className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              mode === 'by_amp'
                ? 'bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-400 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Find Size by Amps
          </button>
          <button
            onClick={() => setMode('by_size')}
            className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              mode === 'by_size'
                ? 'bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-400 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Calculate Amps by Size
          </button>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-950 rounded-lg self-start">
          <button
            onClick={() => setMaterial('copper')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              material === 'copper'
                ? 'bg-white dark:bg-slate-800 text-amber-700 dark:text-amber-400 shadow-sm'
                : 'text-slate-500'
            }`}
          >
            Copper (Cu)
          </button>
          <button
            onClick={() => setMaterial('aluminium')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              material === 'aluminium'
                ? 'bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-400 shadow-sm'
                : 'text-slate-500'
            }`}
          >
            Aluminium (Al)
          </button>
        </div>
      </div>

      {/* Main Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Inputs */}
        <div className="xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white pb-2 border-b border-slate-100 dark:border-slate-800">
            Busbar Parameters
          </h2>

          {mode === 'by_amp' ? (
            <div>
              <FieldLabel label="Required Current (Amperes)" hint="Continuous load" />
              <input
                type="number"
                min="10"
                step="50"
                value={targetAmps}
                onChange={(e) => setTargetAmps(Math.max(10, Number(e.target.value)))}
                className={inputCls}
              />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {[100, 200, 400, 630, 800, 1000, 1250, 1600, 2000, 2500, 3200, 4000].map((a) => (
                  <button
                    key={a}
                    onClick={() => setTargetAmps(a)}
                    className={`px-2 py-1 text-[11px] font-mono rounded border transition-colors ${
                      targetAmps === a
                        ? 'bg-blue-700 border-blue-700 text-white'
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-blue-400'
                    }`}
                  >
                    {a} A
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <FieldLabel label="Width (mm)" />
                  <input
                    type="number"
                    min="10"
                    max="300"
                    value={widthMm}
                    onChange={(e) => setWidthMm(Math.max(5, Number(e.target.value)))}
                    className={inputCls}
                  />
                </div>
                <div>
                  <FieldLabel label="Thickness (mm)" />
                  <input
                    type="number"
                    min="2"
                    max="25"
                    step="1"
                    value={thicknessMm}
                    onChange={(e) => setThicknessMm(Math.max(1, Number(e.target.value)))}
                    className={inputCls}
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {STANDARD_BUSBARS.filter((b) =>
                  ['25 × 3', '25 × 5', '30 × 5', '40 × 6', '50 × 6', '50 × 10', '60 × 10', '75 × 10', '100 × 6', '100 × 10', '125 × 10', '150 × 10'].includes(b.label)
                ).map((b) => (
                  <button
                    key={b.label}
                    onClick={() => {
                      setWidthMm(b.widthMm);
                      setThicknessMm(b.thicknessMm);
                    }}
                    className={`px-2 py-1 text-[11px] font-mono rounded border transition-colors ${
                      widthMm === b.widthMm && thicknessMm === b.thicknessMm
                        ? 'bg-blue-700 border-blue-700 text-white'
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-blue-400'
                    }`}
                  >
                    {b.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel label="Runs per Phase" hint={`k=${activeRes.runsFactor}`} />
              <select
                value={runsPerPhase}
                onChange={(e) => setRunsPerPhase(Number(e.target.value) as 1 | 2 | 3 | 4)}
                className={selectCls}
              >
                <option value={1}>1 Bar / Phase</option>
                <option value={2}>2 Bars / Phase</option>
                <option value={3}>3 Bars / Phase</option>
                <option value={4}>4 Bars / Phase</option>
              </select>
            </div>
            <div>
              <FieldLabel label="Current Type" />
              <select
                value={currentType}
                onChange={(e) => setCurrentType(e.target.value as BusbarCurrentType)}
                className={selectCls}
              >
                <option value="ac_50hz">AC (50 Hz 3φ)</option>
                <option value="dc">DC Busbar</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel label="Surface Finish" hint={`k=${activeRes.finishFactor}`} />
              <select value={finish} onChange={(e) => setFinish(e.target.value as BusbarFinish)} className={selectCls}>
                <option value="bare">Bare Bright</option>
                <option value="painted">Painted / Heat-Shrink</option>
              </select>
            </div>
            <div>
              <FieldLabel label="Orientation" hint={`k=${activeRes.orientationFactor}`} />
              <select
                value={orientation}
                onChange={(e) => setOrientation(e.target.value as BusbarOrientation)}
                className={selectCls}
              >
                <option value="vertical">Vertical (Edge-on)</option>
                <option value="horizontal">Horizontal (Flat)</option>
              </select>
            </div>
          </div>

          <div>
            <FieldLabel label="Enclosure Type" hint={`k=${activeRes.enclosureFactor}`} />
            <select value={enclosure} onChange={(e) => setEnclosure(e.target.value as BusbarEnclosure)} className={selectCls}>
              <option value="open">Open Air / Bus Duct Free</option>
              <option value="ventilated_panel">Ventilated Switchgear Panel (k=0.88)</option>
              <option value="sealed_panel">Sealed IP54 Enclosure (k=0.78)</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel label="Ambient Temp (°C)" />
              <input
                type="number"
                min="20"
                max="60"
                value={ambientTempC}
                onChange={(e) => setAmbientTempC(Number(e.target.value))}
                className={inputCls}
              />
            </div>
            <div>
              <FieldLabel label="Max Bar Temp (°C)" hint={`${maxBarTempC - ambientTempC}K rise`} />
              <input
                type="number"
                min="55"
                max="105"
                value={maxBarTempC}
                onChange={(e) => setMaxBarTempC(Number(e.target.value))}
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel label="Busbar Length (m)" />
              <input
                type="number"
                min="0.5"
                step="0.5"
                value={lengthMeters}
                onChange={(e) => setLengthMeters(Math.max(0.1, Number(e.target.value)))}
                className={inputCls}
              />
            </div>
            <div>
              <FieldLabel label="System Voltage (V)" />
              <input
                type="number"
                min="12"
                value={voltage}
                onChange={(e) => setVoltage(Math.max(12, Number(e.target.value)))}
                className={inputCls}
              />
            </div>
          </div>
        </div>

        {/* Results */}
        <div className="xl:col-span-7 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <ResultMetric
              label={mode === 'by_amp' ? `Recommended ${material === 'copper' ? 'Copper' : 'Aluminium'} Size` : 'Derated Busbar Capacity'}
              value={mode === 'by_amp' ? activeSizeLabel : `${activeRes.ratedAmps} A`}
              sub={
                mode === 'by_amp'
                  ? `Rated ${activeRes.ratedAmps} A · ${activeRes.totalAreaMm2} mm² total`
                  : `${activeSizeLabel} · ${activeRes.totalAreaMm2} mm² total`
              }
              primary
            />
            <ResultMetric
              label="Current Density"
              value={activeRes.currentDensityAPerMm2}
              unit="A/mm²"
              sub={`Combined derating factor ×${activeRes.combinedFactor}`}
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <ResultMetric label="Weight / m (1φ)" value={activeRes.weightKgPerM} unit="kg/m" sub={`${activeRes.totalWeightKg} kg for ${lengthMeters}m`} />
            <ResultMetric label="Voltage Drop" value={`${activeRes.voltageDropPct}%`} sub={`${activeRes.voltageDropVolts} V`} />
            <ResultMetric label="Power Loss" value={activeRes.powerLossWattsPerM} unit="W/m" sub="3-phase heat loss" />
            <ResultMetric label="1s Fault Rating" value={activeRes.shortCircuit1sKA} unit="kA" sub="Thermal withstand" tone="warn" />
          </div>

          {/* Side-by-Side Copper vs Aluminium Comparison */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                {mode === 'by_amp'
                  ? `Recommended Comparison for ${targetAmps} A`
                  : `Copper vs Aluminium (${activeSizeLabel})`}
              </h3>
              <span className="text-xs text-slate-500">Same thermal conditions</span>
            </div>

            {mode === 'by_amp' && cuRec && alRec ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-4 rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/50 dark:bg-amber-950/20 space-y-1">
                  <div className="text-xs font-medium text-amber-800 dark:text-amber-300">Copper (EC Grade)</div>
                  <div className="font-mono text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                    {cuRec.runs > 1 ? `${cuRec.runs} × ` : ''}{cuRec.bar.widthMm} × {cuRec.bar.thicknessMm} mm
                  </div>
                  <div className="text-xs font-mono text-slate-600 dark:text-slate-400 tabular-nums">
                    {cuRec.result.ratedAmps} A · {cuRec.result.weightKgPerM} kg/m · {cuRec.result.currentDensityAPerMm2} A/mm²
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Load utilization: <strong>{cuRec.utilizationPct}%</strong>
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-blue-200 dark:border-blue-800/70 bg-blue-50/50 dark:bg-blue-950/20 space-y-1">
                  <div className="text-xs font-medium text-blue-800 dark:text-blue-300">Aluminium (E91E)</div>
                  <div className="font-mono text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                    {alRec.runs > 1 ? `${alRec.runs} × ` : ''}{alRec.bar.widthMm} × {alRec.bar.thicknessMm} mm
                  </div>
                  <div className="text-xs font-mono text-slate-600 dark:text-slate-400 tabular-nums">
                    {alRec.result.ratedAmps} A · {alRec.result.weightKgPerM} kg/m · {alRec.result.currentDensityAPerMm2} A/mm²
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Load utilization: <strong>{alRec.utilizationPct}%</strong>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-mono tabular-nums">
                    <span className="font-sans font-medium text-slate-700 dark:text-slate-300">Copper (Cu)</span>
                    <span className="font-semibold text-amber-700 dark:text-amber-400">
                      {cuBySize.ratedAmps} A · {cuBySize.currentDensityAPerMm2} A/mm²
                    </span>
                  </div>
                  <div className="h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-amber-600 rounded-full transition-all duration-200"
                      style={{ width: `${(cuCompareAmps / maxBar) * 100}%` }}
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-mono tabular-nums">
                    <span className="font-sans font-medium text-slate-700 dark:text-slate-300">Aluminium (Al)</span>
                    <span className="font-semibold text-blue-700 dark:text-blue-400">
                      {alBySize.ratedAmps} A · {alBySize.currentDensityAPerMm2} A/mm²
                    </span>
                  </div>
                  <div className="h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-600 rounded-full transition-all duration-200"
                      style={{ width: `${(alCompareAmps / maxBar) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Standard Reference Table */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Standard Busbar Rating Table ({runsPerPhase} run{runsPerPhase > 1 ? 's' : ''}/φ)
              </h3>
              <span className="text-[11px] text-slate-500">Click row to inspect</span>
            </div>
            <div className="max-h-72 overflow-y-auto">
              <table className="w-full text-xs">
                <thead className="sticky top-0 bg-slate-50 dark:bg-slate-950 text-slate-500 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="text-left px-4 py-2 font-medium">Size (mm)</th>
                    <th className="text-right px-3 py-2 font-medium">Area (mm²)</th>
                    <th className="text-right px-3 py-2 font-medium">Copper (A)</th>
                    <th className="text-right px-4 py-2 font-medium">Aluminium (A)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono tabular-nums">
                  {refTable.map(({ bar, cuAmps, alAmps, area }) => {
                    const isSelected =
                      mode === 'by_size' && bar.widthMm === widthMm && bar.thicknessMm === thicknessMm;
                    return (
                      <tr
                        key={bar.label}
                        onClick={() => {
                          setMode('by_size');
                          setWidthMm(bar.widthMm);
                          setThicknessMm(bar.thicknessMm);
                        }}
                        className={`cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-blue-50 dark:bg-blue-950/40 font-semibold'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                        }`}
                      >
                        <td className="px-4 py-2 text-slate-900 dark:text-white">
                          {runsPerPhase > 1 ? `${runsPerPhase}×` : ''}{bar.label}
                        </td>
                        <td className="px-3 py-2 text-right text-slate-500">{area}</td>
                        <td className="px-3 py-2 text-right text-amber-700 dark:text-amber-400">{cuAmps} A</td>
                        <td className="px-4 py-2 text-right text-blue-700 dark:text-blue-400">{alAmps} A</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </CalcShell>
  );
};
