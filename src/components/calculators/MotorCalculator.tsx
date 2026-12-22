import React, { useMemo, useState } from 'react';
import { calculateMotor, HP_TO_KW, round } from '../../engine/calculations';
import { getDefaultMotorSpec, STANDARD_MOTOR_HP_LIST } from '../../engine/standardsData';
import { useApp } from '../../context/AppContext';
import { PhaseType, StartingMethod } from '../../types/electro';
import { CalcShell, FieldLabel, inputCls, ResultMetric, selectCls } from '../CalcShell';

export const MotorCalculator: React.FC<{ onUpgrade: () => void }> = ({ onUpgrade }) => {
  const { standards } = useApp();
  const [powerValue, setPowerValue] = useState(10);
  const [powerUnit, setPowerUnit] = useState<'hp' | 'kw'>('hp');
  const [phase, setPhase] = useState<PhaseType>('3p');
  const [voltage, setVoltage] = useState(standards.defaultVoltage3P);
  const [powerFactor, setPowerFactor] = useState(0.85);
  const [efficiencyPct, setEfficiencyPct] = useState(89);
  const [startingMethod, setStartingMethod] = useState<StartingMethod>('star_delta');
  const [ambientTempC, setAmbientTempC] = useState(40);

  const res = useMemo(
    () =>
      calculateMotor(
        {
          powerValue,
          powerUnit,
          phase,
          voltage,
          powerFactor,
          efficiencyPct,
          startingMethod,
          ambientTempC,
        },
        standards
      ),
    [powerValue, powerUnit, phase, voltage, powerFactor, efficiencyPct, startingMethod, ambientTempC, standards]
  );

  const handlePhaseChange = (p: PhaseType) => {
    setPhase(p);
    setVoltage(p === '3p' ? standards.defaultVoltage3P : standards.defaultVoltage1P);
  };

  const applyStandardHp = (hp: number) => {
    setPowerUnit('hp');
    setPowerValue(hp);
    const spec = getDefaultMotorSpec(hp);
    setEfficiencyPct(spec.efficiency);
    setPowerFactor(spec.powerFactor);
    if (hp <= 2 && phase === '1p') setVoltage(standards.defaultVoltage1P);
    else if (hp >= 3 && phase === '1p') {
      setPhase('3p');
      setVoltage(standards.defaultVoltage3P);
    }
  };

  const startLabel: Record<StartingMethod, string> = {
    dol: 'Direct On-Line (DOL)',
    star_delta: 'Star-Delta (Y-Δ)',
    soft_starter: 'Soft Starter',
    vfd: 'VFD / Drive',
  };

  return (
    <CalcShell
      calculatorId="motor"
      title="Motor HP / kW to Current Calculator"
      subtitle="Compute motor full load current (FLC), HP↔kW conversion, starting current estimate, overload relay setting, and indicative cable guidance."
      standardRef="IS 12615 / IEC 60034-1 / IS 732"
      onUpgradeClick={onUpgrade}
      rawInputs={{ powerValue, powerUnit, phase, voltage, powerFactor, efficiencyPct, startingMethod, ambientTempC }}
      rawResults={{
        flcAmps: res.flcAmps,
        hp: res.hp,
        kwOutput: res.kwOutput,
        kwInput: res.kwInput,
        kvaInput: res.kvaInput,
        indicativeCuSize: res.indicativeCuSize,
        indicativeAlSize: res.indicativeAlSize,
      }}
      report={{
        calculatorTitle: 'Motor HP / kW to Current Calculator',
        standardRef: 'IS 12615 / IEC 60034-1 / IS 732',
        summary: `${res.hp} HP (${res.kwOutput} kW) · ${phase === '3p' ? '3φ' : '1φ'} ${voltage} V → ${res.flcAmps} A FLC`,
        inputs: [
          { label: 'Rated Motor Power', value: `${powerValue} ${powerUnit.toUpperCase()}` },
          { label: 'Supply System', value: `${phase === '3p' ? 'Three Phase (3φ)' : 'Single Phase (1φ)'} · ${voltage} V` },
          { label: 'Power Factor (cos φ)', value: String(powerFactor) },
          { label: 'Motor Efficiency (η)', value: `${efficiencyPct}%` },
          { label: 'Starting Method', value: startLabel[startingMethod] },
          { label: 'Ambient Temperature', value: `${ambientTempC} °C` },
        ],
        results: [
          { label: 'Full Load Current (FLC)', value: String(res.flcAmps), unit: 'A', highlight: true },
          { label: 'HP to kW (Output)', value: String(res.kwOutput), unit: 'kW' },
          { label: 'kW to HP (Output)', value: String(res.hp), unit: 'HP' },
          { label: 'Electrical Input Power', value: String(res.kwInput), unit: 'kW' },
          { label: 'Apparent Power Input', value: String(res.kvaInput), unit: 'kVA' },
          { label: 'Est. Starting Current', value: `${res.startingCurrentLow}–${res.startingCurrentHigh}`, unit: 'A' },
          { label: 'Overload Relay Range', value: `${res.olrMin}–${res.olrMax}`, unit: 'A' },
          { label: 'Indicative Cable (XLPE Air)', value: `Cu ${res.indicativeCuSize} mm² / Al ${res.indicativeAlSize} mm²` },
        ],
        formula: res.formulaSymbolic,
        substitutedFormula: res.formulaSubstituted,
        assumptions: [
          `1 HP = ${round(HP_TO_KW, 4)} kW (mechanical / imperial horsepower).`,
          'Indicative cable size uses 1.25× FLC continuous duty factor with 3-core XLPE (90°C) in air tray at entered ambient temperature (1 circuit, no grouping).',
          'Voltage drop over cable run length is not yet included in this motor summary — verify run length in Voltage Drop Calculator.',
          'Starting current multipliers vary by NEMA/IS motor locked-rotor code and load inertia.',
        ],
        safetyNotes: [
          'Never select a circuit breaker, fuse, or contactor based solely on motor HP. Verify nameplate FLC, starting method, trip class (10/20/30), coordination type (Type 1/Type 2), and prospective short-circuit current (Icu).',
          res.olrNote,
          'Mandatory earthing and site verification required per IS 3043 and CEA Safety Regulations before energization.',
        ],
      }}
    >
      {/* Standard motor ratings quick picker */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2.5">
        <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Quick Select Standard Motor Rating (HP)
        </div>
        <div className="flex flex-wrap gap-1.5">
          {STANDARD_MOTOR_HP_LIST.map((hp) => {
            const active = powerUnit === 'hp' && Number(powerValue) === hp;
            return (
              <button
                key={hp}
                onClick={() => applyStandardHp(hp)}
                className={`px-2.5 py-1.5 text-xs font-mono tabular-nums rounded-md border transition-colors ${
                  active
                    ? 'bg-blue-700 border-blue-700 text-white font-semibold'
                    : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-blue-400'
                }`}
              >
                {hp} HP
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Inputs */}
        <div className="xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Motor Parameters</h2>
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-950 rounded-lg">
              {(['hp', 'kw'] as const).map((u) => (
                <button
                  key={u}
                  onClick={() => {
                    if (u !== powerUnit) {
                      setPowerValue(u === 'kw' ? round(powerValue * HP_TO_KW, 2) : round(powerValue / HP_TO_KW, 2));
                      setPowerUnit(u);
                    }
                  }}
                  className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                    powerUnit === u
                      ? 'bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-400 shadow-sm'
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  {u.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          <div>
            <FieldLabel
              label={`Motor Power (${powerUnit.toUpperCase()})`}
              hint={powerUnit === 'hp' ? `= ${res.kwOutput} kW` : `= ${res.hp} HP`}
            />
            <input
              type="number"
              min="0.05"
              step="0.5"
              value={powerValue}
              onChange={(e) => setPowerValue(Math.max(0, Number(e.target.value)))}
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel label="Phase System" />
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-950 rounded-lg">
                <button
                  onClick={() => handlePhaseChange('1p')}
                  className={`py-2 text-xs font-medium rounded-md transition-colors ${
                    phase === '1p' ? 'bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-400 shadow-sm' : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  1-Phase
                </button>
                <button
                  onClick={() => handlePhaseChange('3p')}
                  className={`py-2 text-xs font-medium rounded-md transition-colors ${
                    phase === '3p' ? 'bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-400 shadow-sm' : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  3-Phase
                </button>
              </div>
            </div>

            <div>
              <FieldLabel label="Voltage (V)" />
              <input
                type="number"
                min="100"
                step="1"
                value={voltage}
                onChange={(e) => setVoltage(Math.max(50, Number(e.target.value)))}
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel label="Power Factor (cos φ)" hint="0.2–1.0" />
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
            <div>
              <FieldLabel label="Efficiency (%)" hint="20–99%" />
              <input
                type="number"
                min="20"
                max="99"
                step="0.5"
                value={efficiencyPct}
                onChange={(e) => setEfficiencyPct(Number(e.target.value))}
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel label="Starting Method" />
              <select
                value={startingMethod}
                onChange={(e) => setStartingMethod(e.target.value as StartingMethod)}
                className={selectCls}
              >
                <option value="dol">DOL Starter</option>
                <option value="star_delta">Star-Delta (Y-Δ)</option>
                <option value="soft_starter">Soft Starter</option>
                <option value="vfd">VFD / Inverter</option>
              </select>
            </div>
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
          </div>
        </div>

        {/* Results */}
        <div className="xl:col-span-7 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <ResultMetric
              label="Full Load Current (FLC)"
              value={res.flcAmps}
              unit="A"
              sub={`${phase === '3p' ? 'Three-phase line current' : 'Single-phase current'} at ${voltage} V`}
              primary
            />
            <ResultMetric
              label="Est. Starting Current"
              value={`${res.startingCurrentLow}–${res.startingCurrentHigh}`}
              unit="A"
              sub={startLabel[startingMethod]}
              tone="warn"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <ResultMetric label="Output (kW)" value={res.kwOutput} unit="kW" />
            <ResultMetric label="Output (HP)" value={res.hp} unit="HP" />
            <ResultMetric label="Input (kW)" value={res.kwInput} unit="kW" />
            <ResultMetric label="Apparent (kVA)" value={res.kvaInput} unit="kVA" />
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Indicative Sizing &amp; Protection Reference
            </h3>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              <div className="py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                <span className="text-slate-600 dark:text-slate-400">Indicative Copper Cable (XLPE, Air)</span>
                <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                  {res.indicativeCuSize} sq.mm <span className="text-xs font-normal text-slate-500">({res.cuDeratedAmps} A derated)</span>
                </span>
              </div>
              <div className="py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                <span className="text-slate-600 dark:text-slate-400">Indicative Aluminium Cable (XLPE, Air)</span>
                <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                  {res.indicativeAlSize} sq.mm <span className="text-xs font-normal text-slate-500">({res.alDeratedAmps} A derated)</span>
                </span>
              </div>
              <div className="py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                <span className="text-slate-600 dark:text-slate-400">Overload Relay Setting Range</span>
                <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                  {res.olrMin} – {res.olrMax} A
                </span>
              </div>
              <div className="py-2.5 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-1">
                <span className="text-slate-600 dark:text-slate-400 shrink-0">Protection Guidance (Verify!)</span>
                <span className="text-xs sm:text-right text-slate-700 dark:text-slate-300 max-w-md">
                  {res.indicativeBreakerRange}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </CalcShell>
  );
};
