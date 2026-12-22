import React, { useMemo, useState } from 'react';
import {
  BATTERY_BUS_VOLTAGES,
  BATTERY_CHEMISTRIES,
  BatteryChemistry,
  calculateSolarPV,
  PANEL_WATTAGES_WP,
  SOLAR_PRESETS,
  SolarPresetId,
  SolarSystemType,
} from '../../engine/solarData';
import { useApp } from '../../context/AppContext';
import { CalcShell, FieldLabel, inputCls, ResultMetric, selectCls } from '../CalcShell';

export const SolarCalculator: React.FC<{ onUpgrade: () => void }> = ({ onUpgrade }) => {
  const { standards } = useApp();
  const [presetId, setPresetId] = useState<SolarPresetId>('home_5kw');
  const [systemType, setSystemType] = useState<SolarSystemType>('hybrid');
  const [energyMode, setEnergyMode] = useState<'daily' | 'monthly'>('daily');
  const [dailyEnergyKwh, setDailyEnergyKwh] = useState(20);
  const [peakLoadKw, setPeakLoadKw] = useState(4.5);
  const [peakSunHours, setPeakSunHours] = useState(5.0);
  const [performanceRatioPct, setPerformanceRatioPct] = useState(78);
  const [dcAcRatio, setDcAcRatio] = useState(1.15);
  const [panelWattageWp, setPanelWattageWp] = useState(550);
  const [inverterEffPct, setInverterEffPct] = useState(95);
  const [surgeFactor, setSurgeFactor] = useState(1.25);

  // Battery bank parameters
  const [batteryChemistry, setBatteryChemistry] = useState<BatteryChemistry>('lifepo4');
  const [batteryBusVoltageV, setBatteryBusVoltageV] = useState(48);
  const [batteryUnitV, setBatteryUnitV] = useState(48);
  const [batteryUnitAh, setBatteryUnitAh] = useState(100);
  const [maxDodPct, setMaxDodPct] = useState(85);
  const [backupHours, setBackupHours] = useState(4);
  const [backupLoadPct, setBackupLoadPct] = useState(60);

  // Financial
  const [tariffPerKwh, setTariffPerKwh] = useState(8);

  const applyPreset = (id: Exclude<SolarPresetId, 'custom'>) => {
    const p = SOLAR_PRESETS.find((x) => x.id === id);
    if (!p) return;
    setPresetId(id);
    setSystemType(p.systemType);
    setDailyEnergyKwh(p.dailyEnergyKwh);
    setPeakLoadKw(p.peakLoadKw);
    setPanelWattageWp(p.panelWattageWp);
    setBackupHours(p.backupHours);
    setBackupLoadPct(p.backupLoadPct);
    setBatteryBusVoltageV(p.batteryBusVoltageV);
    setInverterEffPct(p.systemType === 'on_grid' ? 97 : p.systemType === 'hybrid' ? 95 : 92);
    if (p.batteryBusVoltageV >= 96 && batteryChemistry === 'lifepo4') {
      setBatteryUnitV(48);
    }
  };

  const handleChemistryChange = (chemId: BatteryChemistry) => {
    const spec = BATTERY_CHEMISTRIES[chemId];
    setBatteryChemistry(chemId);
    setMaxDodPct(spec.defaultDodPct);
    setBatteryUnitV(Math.min(batteryBusVoltageV, spec.typicalUnitV));
    setBatteryUnitAh(spec.typicalUnitAh);
    setPresetId('custom');
  };

  const handleSystemTypeChange = (next: SolarSystemType) => {
    setSystemType(next);
    setInverterEffPct(next === 'on_grid' ? 97 : next === 'hybrid' ? 95 : 92);
    setPresetId('custom');
  };

  const res = useMemo(
    () =>
      calculateSolarPV({
        systemType,
        dailyEnergyKwh,
        peakLoadKw,
        peakSunHours,
        performanceRatioPct,
        dcAcRatio,
        panelWattageWp,
        inverterEffPct,
        surgeFactor,
        batteryChemistry,
        batteryBusVoltageV,
        batteryUnitV,
        batteryUnitAh,
        maxDodPct,
        backupHours,
        backupLoadPct,
        tariffPerKwh,
        phaseVoltageV: standards.defaultVoltage3P,
      }),
    [
      systemType,
      dailyEnergyKwh,
      peakLoadKw,
      peakSunHours,
      performanceRatioPct,
      dcAcRatio,
      panelWattageWp,
      inverterEffPct,
      surgeFactor,
      batteryChemistry,
      batteryBusVoltageV,
      batteryUnitV,
      batteryUnitAh,
      maxDodPct,
      backupHours,
      backupLoadPct,
      tariffPerKwh,
      standards.defaultVoltage3P,
    ]
  );

  const systemLabel =
    systemType === 'on_grid'
      ? 'On-Grid (Net Metering)'
      : systemType === 'hybrid'
      ? 'Hybrid (Solar + Battery)'
      : 'Off-Grid (Standalone)';

  const chemLabel = BATTERY_CHEMISTRIES[batteryChemistry].label;
  const maxChartKwh = Math.max(
    10,
    ...res.monthlyProfile.map((m) => m.kwh),
    dailyEnergyKwh * 31
  );

  return (
    <CalcShell
      calculatorId="solar"
      title="Solar PV & Inverter Sizing Calculator"
      subtitle="Size rooftop solar PV arrays, string/hybrid inverters, battery backup banks (LiFePO₄ / Lead-Acid), seasonal generation profiles, cable & breaker ratings, and bill savings."
      standardRef="IEC 62548 / IEC 61724 / IEEE 1562 / IS 16221"
      onUpgradeClick={onUpgrade}
      rawInputs={{
        systemType,
        dailyEnergyKwh,
        peakLoadKw,
        peakSunHours,
        performanceRatioPct,
        panelWattageWp,
        batteryChemistry,
        batteryBusVoltageV,
        backupHours,
        backupLoadPct,
        tariffPerKwh,
      }}
      rawResults={{
        actualArrayKwp: res.actualArrayKwp,
        panelCount: res.panelCount,
        recommendedInverterKw: res.recommendedInverterKw,
        monthlyGenKwh: res.monthlyGenKwh,
        annualGenKwh: res.annualGenKwh,
        actualBankKwh: res.batteryRequired ? res.actualBankKwh : 0,
        estActualBackupHours: res.batteryRequired ? res.estActualBackupHours : 0,
        annualSavingsInr: res.annualSavingsInr,
      }}
      report={{
        calculatorTitle: 'Solar PV, Inverter & Battery Sizing Report',
        standardRef: 'IEC 62548 / IEC 61724 / IEEE 1562 / IS 16221',
        summary: `${res.actualArrayKwp} kWp (${res.panelCount} × ${panelWattageWp}W) | ${res.recommendedInverterKw} kW ${systemLabel}${res.batteryRequired ? ` | ${res.actualBankKwh} kWh Bank` : ''}`,
        inputs: [
          { label: 'System Architecture', value: systemLabel },
          { label: 'Daily / Monthly Consumption', value: `${dailyEnergyKwh} kWh/day (~${Math.round(dailyEnergyKwh * 30)} kWh/mo)` },
          { label: 'Peak Simultaneous Load', value: `${peakLoadKw} kW (surge ×${surgeFactor})` },
          { label: 'Peak Sun Hours / PR', value: `${peakSunHours} hrs/day · ${performanceRatioPct}% PR` },
          { label: 'PV Module Rating', value: `${panelWattageWp} Wp` },
          { label: 'Inverter Efficiency / DC:AC', value: `${inverterEffPct}% · ${dcAcRatio}` },
          ...(res.batteryRequired
            ? [
                { label: 'Battery Chemistry & DoD', value: `${chemLabel} (${maxDodPct}% DoD)` },
                { label: 'Backup Requirement', value: `${res.backupLoadKw} kW × ${backupHours} hrs (${backupLoadPct}% load)` },
                { label: 'DC Bus / Unit Spec', value: `${batteryBusVoltageV} V bus · ${batteryUnitV} V / ${batteryUnitAh} Ah` },
              ]
            : []),
          { label: 'Grid Tariff', value: `₹${tariffPerKwh}/kWh` },
        ],
        results: [
          { label: 'Recommended PV Array', value: `${res.actualArrayKwp}`, unit: 'kWp', highlight: true },
          { label: 'Panel Count', value: `${res.panelCount}`, unit: `× ${panelWattageWp} Wp`, highlight: true },
          { label: 'Recommended Inverter', value: `${res.recommendedInverterKw}`, unit: `kW (${res.acPhaseLabel})`, highlight: true },
          { label: 'Approx. Roof Area Required', value: `${res.roofAreaM2}`, unit: `m² (~${res.roofAreaSqFt} sq.ft)` },
          { label: 'Estimated Monthly Generation', value: `${res.monthlyGenKwh}`, unit: 'kWh/mo' },
          { label: 'Estimated Annual Generation', value: `${res.annualGenKwh}`, unit: `kWh/yr (${res.specificYieldKwhPerKwp} kWh/kWp)` },
          { label: 'Demand Coverage', value: `${res.offsetCoveragePct}%` },
          { label: 'AC Output Current / Breaker', value: `${res.acOutputCurrentA} A`, unit: `→ ${res.recommendedAcBreakerA} A MCB/MCCB` },
          { label: 'Indicative DC / AC Cables', value: `${res.dcCableSizeMm2} mm² DC`, unit: `| ${res.acCableRecText} AC` },
          ...(res.batteryRequired
            ? [
                { label: 'Battery Bank Size (Actual)', value: `${res.actualBankKwh}`, unit: `kWh (${res.actualBankAh} Ah)`, highlight: true },
                { label: 'Bank Configuration', value: `${res.seriesCount}S × ${res.parallelStrings}P`, unit: `(${res.totalBatteryUnits} units)` },
                { label: 'Est. Actual Backup Runtime', value: `${res.estActualBackupHours}`, unit: `hrs @ ${res.backupLoadKw} kW` },
                { label: 'MPPT Charge Current (1.25×)', value: `${res.mpptChargeCurrentA}`, unit: `A @ ${batteryBusVoltageV} V` },
              ]
            : []),
          { label: 'Est. Annual Bill Savings', value: `₹${res.annualSavingsInr.toLocaleString('en-IN')}`, unit: `(~₹${res.monthlySavingsInr.toLocaleString('en-IN')}/mo)` },
          { label: 'CO₂ Offset (Grid Baseline)', value: `${res.co2OffsetTonnesYr}`, unit: 'tonnes/yr' },
        ],
        formula: res.formulaSymbolic,
        substitutedFormula: res.formulaSubstituted,
        assumptions: [
          `Performance Ratio (${performanceRatioPct}%) accounts for module temperature derating, soiling, wiring mismatch, and inverter losses.`,
          'Monthly seasonal profile models a typical tropical/Indian monsoon irradiance curve normalized to entered Peak Sun Hours.',
          'Roof area includes ~28% allowance for row spacing, tilt shadow clearance, and maintenance walkways.',
          'CO₂ offset uses 0.82 kg CO₂/kWh CEA India grid average emission factor.',
        ],
        safetyNotes: [
          'Verify rooftop structural load capacity, wind uplift anchoring, shading analysis, and utility net-metering approvals prior to installation.',
          'Always install properly rated DC isolators, Type-2 DC/AC Surge Protection Devices (SPDs), PV string fuses, and dedicated earthing with lightning arrestor per IEC 62548 / CEA Regulations.',
          'Confirm final string Voc at record minimum site temperature so open-circuit voltage never exceeds the inverter MPPT maximum voltage limit.',
          'For LiFePO₄ banks, ensure BMS compatibility and approved DC battery breaker/fuse sizing rated for prospective short-circuit current.',
        ],
      }}
    >
      {/* Preset & System Architecture Strip */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Quick Site Presets
          </div>
          <div className="flex flex-wrap gap-1.5">
            {SOLAR_PRESETS.map((p) => (
              <button
                key={p.id}
                onClick={() => applyPreset(p.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                  presetId === p.id
                    ? 'bg-blue-700 border-blue-700 text-white'
                    : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-blue-400'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5 shrink-0">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            System Type
          </div>
          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-950 rounded-lg">
            {([
              { id: 'on_grid', label: 'On-Grid' },
              { id: 'hybrid', label: 'Hybrid' },
              { id: 'off_grid', label: 'Off-Grid' },
            ] as { id: SolarSystemType; label: string }[]).map((st) => (
              <button
                key={st.id}
                onClick={() => handleSystemTypeChange(st.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  systemType === st.id
                    ? 'bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-400 shadow-sm'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Inputs Panel */}
        <div className="xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white pb-2 border-b border-slate-100 dark:border-slate-800">
            Site Load &amp; Solar Array Inputs
          </h2>

          {/* Daily / Monthly toggle */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                {energyMode === 'daily' ? 'Daily Consumption (kWh/day)' : 'Monthly Consumption (Units / kWh)'}
              </label>
              <div className="flex items-center gap-2 text-[11px]">
                <button
                  onClick={() => setEnergyMode('daily')}
                  className={energyMode === 'daily' ? 'font-semibold text-blue-700 dark:text-blue-400' : 'text-slate-400'}
                >
                  Daily
                </button>
                <span className="text-slate-300 dark:text-slate-700">·</span>
                <button
                  onClick={() => setEnergyMode('monthly')}
                  className={energyMode === 'monthly' ? 'font-semibold text-blue-700 dark:text-blue-400' : 'text-slate-400'}
                >
                  Monthly
                </button>
              </div>
            </div>
            <input
              type="number"
              min="1"
              step={energyMode === 'daily' ? '0.5' : '10'}
              value={energyMode === 'daily' ? dailyEnergyKwh : Math.round(dailyEnergyKwh * 30)}
              onChange={(e) => {
                const val = Math.max(1, Number(e.target.value));
                setDailyEnergyKwh(energyMode === 'daily' ? val : Number((val / 30).toFixed(2)));
                setPresetId('custom');
              }}
              className={inputCls}
            />
            <div className="text-[11px] text-slate-400 mt-1 font-mono tabular-nums">
              {energyMode === 'daily'
                ? `≈ ${Math.round(dailyEnergyKwh * 30)} kWh/month · ${Math.round(dailyEnergyKwh * 365)} kWh/year`
                : `≈ ${dailyEnergyKwh.toFixed(1)} kWh/day · ${Math.round(dailyEnergyKwh * 365)} kWh/year`}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel label="Peak Load (kW)" hint="Simultaneous" />
              <input
                type="number"
                min="0.5"
                step="0.5"
                value={peakLoadKw}
                onChange={(e) => {
                  setPeakLoadKw(Math.max(0.5, Number(e.target.value)));
                  setPresetId('custom');
                }}
                className={inputCls}
              />
            </div>
            <div>
              <FieldLabel label="Panel Wattage (Wp)" />
              <select
                value={panelWattageWp}
                onChange={(e) => {
                  setPanelWattageWp(Number(e.target.value));
                  setPresetId('custom');
                }}
                className={selectCls}
              >
                {PANEL_WATTAGES_WP.map((w) => (
                  <option key={w} value={w}>
                    {w} Wp Module
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel label="Peak Sun Hours" hint="hrs/day" />
              <input
                type="number"
                min="2"
                max="8"
                step="0.1"
                value={peakSunHours}
                onChange={(e) => setPeakSunHours(Math.max(2, Math.min(8, Number(e.target.value))))}
                className={inputCls}
              />
            </div>
            <div>
              <FieldLabel label="Perf. Ratio (%)" hint="Typical 75–82%" />
              <input
                type="number"
                min="55"
                max="92"
                step="1"
                value={performanceRatioPct}
                onChange={(e) => setPerformanceRatioPct(Math.max(55, Math.min(92, Number(e.target.value))))}
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <FieldLabel label="DC:AC Ratio" />
              <input
                type="number"
                min="0.9"
                max="1.45"
                step="0.05"
                value={dcAcRatio}
                onChange={(e) => setDcAcRatio(Math.max(0.9, Math.min(1.45, Number(e.target.value))))}
                className={inputCls}
              />
            </div>
            <div>
              <FieldLabel label="Inv. Eff (%)" />
              <input
                type="number"
                min="85"
                max="98"
                step="1"
                value={inverterEffPct}
                onChange={(e) => setInverterEffPct(Math.max(85, Math.min(98, Number(e.target.value))))}
                className={inputCls}
              />
            </div>
            <div>
              <FieldLabel label="Tariff (₹/u)" />
              <input
                type="number"
                min="0"
                step="0.5"
                value={tariffPerKwh}
                onChange={(e) => setTariffPerKwh(Math.max(0, Number(e.target.value)))}
                className={inputCls}
              />
            </div>
          </div>

          {/* Battery Bank Section (Hybrid / Off-Grid) */}
          {systemType !== 'on_grid' && (
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-slate-900 dark:text-white">
                  Battery Backup Sizing
                </h3>
                <span className="text-[11px] text-slate-400">
                  {BATTERY_CHEMISTRIES[batteryChemistry].cycleLife}
                </span>
              </div>

              <div>
                <FieldLabel label="Battery Chemistry" />
                <select
                  value={batteryChemistry}
                  onChange={(e) => handleChemistryChange(e.target.value as BatteryChemistry)}
                  className={selectCls}
                >
                  {Object.values(BATTERY_CHEMISTRIES).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label} (Eff {c.efficiencyPct}%, DoD {c.defaultDodPct}%)
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <FieldLabel label="Backup (hrs)" />
                  <input
                    type="number"
                    min="0.5"
                    max="48"
                    step="0.5"
                    value={backupHours}
                    onChange={(e) => {
                      setBackupHours(Math.max(0.5, Number(e.target.value)));
                      setPresetId('custom');
                    }}
                    className={inputCls}
                  />
                </div>
                <div>
                  <FieldLabel label="Load (%)" />
                  <input
                    type="number"
                    min="10"
                    max="100"
                    step="5"
                    value={backupLoadPct}
                    onChange={(e) => {
                      setBackupLoadPct(Math.max(10, Math.min(100, Number(e.target.value))));
                      setPresetId('custom');
                    }}
                    className={inputCls}
                  />
                </div>
                <div>
                  <FieldLabel label="DoD (%)" />
                  <input
                    type="number"
                    min="25"
                    max="95"
                    step="5"
                    value={maxDodPct}
                    onChange={(e) => setMaxDodPct(Math.max(25, Math.min(95, Number(e.target.value))))}
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <FieldLabel label="Bus (V DC)" />
                  <select
                    value={batteryBusVoltageV}
                    onChange={(e) => {
                      const nextBus = Number(e.target.value);
                      setBatteryBusVoltageV(nextBus);
                      if (batteryUnitV > nextBus) setBatteryUnitV(nextBus);
                    }}
                    className={selectCls}
                  >
                    {BATTERY_BUS_VOLTAGES.map((v) => (
                      <option key={v} value={v}>
                        {v} V
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <FieldLabel label="Unit (V)" />
                  <select
                    value={batteryUnitV}
                    onChange={(e) => setBatteryUnitV(Number(e.target.value))}
                    className={selectCls}
                  >
                    {[12, 24, 48]
                      .filter((v) => v <= batteryBusVoltageV)
                      .map((v) => (
                        <option key={v} value={v}>
                          {v} V
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <FieldLabel label="Unit (Ah)" />
                  <input
                    type="number"
                    min="20"
                    step="10"
                    value={batteryUnitAh}
                    onChange={(e) => setBatteryUnitAh(Math.max(20, Number(e.target.value)))}
                    className={inputCls}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Surge factor */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
            <span>Inductive Surge Margin (Inverter)</span>
            <div className="flex items-center gap-1.5">
              {[1.1, 1.25, 1.5].map((sf) => (
                <button
                  key={sf}
                  onClick={() => setSurgeFactor(sf)}
                  className={`px-2 py-1 rounded-md font-mono text-[11px] border ${
                    surgeFactor === sf
                      ? 'bg-blue-700 border-blue-700 text-white'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {sf}×
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Results Column */}
        <div className="xl:col-span-7 space-y-4">
          {/* Primary KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <ResultMetric
              label="Recommended Solar Array"
              value={res.actualArrayKwp}
              unit="kWp"
              sub={`${res.panelCount} × ${panelWattageWp} Wp (min ${res.requiredPvKwp} kWp)`}
              primary
            />
            <ResultMetric
              label="Inverter Rating"
              value={res.recommendedInverterKw}
              unit="kW"
              sub={`${res.acPhaseLabel} · ~${res.recommendedInverterKva} kVA`}
              primary
            />
            <ResultMetric
              label={res.batteryRequired ? 'Battery Bank (Actual)' : 'Est. Monthly Output'}
              value={res.batteryRequired ? res.actualBankKwh : res.monthlyGenKwh.toLocaleString('en-IN')}
              unit={res.batteryRequired ? 'kWh' : 'kWh/mo'}
              sub={
                res.batteryRequired
                  ? `${res.seriesCount}S × ${res.parallelStrings}P (${res.estActualBackupHours} hrs @ ${res.backupLoadKw} kW)`
                  : `${res.offsetCoveragePct}% demand offset`
              }
              tone="ok"
              primary
            />
          </div>

          {/* Secondary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <ResultMetric
              label="Annual Generation"
              value={res.annualGenKwh.toLocaleString('en-IN')}
              unit="kWh"
              sub={`${res.specificYieldKwhPerKwp} kWh/kWp/yr`}
            />
            <ResultMetric
              label="Roof Area Needed"
              value={res.roofAreaM2}
              unit="m²"
              sub={`≈ ${res.roofAreaSqFt.toLocaleString('en-IN')} sq.ft incl. gaps`}
            />
            <ResultMetric
              label="Annual Bill Savings"
              value={`₹${res.annualSavingsInr.toLocaleString('en-IN')}`}
              sub={`~₹${res.monthlySavingsInr.toLocaleString('en-IN')}/month`}
              tone="ok"
            />
            <ResultMetric
              label="CO₂ Offset"
              value={res.co2OffsetTonnesYr}
              unit="t/yr"
              sub="0.82 kg CO₂/kWh grid"
            />
          </div>

          {/* Monthly Seasonal Generation Chart */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Estimated Monthly Generation vs Consumption (kWh)
              </h3>
              <div className="flex items-center gap-4 text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-amber-500 inline-block" /> Solar Output
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-blue-600 inline-block" /> Avg Demand
                </span>
              </div>
            </div>

            <svg viewBox="0 0 560 190" className="w-full h-auto">
              {[0, 0.25, 0.5, 0.75, 1].map((g) => {
                const gy = 152 - g * 124;
                return (
                  <g key={g}>
                    <line
                      x1="44"
                      y1={gy}
                      x2="548"
                      y2={gy}
                      stroke="currentColor"
                      className="text-slate-200 dark:text-slate-800"
                      strokeWidth="1"
                    />
                    <text x="38" y={gy + 3} textAnchor="end" className="fill-slate-400 text-[9px] font-mono">
                      {Math.round(g * maxChartKwh)}
                    </text>
                  </g>
                );
              })}

              {/* Monthly bars */}
              {res.monthlyProfile.map((m, idx) => {
                const slotW = 496 / 12;
                const x = 52 + idx * slotW;
                const barH = Math.max(2, (m.kwh / maxChartKwh) * 124);
                return (
                  <g key={m.month}>
                    <rect
                      x={x + 4}
                      y={152 - barH}
                      width={slotW - 12}
                      height={barH}
                      rx={2}
                      className="fill-amber-500/90 dark:fill-amber-500"
                    />
                    <text
                      x={x + slotW / 2 - 2}
                      y="170"
                      textAnchor="middle"
                      className="fill-slate-600 dark:fill-slate-400 text-[9.5px] font-medium"
                    >
                      {m.month}
                    </text>
                  </g>
                );
              })}

              {/* Monthly consumption reference dashed line */}
              {(() => {
                const demandY = 152 - ((dailyEnergyKwh * 30.4) / maxChartKwh) * 124;
                return (
                  <g>
                    <line
                      x1="44"
                      y1={Math.max(18, Math.min(152, demandY))}
                      x2="548"
                      y2={Math.max(18, Math.min(152, demandY))}
                      stroke="#2563eb"
                      strokeWidth="1.5"
                      strokeDasharray="5 4"
                    />
                  </g>
                );
              })()}
            </svg>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              Seasonal curve reflects typical monsoon dips (Jun–Aug) and peak summer output (Mar–May) scaled to {peakSunHours} PSH average.
            </div>
          </div>

          {/* Battery Bank & Protection / Cabling Summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {res.batteryRequired && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2.5">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Battery Bank Breakdown
                </h3>
                <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  <div className="py-2 flex justify-between gap-2">
                    <span className="text-slate-500">Critical Load × Backup</span>
                    <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                      {res.backupLoadKw} kW × {backupHours} h = {res.backupEnergyNeededKwh} kWh
                    </span>
                  </div>
                  <div className="py-2 flex justify-between gap-2">
                    <span className="text-slate-500">Gross Bank Needed (w/ DoD)</span>
                    <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                      {res.grossBankNeededKwh} kWh ({res.requiredBankAh} Ah)
                    </span>
                  </div>
                  <div className="py-2 flex justify-between gap-2">
                    <span className="text-slate-500">String Layout ({batteryUnitV}V {batteryUnitAh}Ah)</span>
                    <span className="font-mono font-semibold tabular-nums text-blue-700 dark:text-blue-400">
                      {res.seriesCount}S × {res.parallelStrings}P = {res.totalBatteryUnits} units
                    </span>
                  </div>
                  <div className="py-2 flex justify-between gap-2">
                    <span className="text-slate-500">Actual Nominal Capacity</span>
                    <span className="font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                      {res.actualBankKwh} kWh ({res.actualBankAh} Ah)
                    </span>
                  </div>
                  <div className="py-2 flex justify-between gap-2">
                    <span className="text-slate-500">MPPT Charge Current (1.25×)</span>
                    <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                      {res.mpptChargeCurrentA} A @ {batteryBusVoltageV} V
                    </span>
                  </div>
                </div>
              </div>
            )}

            <div
              className={`${
                res.batteryRequired ? '' : 'md:col-span-2'
              } bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2.5`}
            >
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Balance of System (BOS) Quick Guide
              </h3>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                <div className="py-2 flex justify-between gap-2">
                  <span className="text-slate-500">AC Output Current / Phase</span>
                  <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                    {res.acOutputCurrentA} A ({res.acPhaseLabel})
                  </span>
                </div>
                <div className="py-2 flex justify-between gap-2">
                  <span className="text-slate-500">AC Protection (1.25×)</span>
                  <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                    {res.recommendedAcBreakerA} A MCB / MCCB + Type-2 SPD
                  </span>
                </div>
                <div className="py-2 flex justify-between gap-2">
                  <span className="text-slate-500">DC Solar String Cable</span>
                  <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                    {res.dcCableSizeMm2} mm² UV Cu (IEC 62930)
                  </span>
                </div>
                <div className="py-2 flex justify-between gap-2">
                  <span className="text-slate-500">Indicative AC Cable</span>
                  <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                    {res.acCableRecText}
                  </span>
                </div>
                <div className="py-2 flex justify-between gap-2">
                  <span className="text-slate-500">String Voltage Hint</span>
                  <span className="font-mono text-[11px] font-medium text-blue-700 dark:text-blue-400 text-right">
                    {res.mpptMaxStringsHint}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </CalcShell>
  );
};
