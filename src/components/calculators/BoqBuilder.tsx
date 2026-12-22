import React, { useEffect, useMemo, useState } from 'react';
import {
  Copy,
  FileSpreadsheet,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  calculateVoltageDrop,
  findRecommendedCableSize,
  HP_TO_KW,
  round,
  selectNextStandardRating,
  SQRT3,
} from '../../engine/calculations';
import {
  STANDARD_MCB_RATINGS,
  STANDARD_MCCB_RATINGS,
} from '../../engine/standardsData';
import { useApp } from '../../context/AppContext';
import {
  ConductorMaterial,
  InsulationType,
  PhaseType,
} from '../../types/electro';
import { CalcShell, FieldLabel, inputCls, ResultMetric, selectCls } from '../CalcShell';

type FeederUnit = 'HP' | 'kW' | 'kVA';

interface BoqFeederRow {
  id: string;
  tag: string;
  name: string;
  phase: PhaseType;
  rating: number;
  unit: FeederUnit;
  powerFactor: number;
  efficiencyPct: number;
  lengthMeters: number;
  qty: number;
  cableRatePerMeter: number;
  switchgearUnitCost: number;
}

interface BoqProjectState {
  projectName: string;
  clientSite: string;
  systemPhase: PhaseType;
  voltage3P: number;
  voltage1P: number;
  material: ConductorMaterial;
  insulation: InsulationType;
  ambientTempC: number;
  diversityFactor: number;
  feeders: BoqFeederRow[];
}

const LS_BOQ_KEY = 'ecp_boq_project';

const DEFAULT_FEEDERS: BoqFeederRow[] = [
  {
    id: 'f1',
    tag: 'F-01',
    name: 'Fire / Process Pump Motor',
    phase: '3p',
    rating: 10,
    unit: 'HP',
    powerFactor: 0.85,
    efficiencyPct: 89,
    lengthMeters: 45,
    qty: 2,
    cableRatePerMeter: 320,
    switchgearUnitCost: 6800,
  },
  {
    id: 'f2',
    tag: 'F-02',
    name: 'Chiller VFD Panel',
    phase: '3p',
    rating: 25,
    unit: 'kW',
    powerFactor: 0.92,
    efficiencyPct: 95,
    lengthMeters: 30,
    qty: 1,
    cableRatePerMeter: 740,
    switchgearUnitCost: 14500,
  },
  {
    id: 'f3',
    tag: 'F-03',
    name: 'HVAC AHU Package Unit',
    phase: '3p',
    rating: 15,
    unit: 'kW',
    powerFactor: 0.88,
    efficiencyPct: 90,
    lengthMeters: 38,
    qty: 1,
    cableRatePerMeter: 460,
    switchgearUnitCost: 9200,
  },
  {
    id: 'f4',
    tag: 'F-04',
    name: 'Floor Lighting & Socket DB',
    phase: '1p',
    rating: 5,
    unit: 'kW',
    powerFactor: 0.95,
    efficiencyPct: 100,
    lengthMeters: 28,
    qty: 2,
    cableRatePerMeter: 185,
    switchgearUnitCost: 3400,
  },
];

const DEFAULT_PROJECT: BoqProjectState = {
  projectName: 'Factory LT Main Panel Schedule',
  clientSite: 'Industrial Unit — Block A',
  systemPhase: '3p',
  voltage3P: 415,
  voltage1P: 230,
  material: 'copper',
  insulation: 'xlpe',
  ambientTempC: 40,
  diversityFactor: 1.15,
  feeders: DEFAULT_FEEDERS,
};

