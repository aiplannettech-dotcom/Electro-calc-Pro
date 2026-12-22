import React, { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { calculateTotalLoad, LoadItem } from '../../engine/calculations';
import { useApp } from '../../context/AppContext';
import { PhaseType } from '../../types/electro';
import { CalcShell, FieldLabel, inputCls, ResultMetric, selectCls } from '../CalcShell';

const INITIAL_ITEMS: LoadItem[] = [
  { id: 'l1', name: 'LED Lighting Fixtures', qty: 24, rating: 40, unit: 'W', demandFactor: 0.9, powerFactor: 0.95 },
  { id: 'l2', name: '3φ Workshop Motors', qty: 2, rating: 10, unit: 'HP', demandFactor: 0.8, powerFactor: 0.85 },
  { id: 'l3', name: 'Split AC Units (1.5 TR)', qty: 4, rating: 1.8, unit: 'kW', demandFactor: 0.75, powerFactor: 0.88 },
  { id: 'l4', name: 'Power Sockets / Bench', qty: 6, rating: 1.5, unit: 'kW', demandFactor: 0.5, powerFactor: 0.85 },
];

export const LoadCalculator: React.FC<{ onUpgrade: () => void }> = ({ onUpgrade }) => {
  const { standards } = useApp();
  const [items, setItems] = useState<LoadItem[]>(INITIAL_ITEMS);
  const [phase, setPhase] = useState<PhaseType>('3p');
  const [voltage, setVoltage] = useState(standards.defaultVoltage3P);
  const [diversityFactor, setDiversityFactor] = useState(1.2);

  const res = useMemo(
    () => calculateTotalLoad(items, phase, voltage, diversityFactor),
    [items, phase, voltage, diversityFactor]
  );

  const updateItem = (id: string, patch: Partial<LoadItem>) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  };

  const addItem = () => {
    setItems((prev) => [
      ...prev,
      {
        id: `l_${Date.now()}`,
        name: `New Load ${prev.length + 1}`,
        qty: 1,
        rating: 2,
        unit: 'kW',
        demandFactor: 0.8,
        powerFactor: 0.85,
      },
    ]);
  };

  const removeItem = (id: string) => {
    setItems((prev) => (prev.length > 1 ? prev.filter((it) => it.id !== id) : prev));
  };

  return (
    <CalcShell
      calculatorId="load"
      title="Electrical Load & Maximum Demand Calculator"
      subtitle="Build a connected load schedule with demand factors and diversity factor to determine maximum demand in kW, kVA, and design line current."
      standardRef="IS 732 / NBC 2016 Part 8"
      onUpgradeClick={onUpgrade}
      rawInputs={{ itemCount: items.length, phase, voltage, diversityFactor }}
      rawResults={{
        connectedKw: res.connectedKw,
        maxDemandKw: res.maxDemandKw,
        afterDiversityKva: res.afterDiversityKva,
        diversityCurrentA: res.diversityCurrentA,
      }}
      report={{
        calculatorTitle: 'Electrical Load & Maximum Demand Schedule',
        standardRef: 'IS 732 / NBC 2016 Part 8',
        summary: `Connected ${res.connectedKw} kW · Max Demand ${res.maxDemandKw} kW · Diversified ${res.afterDiversityKva} kVA (${res.diversityCurrentA} A)`,
        inputs: [
          { label: 'Supply System', value: `${phase === '3p' ? '3-Phase' : '1-Phase'} · ${voltage} V` },
          { label: 'Diversity Factor', value: String(diversityFactor) },
          ...items.map((it) => ({
            label: `${it.name} (${it.qty} × ${it.rating} ${it.unit})`,
            value: `DF ${it.demandFactor} · PF ${it.powerFactor}`,
          })),
        ],
        results: [
          { label: 'Total Connected Load', value: `${res.connectedKw} kW / ${res.connectedKva} kVA` },
          { label: 'Maximum Demand (Before Diversity)', value: `${res.maxDemandKw} kW / ${res.maxDemandKva} kVA` },
          { label: 'Demand Factor (Overall)', value: String(res.overallDemandFactor) },
          { label: 'Diversified Design Demand', value: `${res.afterDiversityKw} kW / ${res.afterDiversityKva} kVA`, highlight: true },
          { label: 'Design Line Current', value: String(res.diversityCurrentA), unit: 'A', highlight: true },
          { label: 'Weighted Avg Power Factor', value: String(res.avgPowerFactor) },
        ],
        formula: 'MD = Σ(Qty × Rating × DF),  Design kVA = MD_kVA / Diversity Factor',
        substitutedFormula: `Design Current = (${res.afterDiversityKva} × 1000) / (${phase === '3p' ? '1.732 × ' : ''}${voltage}) = ${res.diversityCurrentA} A`,
        assumptions: [
          '1 HP converted as 0.7457 kW input approximation; adjust PF for motor efficiency if sizing tightly.',
          'Diversity Factor ≥ 1.0 reduces peak coincidental demand across independent feeder groups.',
        ],
        safetyNotes: [
          'Apply phase balancing across R-Y-B phases for single-phase loads before finalizing main incomer rating.',
          'Include 15–25% spare margin for future expansion where specified by site electrical consultant.',
        ],
      }}
    >
      {/* Top KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <ResultMetric label="Connected Load" value={res.connectedKw} unit="kW" sub={`${res.connectedKva} kVA`} />
        <ResultMetric label="Max Demand" value={res.maxDemandKw} unit="kW" sub={`DF = ${res.overallDemandFactor}`} />
        <ResultMetric label="After Diversity" value={res.afterDiversityKva} unit="kVA" sub={`${res.afterDiversityKw} kW (÷ ${diversityFactor})`} primary />
        <ResultMetric label="Design Current" value={res.diversityCurrentA} unit="A" sub={`PF ${res.avgPowerFactor} · ${voltage} V`} primary />
      </div>

      {/* System Controls */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <FieldLabel label="Phase System" />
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
          <input type="number" value={voltage} onChange={(e) => setVoltage(Math.max(50, Number(e.target.value)))} className={inputCls} />
        </div>
        <div>
          <FieldLabel label="Diversity Factor" hint="≥ 1.0" />
          <input
            type="number"
            min="1"
            max="3"
            step="0.05"
            value={diversityFactor}
            onChange={(e) => setDiversityFactor(Math.max(1, Number(e.target.value)))}
            className={inputCls}
          />
        </div>
      </div>

      {/* Dynamic Load Schedule Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Connected Load Schedule</h3>
          <button
            onClick={addItem}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-blue-700 text-white rounded-lg hover:bg-blue-800 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Load
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[740px]">
            <thead className="bg-slate-50 dark:bg-slate-950 text-xs text-slate-500 dark:text-slate-400">
              <tr>
                <th className="text-left font-medium px-4 py-2.5">Description</th>
                <th className="text-left font-medium px-2 py-2.5 w-20">Qty</th>
                <th className="text-left font-medium px-2 py-2.5 w-24">Rating</th>
                <th className="text-left font-medium px-2 py-2.5 w-24">Unit</th>
                <th className="text-left font-medium px-2 py-2.5 w-24">DF (0–1)</th>
                <th className="text-left font-medium px-2 py-2.5 w-24">PF (0–1)</th>
                <th className="text-right font-medium px-4 py-2.5 w-16">Remove</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {items.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-2">
                    <input
                      type="text"
                      value={item.name}
                      onChange={(e) => updateItem(item.id, { name: e.target.value })}
                      className="w-full bg-transparent border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-blue-600"
                    />
                  </td>
                  <td className="px-2 py-2">
                    <input
                      type="number"
                      min="1"
                      value={item.qty}
                      onChange={(e) => updateItem(item.id, { qty: Math.max(0, Number(e.target.value)) })}
                      className="w-full bg-transparent border border-slate-200 dark:border-slate-700 rounded-md px-2 py-1.5 text-sm font-mono tabular-nums"
                    />
                  </td>
                  <td className="px-2 py-2">
                    <input
                      type="number"
                      min="0"
                      step="0.1"
                      value={item.rating}
                      onChange={(e) => updateItem(item.id, { rating: Math.max(0, Number(e.target.value)) })}
                      className="w-full bg-transparent border border-slate-200 dark:border-slate-700 rounded-md px-2 py-1.5 text-sm font-mono tabular-nums"
                    />
                  </td>
                  <td className="px-2 py-2">
                    <select
                      value={item.unit}
                      onChange={(e) => updateItem(item.id, { unit: e.target.value as LoadItem['unit'] })}
                      className={selectCls + ' py-1.5'}
                    >
                      <option value="W">W</option>
                      <option value="kW">kW</option>
                      <option value="HP">HP</option>
                      <option value="kVA">kVA</option>
                    </select>
                  </td>
                  <td className="px-2 py-2">
                    <input
                      type="number"
                      min="0.1"
                      max="1"
                      step="0.05"
                      value={item.demandFactor}
                      onChange={(e) => updateItem(item.id, { demandFactor: Number(e.target.value) })}
                      className="w-full bg-transparent border border-slate-200 dark:border-slate-700 rounded-md px-2 py-1.5 text-sm font-mono tabular-nums"
                    />
                  </td>
                  <td className="px-2 py-2">
                    <input
                      type="number"
                      min="0.2"
                      max="1"
                      step="0.01"
                      value={item.powerFactor}
                      onChange={(e) => updateItem(item.id, { powerFactor: Number(e.target.value) })}
                      className="w-full bg-transparent border border-slate-200 dark:border-slate-700 rounded-md px-2 py-1.5 text-sm font-mono tabular-nums"
                    />
                  </td>
                  <td className="px-4 py-2 text-right">
                    <button
                      onClick={() => removeItem(item.id)}
                      className="p-1.5 text-slate-400 hover:text-red-600 transition-colors"
                      aria-label="Remove load row"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </CalcShell>
  );
};
