import React, { useState } from 'react';
import { Lock, Search } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { FormulaCategory } from '../../types/electro';

const CATEGORY_LABELS: Record<'all' | FormulaCategory, string> = {
  all: 'All Formulas',
  fundamentals: 'Fundamentals',
  single_phase: 'Single Phase',
  three_phase: 'Three Phase',
  motor: 'Motor',
  cable: 'Cable & V-Drop',
  transformer: 'Transformer',
  power_factor: 'Power Factor',
  protection: 'Protection & Earth',
};

export const FormulaLibraryView: React.FC<{ onUpgrade: () => void }> = ({ onUpgrade }) => {
  const { formulas, isPremium } = useApp();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'all' | FormulaCategory>('all');

  const filtered = formulas.filter((f) => {
    const matchCat = category === 'all' || f.category === category;
    const q = search.trim().toLowerCase();
    const matchQ =
      !q ||
      f.title.toLowerCase().includes(q) ||
      f.equation.toLowerCase().includes(q) ||
      f.explanation.toLowerCase().includes(q) ||
      f.standardRef.toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <div className="text-xs text-slate-500 dark:text-slate-400">
          Verified Technical Reference · {formulas.length} Formulas
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Electrical Formula Library
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
          Symbolic equations, SI units, standard references, and worked examples used across Electro Calc Pro. Admins can add or update formulas directly from the Admin Panel.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search formula, symbol, or standard..."
            className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {(Object.keys(CATEGORY_LABELS) as Array<'all' | FormulaCategory>).map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors ${
              category === cat
                ? 'bg-slate-900 dark:bg-blue-700 text-white'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {CATEGORY_LABELS[cat]}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filtered.map((f) => {
          const locked = f.isPremium && !isPremium;
          return (
            <div
              key={f.formulaId}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {CATEGORY_LABELS[f.category]} · {f.standardRef}
                  </div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">{f.title}</h3>
                </div>
                {locked && (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400 shrink-0">
                    <Lock className="w-3.5 h-3.5" /> Pro
                  </span>
                )}
              </div>

              {locked ? (
                <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg p-4 flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Advanced technical formula &amp; worked example included in Premium.
                  </span>
                  <button
                    onClick={onUpgrade}
                    className="px-3 py-1.5 text-xs font-medium bg-blue-700 text-white rounded-lg hover:bg-blue-800 whitespace-nowrap"
                  >
                    Unlock
                  </button>
                </div>
              ) : (
                <>
                  <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-4 py-3 font-mono text-sm font-semibold text-blue-800 dark:text-blue-300 overflow-x-auto tabular-nums">
                    {f.equation}
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {f.explanation}
                  </p>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    <strong className="text-slate-700 dark:text-slate-300">Units:</strong> {f.units}
                  </div>
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    <strong className="text-slate-800 dark:text-slate-200">Worked Example:</strong> {f.example}
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