const FEEDER_TEMPLATES: { label: string; row: Omit<BoqFeederRow, 'id' | 'tag'> }[] = [
  {
    label: '10 HP Motor',
    row: {
      name: '10 HP Induction Motor',
      phase: '3p',
      rating: 10,
      unit: 'HP',
      powerFactor: 0.85,
      efficiencyPct: 89,
      lengthMeters: 40,
      qty: 1,
      cableRatePerMeter: 320,
      switchgearUnitCost: 6800,
    },
  },
  {
    label: '25 kW VFD',
    row: {
      name: '25 kW VFD Drive Feeder',
      phase: '3p',
      rating: 25,
      unit: 'kW',
      powerFactor: 0.92,
      efficiencyPct: 95,
      lengthMeters: 30,
      qty: 1,
      cableRatePerMeter: 740,
      switchgearUnitCost: 14500,
    },
  },
  {
    label: '15 kW HVAC',
    row: {
      name: '15 kW HVAC Unit',
      phase: '3p',
      rating: 15,
      unit: 'kW',
      powerFactor: 0.88,
      efficiencyPct: 90,
      lengthMeters: 35,
      qty: 1,
      cableRatePerMeter: 460,
      switchgearUnitCost: 9200,
    },
  },
  {
    label: '5 kW Lighting DB',
    row: {
      name: '5 kW Lighting DB',
      phase: '1p',
      rating: 5,
      unit: 'kW',
      powerFactor: 0.95,
      efficiencyPct: 100,
      lengthMeters: 25,
      qty: 1,
      cableRatePerMeter: 185,
      switchgearUnitCost: 3400,
    },
  },
  {
    label: '10 kW Solar Incomer',
    row: {
      name: '10 kW Solar Grid-Tie Incomer',
      phase: '3p',
      rating: 10,
      unit: 'kW',
      powerFactor: 0.99,
      efficiencyPct: 97,
      lengthMeters: 35,
      qty: 1,
      cableRatePerMeter: 290,
      switchgearUnitCost: 8500,
    },
  },
  {
    label: 'Custom',
    row: {
      name: 'Custom Feeder',
      phase: '3p',
      rating: 5,
      unit: 'kW',
      powerFactor: 0.85,
      efficiencyPct: 92,
      lengthMeters: 20,
      qty: 1,
      cableRatePerMeter: 240,
      switchgearUnitCost: 4200,
    },
  },
];

