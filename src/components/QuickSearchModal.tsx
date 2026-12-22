import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowRight,
  BookOpen,
  Bookmark,
  Cable,
  Columns3,
  Cpu,
  Gauge,
  Layers,
  Search,
  SlidersHorizontal,
  SunMedium,
  TableProperties,
  TrendingDown,
  Waves,
  X,
  Zap,
} from 'lucide-react';
import { NavSectionId } from '../types/electro';
import { UTILITY_TOOLS } from './calculators/UtilityToolsHub';
import { useApp } from '../context/AppContext';

interface QuickSearchEntry {
  id: string;
  title: string;
  subtitle: string;
  category: 'Core Calculator' | 'Utility Tool' | 'Formula Library';
  section: NavSectionId;
  utilityId?: string;
  icon: React.FC<{ className?: string }>;
}

const CORE_SEARCH_ITEMS: QuickSearchEntry[] = [
  { id: 'boq-builder', title: 'BOQ & Feeder Builder', subtitle: 'Multi-feeder schedule, cable, breaker & ₹ cost export', category: 'Core Calculator', section: 'boq-builder', icon: TableProperties },
  { id: 'motor', title: 'Motor Calculator', subtitle: 'HP & kW to FLC, starting current, OLR & cable guide', category: 'Core Calculator', section: 'motor', icon: Cpu },
  { id: 'aluminium-cable', title: 'Aluminium Cable', subtitle: '1.5–400 mm² derated ampacity (IS 3961 / IS 7098)', category: 'Core Calculator', section: 'aluminium-cable', icon: Cable },
  { id: 'copper-cable', title: 'Copper Cable', subtitle: 'Copper ampacity, Cu vs Al compare & size finder', category: 'Core Calculator', section: 'copper-cable', icon: Cable },
  { id: 'power', title: 'Power Calculator', subtitle: '1φ & 3φ kW, kVA, kVAR, voltage & current', category: 'Core Calculator', section: 'power', icon: Zap },
  { id: 'power-factor', title: 'Power Factor', subtitle: 'PF correction & capacitor bank kVAR sizing', category: 'Core Calculator', section: 'power-factor', icon: Activity },
  { id: 'load', title: 'Load Calculator', subtitle: 'Connected load, demand & diversity schedule', category: 'Core Calculator', section: 'load', icon: Layers },
  { id: 'transformer', title: 'Transformer', subtitle: '10–2500 kVA HV/LV currents, loading % & Isc', category: 'Core Calculator', section: 'transformer', icon: Gauge },
  { id: 'voltage-drop', title: 'Voltage Drop', subtitle: 'Phasor drop (V & %) with 3% / 5% limit check', category: 'Core Calculator', section: 'voltage-drop', icon: TrendingDown },
  { id: 'busbar', title: 'Busbar Calculator', subtitle: 'DIN 43671 Cu & Al busbar sizing & short-circuit', category: 'Core Calculator', section: 'busbar', icon: Columns3 },
  { id: 'harmonics', title: 'THD & Harmonics', subtitle: 'IEEE 519 THDi/TDD, K-factor & filter sizing', category: 'Core Calculator', section: 'harmonics', icon: Waves },
  { id: 'solar', title: 'Solar PV & Battery', subtitle: 'IEC 62548 array, inverter, LiFePO₄ backup & ROI', category: 'Core Calculator', section: 'solar', icon: SunMedium },
  { id: 'saved', title: 'Saved Calculations', subtitle: 'View saved logs, project notes & export PDF', category: 'Core Calculator', section: 'saved', icon: Bookmark },
  { id: 'formulas-page', title: 'Formula Library', subtitle: 'Browse all equations, symbols & worked examples', category: 'Formula Library', section: 'formulas', icon: BookOpen },
];

interface QuickSearchModalProps {
  open: boolean;
  onClose: () => void;
  onSelect: (section: NavSectionId, utilityId?: string | null) => void;
}

export const QuickSearchModal: React.FC<QuickSearchModalProps> = ({
  open,
  onClose,
  onSelect,
}) => {
  const { formulas } = useApp();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  const allEntries = useMemo<QuickSearchEntry[]>(() => {
    const utilityEntries: QuickSearchEntry[] = UTILITY_TOOLS.map((u) => ({
      id: `util_${u.id}`,
      title: u.title,
      subtitle: `${u.category} · ${u.standard}`,
      category: 'Utility Tool',
      section: 'utilities',
      utilityId: u.id,
      icon: SlidersHorizontal,
    }));
    const formulaEntries: QuickSearchEntry[] = formulas.map((f) => ({
      id: `form_${f.formulaId}`,
      title: f.title,
      subtitle: `${f.equation} · ${f.standardRef}`,
      category: 'Formula Library',
      section: 'formulas',
      icon: BookOpen,
    }));
    return [...CORE_SEARCH_ITEMS, ...utilityEntries, ...formulaEntries];
  }, [formulas]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return CORE_SEARCH_ITEMS;
    return allEntries
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
      )
      .slice(0, 18);
  }, [allEntries, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!open) return null;

  const choose = (entry: QuickSearchEntry) => {
    onSelect(entry.section, entry.utilityId);
    onClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (results.length ? (prev + 1) % results.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (results.length ? (prev - 1 + results.length) % results.length : 0));
    } else if (e.key === 'Enter' && results[activeIndex]) {
      e.preventDefault();
      choose(results[activeIndex]);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-start justify-center p-4 pt-16 sm:pt-24"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Quick search calculators and tools"
    >
      <div
        className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <Search className="w-4.5 h-4.5 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search calculators, BOQ, formulas, IS/IEC standards..."
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-lg"
            aria-label="Close search"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
          {results.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No tools or formulas match “{query}”.
            </div>
          ) : (
            results.map((item, idx) => {
              const Icon = item.icon;
              const active = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => choose(item)}
                  className={`w-full px-4 py-3 flex items-center justify-between gap-3 text-left transition-colors ${
                    active ? 'bg-blue-50 dark:bg-blue-950/50' : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-blue-700 dark:text-blue-300 flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {item.title}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {item.subtitle}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] font-medium text-slate-400 hidden sm:inline">
                      {item.category}
                    </span>
                    <ArrowRight className={`w-3.5 h-3.5 ${active ? 'text-blue-600' : 'text-slate-300 dark:text-slate-700'}`} />
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-2 bg-slate-50 dark:bg-slate-950 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
          <span>↑↓ Navigate · Enter to open</span>
          <span>Esc to close</span>
        </div>
      </div>
    </div>
  );
};