function csvCell(val: string | number): string {
  const s = String(val ?? '');
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function loadSavedProject(): BoqProjectState {
  try {
    const raw = localStorage.getItem(LS_BOQ_KEY);
    if (!raw) return DEFAULT_PROJECT;
    const parsed = JSON.parse(raw) as Partial<BoqProjectState>;
    if (!Array.isArray(parsed.feeders) || parsed.feeders.length === 0) return DEFAULT_PROJECT;
    return {
      ...DEFAULT_PROJECT,
      ...parsed,
    };
  } catch {
    return DEFAULT_PROJECT;
  }
}

export const BoqBuilder: React.FC<{ onUpgrade: () => void }> = ({ onUpgrade }) => {
  const { standards, showToast } = useApp();
  const [project, setProject] = useState<BoqProjectState>(() => loadSavedProject());

  useEffect(() => {
    try {
      localStorage.setItem(LS_BOQ_KEY, JSON.stringify(project));
    } catch {
      // ignore storage quota errors
    }
  }, [project]);

  const computed = useMemo(() => {
    const allBreakers = Array.from(new Set([...STANDARD_MCB_RATINGS, ...STANDARD_MCCB_RATINGS])).sort((a, b) => a - b);

    const rows = project.feeders.map((f) => {
      const qty = Math.max(1, Math.round(f.qty || 1));
      const pf = Math.max(0.2, Math.min(1, f.powerFactor || 0.85));
      const eff = Math.max(0.3, Math.min(1, (f.efficiencyPct || 100) / 100));
      const v = f.phase === '3p' ? Math.max(50, project.voltage3P || 415) : Math.max(50, project.voltage1P || 230);
      const mult = f.phase === '3p' ? SQRT3 : 1;
      const ratingVal = Math.max(0.1, f.rating || 0.1);

      let inputKwSingle = 0;
      let inputKvaSingle = 0;
      if (f.unit === 'HP') {
        inputKwSingle = (ratingVal * HP_TO_KW) / eff;
        inputKvaSingle = inputKwSingle / pf;
      } else if (f.unit === 'kW') {
        inputKwSingle = ratingVal / eff;
        inputKvaSingle = inputKwSingle / pf;
      } else {
        inputKvaSingle = ratingVal;
        inputKwSingle = inputKvaSingle * pf;
      }

      const flcA = (inputKvaSingle * 1000) / (mult * v);
      const designCurrentA = flcA * 1.25;
      const cores = f.phase === '3p' ? '4c' : '2c';
      const maxVdLimit = Math.min(standards.maxVoltageDropPowerPct || 5, 5);

      const cableRec = findRecommendedCableSize(
        project.material,
        designCurrentA,
        project.insulation,
        'air_tray',
        cores,
        project.ambientTempC,
        1,
        1.5,
        standards,
        maxVdLimit,
        Math.max(1, f.lengthMeters || 1),
        v,
        f.phase,
        pf
      );

      const vd = calculateVoltageDrop({
        material: project.material,
        size: cableRec.size,
        lengthMeters: Math.max(0, f.lengthMeters || 0),
        currentAmps: flcA / Math.max(1, cableRec.runsNeeded),
        voltage: v,
        phase: f.phase,
        powerFactor: pf,
        insulation: project.insulation,
      });

      const breakerA = selectNextStandardRating(allBreakers, Math.ceil(designCurrentA));
      const breakerType = breakerA <= 63 && f.unit !== 'HP' ? 'MCB' : 'MCCB';
      const totalCableLengthM = Math.max(0, f.lengthMeters || 0) * cableRec.runsNeeded * qty;
      const cableCost = totalCableLengthM * Math.max(0, f.cableRatePerMeter || 0);
      const switchgearCost = qty * Math.max(0, f.switchgearUnitCost || 0);
      const lineTotal = cableCost + switchgearCost;

      return {
        ...f,
        qty,
        voltage: v,
        inputKwTotal: round(inputKwSingle * qty, 2),
        inputKvaTotal: round(inputKvaSingle * qty, 2),
        flcA: round(flcA, 2),
        cableSizeMm2: cableRec.size,
        runsNeeded: cableRec.runsNeeded,
        cableLabel: cableRec.runsNeeded > 1 ? `${cableRec.runsNeeded}R × ${cableRec.size} mm²` : `${cableRec.size} mm²`,
        vdVolts: vd.dropVolts,
        vdPct: vd.dropPct,
        vdPass: vd.dropPct <= maxVdLimit,
        breakerA,
        breakerLabel: `${breakerType} ${breakerA} A`,
        totalCableLengthM: round(totalCableLengthM, 1),
        cableCost: round(cableCost, 0),
        switchgearCost: round(switchgearCost, 0),
        lineTotal: round(lineTotal, 0),
      };
    });

    const connectedKw = rows.reduce((sum, r) => sum + r.inputKwTotal, 0);
    const connectedKva = rows.reduce((sum, r) => sum + r.inputKvaTotal, 0);
    const div = Math.max(1, project.diversityFactor || 1);
    const maxDemandKw = connectedKw / div;
    const maxDemandKva = connectedKva / div;
    const sysV = project.systemPhase === '3p' ? Math.max(50, project.voltage3P || 415) : Math.max(50, project.voltage1P || 230);
    const incomerCurrentA = (maxDemandKva * 1000) / ((project.systemPhase === '3p' ? SQRT3 : 1) * sysV);
    const mainIncomerA = selectNextStandardRating(STANDARD_MCCB_RATINGS, Math.ceil(incomerCurrentA * 1.15));
    const totalCableMeters = rows.reduce((sum, r) => sum + r.totalCableLengthM, 0);
    const totalCableCost = rows.reduce((sum, r) => sum + r.cableCost, 0);
    const totalSwitchgearCost = rows.reduce((sum, r) => sum + r.switchgearCost, 0);
    const grandTotalCost = totalCableCost + totalSwitchgearCost;

    return {
      rows,
      connectedKw: round(connectedKw, 2),
      connectedKva: round(connectedKva, 2),
      maxDemandKw: round(maxDemandKw, 2),
      maxDemandKva: round(maxDemandKva, 2),
      incomerCurrentA: round(incomerCurrentA, 1),
      mainIncomerA,
      totalCableMeters: round(totalCableMeters, 1),
      totalCableCost: round(totalCableCost, 0),
      totalSwitchgearCost: round(totalSwitchgearCost, 0),
      grandTotalCost: round(grandTotalCost, 0),
    };
  }, [project, standards]);

  const updateProject = (patch: Partial<BoqProjectState>) => {
    setProject((prev) => ({ ...prev, ...patch }));
  };

  const updateFeeder = (id: string, patch: Partial<BoqFeederRow>) => {
    setProject((prev) => ({
      ...prev,
      feeders: prev.feeders.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    }));
  };

  const addFeederFromTemplate = (template: Omit<BoqFeederRow, 'id' | 'tag'>) => {
    setProject((prev) => {
      const nextNum = prev.feeders.length + 1;
      const newRow: BoqFeederRow = {
        ...template,
        id: `f_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        tag: `F-${String(nextNum).padStart(2, '0')}`,
      };
      return { ...prev, feeders: [...prev.feeders, newRow] };
    });
    showToast(`Added ${template.name}`);
  };

  const duplicateFeeder = (row: BoqFeederRow) => {
    setProject((prev) => {
      const nextNum = prev.feeders.length + 1;
      const copy: BoqFeederRow = {
        ...row,
        id: `f_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        tag: `F-${String(nextNum).padStart(2, '0')}`,
        name: `${row.name} (Copy)`,
      };
      return { ...prev, feeders: [...prev.feeders, copy] };
    });
  };

  const removeFeeder = (id: string) => {
    setProject((prev) => ({
      ...prev,
      feeders: prev.feeders.length > 1 ? prev.feeders.filter((f) => f.id !== id) : prev.feeders,
    }));
  };

  const resetProject = () => {
    setProject(DEFAULT_PROJECT);
    showToast('BOQ schedule reset to sample project');
  };

  const handleExportCsv = () => {
    const headers = [
      'Tag',
      'Feeder Name',
      'Phase',
      'Qty',
      'Rating',
      'Unit',
      'PF',
      'Eff (%)',
      'Length (m)',
      'FLC / Feeder (A)',
      'Cable Size',
      'V-Drop (V)',
      'V-Drop (%)',
      'Breaker',
      'Total Cable (m)',
      'Cable Rate (INR/m)',
      'Cable Cost (INR)',
      'Switchgear Cost (INR)',
      'Line Subtotal (INR)',
    ];

    const lines = [
      [csvCell(`Project: ${project.projectName}`), csvCell(`Client/Site: ${project.clientSite}`), csvCell(`Conductor: ${project.material.toUpperCase()} ${project.insulation.toUpperCase()}`), csvCell(`Ambient: ${project.ambientTempC}C`), csvCell(`Diversity: ${project.diversityFactor}`)].join(','),
      '',
      headers.map(csvCell).join(','),
      ...computed.rows.map((r) =>
        [
          r.tag,
          r.name,
          r.phase === '3p' ? '3-Phase' : '1-Phase',
          r.qty,
          r.rating,
          r.unit,
          r.powerFactor,
          r.efficiencyPct,
          r.lengthMeters,
          r.flcA,
          r.cableLabel,
          r.vdVolts,
          r.vdPct,
          r.breakerLabel,
          r.totalCableLengthM,
          r.cableRatePerMeter,
          r.cableCost,
          r.switchgearCost,
          r.lineTotal,
        ]
          .map(csvCell)
          .join(',')
      ),
      '',
      ['', 'PROJECT SUMMARY', '', '', '', '', '', '', '', '', '', '', '', `Main MCCB ${computed.mainIncomerA} A`, computed.totalCableMeters, '', computed.totalCableCost, computed.totalSwitchgearCost, computed.grandTotalCost]
        .map(csvCell)
        .join(','),
    ];

    const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const slug = (project.projectName || 'boq-schedule').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48);
    a.download = `${slug}-boq.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('BOQ CSV exported');
  };

  const formatInr = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;

  return (
    <CalcShell
      calculatorId="boq-builder"
      title="Project BOQ & Multi-Feeder Schedule Builder"
      subtitle="Combine motors, VFDs, HVAC, lighting, and solar feeders into one schedule with automatic FLC, cable sizing, voltage drop, breaker rating, material cost estimate (₹), and CSV export."
      standardRef="IS 732 / IS 3961 / IEC 60364"
      onUpgradeClick={onUpgrade}
      rawInputs={{
        projectName: project.projectName,
        material: project.material,
        insulation: project.insulation,
        ambientTempC: project.ambientTempC,
        diversityFactor: project.diversityFactor,
        feederCount: project.feeders.length,
      }}
      rawResults={{
        connectedKw: computed.connectedKw,
        maxDemandKva: computed.maxDemandKva,
        incomerCurrentA: computed.incomerCurrentA,
        mainIncomerA: computed.mainIncomerA,
        grandTotalCost: computed.grandTotalCost,
      }}
      report={{
        calculatorTitle: `Project BOQ: ${project.projectName || 'Feeder Schedule'}`,
        standardRef: 'IS 732 / IS 3961 / IEC 60364',
        summary: `${project.feeders.length} Feeders · Demand ${computed.maxDemandKva} kVA · Main MCCB ${computed.mainIncomerA} A · Est. Cost ${formatInr(computed.grandTotalCost)}`,
        inputs: [
          { label: 'Project / Client', value: `${project.projectName} (${project.clientSite})` },
          { label: 'Cable Spec', value: `${project.material.toUpperCase()} ${project.insulation.toUpperCase()} @ ${project.ambientTempC}°C` },
          { label: 'Supply System', value: `${project.systemPhase === '3p' ? `3φ ${project.voltage3P}V` : `1φ ${project.voltage1P}V`} · Diversity ${project.diversityFactor}` },
          ...computed.rows.map((r) => ({
            label: `${r.tag} ${r.name} (×${r.qty})`,
            value: `${r.rating} ${r.unit} · ${r.flcA} A · ${r.cableLabel} · ${r.breakerLabel} · ${formatInr(r.lineTotal)}`,
          })),
        ],
        results: [
          { label: 'Total Connected Load', value: `${computed.connectedKw} kW / ${computed.connectedKva} kVA` },
          { label: 'Diversified Max Demand', value: `${computed.maxDemandKw} kW / ${computed.maxDemandKva} kVA`, highlight: true },
          { label: 'Est. Main Incomer Current', value: String(computed.incomerCurrentA), unit: 'A', highlight: true },
          { label: 'Recommended Main Breaker', value: `MCCB ${computed.mainIncomerA} A`, highlight: true },
          { label: 'Total Cable Length', value: String(computed.totalCableMeters), unit: 'm' },
          { label: 'Estimated BOQ Cost', value: formatInr(computed.grandTotalCost), highlight: true },
        ],
        formula: 'I_flc = (S_in × 1000) / (√3 × V),  I_design = 1.25 × I_flc,  I_incomer = ΣS / (DF × √3 × V)',
        substitutedFormula: `Main Incomer = (${computed.maxDemandKva} × 1000) / (${project.systemPhase === '3p' ? '1.732 × ' + project.voltage3P : project.voltage1P}) = ${computed.incomerCurrentA} A`,
        assumptions: [
          'Feeder cables sized for 1.25 × FLC continuous duty on perforated cable tray in air, verified against 5% max voltage drop.',
          'Material rates (₹/m cable & switchgear cost) are editable estimates and exclude GST, erection labour, cable trays, and lugs.',
        ],
        safetyNotes: [
          'Confirm grouping derating factors when multiple power feeders run in parallel on the same cable tray.',
          'Verify prospective short-circuit current (Icu) and earth-fault loop impedance before issuing purchase orders.',
        ],
      }}
    >
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <ResultMetric label="Connected Load" value={computed.connectedKw} unit="kW" sub={`${computed.connectedKva} kVA total`} />
        <ResultMetric label="Max Demand" value={computed.maxDemandKw} unit="kW" sub={`${computed.maxDemandKva} kVA (÷${project.diversityFactor})`} />
        <ResultMetric label="Main Incomer" value={computed.incomerCurrentA} unit="A" sub={`MCCB ${computed.mainIncomerA} A rec.`} primary />
        <ResultMetric label="Total Cable" value={computed.totalCableMeters} unit="m" sub={formatInr(computed.totalCableCost)} />
        <ResultMetric label="Est. BOQ Cost" value={formatInr(computed.grandTotalCost)} sub={`Incl. ${formatInr(computed.totalSwitchgearCost)} switchgear`} primary />
      </div>

      {/* Project Header Settings */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Project Parameters</h3>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl transition-colors"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Export BOQ CSV
            </button>
            <button
              type="button"
              onClick={resetProject}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="lg:col-span-2">
            <FieldLabel label="Project Name" />
            <input
              type="text"
              value={project.projectName}
              onChange={(e) => updateProject({ projectName: e.target.value })}
              className={inputCls + ' font-sans text-sm'}
            />
          </div>
          <div className="lg:col-span-2">
            <FieldLabel label="Client / Site" />
            <input
              type="text"
              value={project.clientSite}
              onChange={(e) => updateProject({ clientSite: e.target.value })}
              className={inputCls + ' font-sans text-sm'}
            />
          </div>
          <div>
            <FieldLabel label="System Voltage" />
            <select
              value={project.systemPhase}
              onChange={(e) => updateProject({ systemPhase: e.target.value as PhaseType })}
              className={selectCls}
            >
              <option value="3p">3φ ({project.voltage3P}V)</option>
              <option value="1p">1φ ({project.voltage1P}V)</option>
            </select>
          </div>
          <div>
            <FieldLabel label="Diversity Factor" hint="≥1.0" />
            <input
              type="number"
              min="1"
              max="3"
              step="0.05"
              value={project.diversityFactor}
              onChange={(e) => updateProject({ diversityFactor: Math.max(1, Number(e.target.value) || 1) })}
              className={inputCls}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
          <div>
            <FieldLabel label="Cable Conductor" />
            <select
              value={project.material}
              onChange={(e) => updateProject({ material: e.target.value as ConductorMaterial })}
              className={selectCls}
            >
              <option value="copper">Copper (Cu)</option>
              <option value="aluminium">Aluminium (Al)</option>
            </select>
          </div>
          <div>
            <FieldLabel label="Insulation" />
            <select
              value={project.insulation}
              onChange={(e) => updateProject({ insulation: e.target.value as InsulationType })}
              className={selectCls}
            >
              <option value="xlpe">XLPE (90°C)</option>
              <option value="pvc">PVC (70°C)</option>
            </select>
          </div>
          <div>
            <FieldLabel label="Ambient Temp (°C)" />
            <input
              type="number"
              min="15"
              max="65"
              value={project.ambientTempC}
              onChange={(e) => updateProject({ ambientTempC: Math.min(65, Math.max(15, Number(e.target.value) || 40)) })}
              className={inputCls}
            />
          </div>
          <div>
            <FieldLabel label="3φ Voltage (V)" />
            <input
              type="number"
              min="200"
              max="690"
              value={project.voltage3P}
              onChange={(e) => updateProject({ voltage3P: Math.max(200, Number(e.target.value) || 415) })}
              className={inputCls}
            />
          </div>
        </div>
      </div>

      {/* Quick Feeder Templates */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 shrink-0">
          Quick Add Feeder:
        </span>
        <div className="flex flex-wrap gap-2">
          {FEEDER_TEMPLATES.map((tpl) => (
            <button
              key={tpl.label}
              type="button"
              onClick={() => addFeederFromTemplate(tpl.row)}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-800/70 rounded-xl hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              {tpl.label}
            </button>
          ))}
        </div>
      </div>

      {/* Multi-Feeder Schedule Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Feeder Schedule &amp; Material Costing ({computed.rows.length} Feeders)
          </h3>
          <span className="text-[11px] text-slate-500">Auto-saved locally</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs min-w-[1160px]">
            <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500 dark:text-slate-400">
              <tr>
                <th className="text-left font-medium px-3 py-2.5 w-20">Tag</th>
                <th className="text-left font-medium px-2 py-2.5 min-w-[170px]">Feeder Name</th>
                <th className="text-left font-medium px-2 py-2.5 w-20">Phase</th>
                <th className="text-left font-medium px-2 py-2.5 w-20">Rating</th>
                <th className="text-left font-medium px-2 py-2.5 w-20">Unit</th>
                <th className="text-left font-medium px-2 py-2.5 w-16">Qty</th>
                <th className="text-left font-medium px-2 py-2.5 w-16">PF</th>
                <th className="text-left font-medium px-2 py-2.5 w-16">Eff%</th>
                <th className="text-left font-medium px-2 py-2.5 w-20">Len (m)</th>
                <th className="text-left font-medium px-2 py-2.5 w-24">Rate ₹/m</th>
                <th className="text-left font-medium px-2 py-2.5 w-24">Swgr ₹</th>
                <th className="text-right font-medium px-2 py-2.5 bg-blue-50/50 dark:bg-blue-950/30">FLC</th>
                <th className="text-left font-medium px-2 py-2.5 bg-blue-50/50 dark:bg-blue-950/30">Cable</th>
                <th className="text-right font-medium px-2 py-2.5 bg-blue-50/50 dark:bg-blue-950/30">V-Drop</th>
                <th className="text-left font-medium px-2 py-2.5 bg-blue-50/50 dark:bg-blue-950/30">Breaker</th>
                <th className="text-right font-medium px-2 py-2.5 bg-emerald-50/60 dark:bg-emerald-950/30">Subtotal</th>
                <th className="text-right font-medium px-3 py-2.5 w-20">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {computed.rows.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/35">
                  <td className="px-3 py-2">
                    <input
                      type="text"
                      value={r.tag}
                      onChange={(e) => updateFeeder(r.id, { tag: e.target.value.slice(0, 12) })}
                      className="w-full bg-transparent border border-slate-200 dark:border-slate-700 rounded-md px-2 py-1 font-mono"
                    />
                  </td>
                  <td className="px-2 py-2">
                    <input
                      type="text"
                      value={r.name}
                      onChange={(e) => updateFeeder(r.id, { name: e.target.value })}
                      className="w-full bg-transparent border border-slate-200 dark:border-slate-700 rounded-md px-2 py-1"
                    />
                  </td>
                  <td className="px-2 py-2">
                    <select
                      value={r.phase}
                      onChange={(e) => updateFeeder(r.id, { phase: e.target.value as PhaseType })}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-md px-1.5 py-1"
                    >
                      <option value="3p">3φ</option>
                      <option value="1p">1φ</option>
                    </select>
                  </td>
                  <td className="px-2 py-2">
                    <input
                      type="number"
                      min="0.1"
                      step="0.5"
                      value={r.rating}
                      onChange={(e) => updateFeeder(r.id, { rating: Math.max(0.1, Number(e.target.value) || 0.1) })}
                      className="w-full bg-transparent border border-slate-200 dark:border-slate-700 rounded-md px-2 py-1 font-mono tabular-nums"
                    />
                  </td>
                  <td className="px-2 py-2">
                    <select
                      value={r.unit}
                      onChange={(e) => updateFeeder(r.id, { unit: e.target.value as FeederUnit })}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-md px-1.5 py-1"
                    >
                      <option value="HP">HP</option>
                      <option value="kW">kW</option>
                      <option value="kVA">kVA</option>
                    </select>
                  </td>
                  <td className="px-2 py-2">
                    <input
                      type="number"
                      min="1"
                      value={r.qty}
                      onChange={(e) => updateFeeder(r.id, { qty: Math.max(1, Number(e.target.value) || 1) })}
                      className="w-full bg-transparent border border-slate-200 dark:border-slate-700 rounded-md px-2 py-1 font-mono tabular-nums"
                    />
                  </td>
                  <td className="px-2 py-2">
                    <input
                      type="number"
                      min="0.2"
                      max="1"
                      step="0.01"
                      value={r.powerFactor}
                      onChange={(e) => updateFeeder(r.id, { powerFactor: Number(e.target.value) })}
                      className="w-full bg-transparent border border-slate-200 dark:border-slate-700 rounded-md px-1.5 py-1 font-mono tabular-nums"
                    />
                  </td>
                  <td className="px-2 py-2">
                    <input
                      type="number"
                      min="30"
                      max="100"
                      value={r.efficiencyPct}
                      onChange={(e) => updateFeeder(r.id, { efficiencyPct: Number(e.target.value) })}
                      className="w-full bg-transparent border border-slate-200 dark:border-slate-700 rounded-md px-1.5 py-1 font-mono tabular-nums"
                    />
                  </td>
                  <td className="px-2 py-2">
                    <input
                      type="number"
                      min="1"
                      value={r.lengthMeters}
                      onChange={(e) => updateFeeder(r.id, { lengthMeters: Math.max(0, Number(e.target.value) || 0) })}
                      className="w-full bg-transparent border border-slate-200 dark:border-slate-700 rounded-md px-2 py-1 font-mono tabular-nums"
                    />
                  </td>
                  <td className="px-2 py-2">
                    <input
                      type="number"
                      min="0"
                      value={r.cableRatePerMeter}
                      onChange={(e) => updateFeeder(r.id, { cableRatePerMeter: Math.max(0, Number(e.target.value) || 0) })}
                      className="w-full bg-transparent border border-slate-200 dark:border-slate-700 rounded-md px-2 py-1 font-mono tabular-nums"
                    />
                  </td>
                  <td className="px-2 py-2">
                    <input
                      type="number"
                      min="0"
                      value={r.switchgearUnitCost}
                      onChange={(e) => updateFeeder(r.id, { switchgearUnitCost: Math.max(0, Number(e.target.value) || 0) })}
                      className="w-full bg-transparent border border-slate-200 dark:border-slate-700 rounded-md px-2 py-1 font-mono tabular-nums"
                    />
                  </td>
                  <td className="px-2 py-2 text-right font-mono font-semibold text-blue-700 dark:text-blue-300 bg-blue-50/30 dark:bg-blue-950/20 tabular-nums whitespace-nowrap">
                    {r.flcA} A
                  </td>
                  <td className="px-2 py-2 font-mono font-semibold text-slate-900 dark:text-white bg-blue-50/30 dark:bg-blue-950/20 whitespace-nowrap">
                    {r.cableLabel}
                  </td>
                  <td
                    className={`px-2 py-2 text-right font-mono tabular-nums bg-blue-50/30 dark:bg-blue-950/20 whitespace-nowrap ${
                      r.vdPass ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400 font-semibold'
                    }`}
                  >
                    {r.vdPct}%
                  </td>
                  <td className="px-2 py-2 font-mono text-slate-700 dark:text-slate-300 bg-blue-50/30 dark:bg-blue-950/20 whitespace-nowrap">
                    {r.breakerLabel}
                  </td>
                  <td className="px-2 py-2 text-right font-mono font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50/40 dark:bg-emerald-950/20 tabular-nums whitespace-nowrap">
                    {formatInr(r.lineTotal)}
                  </td>
                  <td className="px-3 py-2 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => duplicateFeeder(r)}
                      className="p-1 text-slate-400 hover:text-blue-600 mr-1"
                      title="Duplicate feeder"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeFeeder(r.id)}
                      className="p-1 text-slate-400 hover:text-red-600"
                      title="Remove feeder"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-50 dark:bg-slate-950 font-semibold border-t border-slate-200 dark:border-slate-800">
              <tr>
                <td colSpan={11} className="px-4 py-3 text-slate-700 dark:text-slate-300">
                  Total Project Estimate · {computed.totalCableMeters} m total cable run · Main Incomer: MCCB {computed.mainIncomerA} A
                </td>
                <td colSpan={4} className="px-2 py-3 text-right font-mono text-slate-600 dark:text-slate-400 tabular-nums">
                  Cable {formatInr(computed.totalCableCost)} + Swgr {formatInr(computed.totalSwitchgearCost)}
                </td>
                <td className="px-2 py-3 text-right font-mono text-sm font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                  {formatInr(computed.grandTotalCost)}
                </td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </CalcShell>
  );
};
