import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Bookmark,
  Cable,
  Columns3,
  Cpu,
  Gauge,
  Layers,
  Lock,
  Search,
  Shield,
  SlidersHorizontal,
  Star,
  SunMedium,
  TableProperties,
  TrendingDown,
  Waves,
  Zap,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { t } from '../../i18n/translations';
import { NavSectionId } from '../../types/electro';
import { UTILITY_TOOLS } from '../calculators/UtilityToolsHub';

interface HomeDashboardProps {
  onNavigate: (section: NavSectionId, utilityId?: string | null) => void;
}

type FilterGroup = 'all' | 'power' | 'cables' | 'solar' | 'reference';

interface HomeTile {
  id: string;
  titleKey: string;
  section: NavSectionId;
  utilityId?: string;
  std: string;
  desc: string;
  icon: React.FC<{ className?: string }>;
  group: Exclude<FilterGroup, 'all'>;
  accent: 'blue' | 'amber' | 'emerald' | 'indigo' | 'slate';
  isPremium?: boolean;
}

const ACCENT_STYLES: Record<HomeTile['accent'], string> = {
  blue: 'bg-blue-600/10 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300 ring-1 ring-blue-600/15 dark:ring-blue-400/20',
  amber: 'bg-amber-500/12 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300 ring-1 ring-amber-600/15 dark:ring-amber-400/20',
  emerald: 'bg-emerald-600/10 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300 ring-1 ring-emerald-600/15 dark:ring-emerald-400/20',
  indigo: 'bg-indigo-600/10 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300 ring-1 ring-indigo-600/15 dark:ring-indigo-400/20',
  slate: 'bg-slate-600/10 text-slate-700 dark:bg-slate-500/15 dark:text-slate-300 ring-1 ring-slate-600/15 dark:ring-slate-400/20',
};

const HOME_TILES: HomeTile[] = [
  { id: 'motor', titleKey: 'motor', section: 'motor', std: 'IS 12615 / IEC 60034', desc: 'HP & kW to FLC, starting current, OLR & cable guide', icon: Cpu, group: 'power', accent: 'blue' },
  { id: 'aluminium-cable', titleKey: 'aluminiumCable', section: 'aluminium-cable', std: 'IS 3961 / IS 7098', desc: '1.5–400 mm² derated ampacity, kW & V-drop', icon: Cable, group: 'cables', accent: 'amber' },
  { id: 'copper-cable', titleKey: 'copperCable', section: 'copper-cable', std: 'IS 3961 / IEC 60364', desc: 'Copper ampacity, Cu vs Al compare & size finder', icon: Cable, group: 'cables', accent: 'amber' },
  { id: 'power', titleKey: 'power', section: 'power', std: 'IS 732 / IEC 60038', desc: '1φ & 3φ kW, kVA, kVAR, voltage & current', icon: Zap, group: 'power', accent: 'blue' },
  { id: 'power-factor', titleKey: 'powerFactor', section: 'power-factor', std: 'IS 13340 / IEC 60831', desc: 'PF correction & capacitor bank kVAR sizing', icon: Activity, group: 'solar', accent: 'indigo' },
  { id: 'load', titleKey: 'load', section: 'load', std: 'IS 732 / NBC 2016', desc: 'Connected load, demand & diversity schedule', icon: Layers, group: 'power', accent: 'blue' },
  { id: 'transformer', titleKey: 'transformer', section: 'transformer', std: 'IS 1180 / IEC 60076', desc: '10–2500 kVA HV/LV currents, loading % & Isc', icon: Gauge, group: 'power', accent: 'indigo', isPremium: true },
  { id: 'voltage-drop', titleKey: 'voltageDrop', section: 'voltage-drop', std: 'IS 732 / IEC 60364', desc: 'Phasor drop (V & %), 3% / 5% limit check', icon: TrendingDown, group: 'cables', accent: 'amber' },
  { id: 'busbar', titleKey: 'busbar', section: 'busbar', std: 'DIN 43671 / IS 8084', desc: 'Cu & Al busbar sizing by Amp or bar size (mm)', icon: Columns3, group: 'cables', accent: 'amber' },
  { id: 'harmonics', titleKey: 'harmonics', section: 'harmonics', std: 'IEEE 519-2022 / IEC 61000', desc: 'VFD THDi/TDD, K-factor, resonance & AHF sizing', icon: Waves, group: 'solar', accent: 'indigo' },
  { id: 'solar', titleKey: 'solar', section: 'solar', std: 'IEC 62548 / IEC 61724', desc: 'Rooftop PV array, inverter, battery backup & ROI', icon: SunMedium, group: 'solar', accent: 'emerald' },
  { id: 'boq-builder', titleKey: 'boqBuilder', section: 'boq-builder', std: 'IS 732 / IS 3961 BOQ', desc: 'Multi-feeder schedule, cable, breaker, ₹ cost & CSV', icon: TableProperties, group: 'power', accent: 'emerald' },
  { id: 'protection', titleKey: 'protection', section: 'utilities', utilityId: 'mcb-guide', std: 'IS/IEC 60898 & 60947', desc: 'MCB, MCCB, RCCB & overload relay guides', icon: Shield, group: 'reference', accent: 'slate' },
  { id: 'formulas', titleKey: 'formulas', section: 'formulas', std: 'Engineering Reference', desc: 'Equations, symbols, units & worked examples', icon: BookOpen, group: 'reference', accent: 'slate' },
  { id: 'unitConverter', titleKey: 'unitConverter', section: 'utilities', utilityId: 'kw-to-hp', std: '28 Utility Tools', desc: 'HP↔kW, W↔kW, Ohm’s Law, DG, bill & more', icon: SlidersHorizontal, group: 'reference', accent: 'slate' },
  { id: 'saved', titleKey: 'saved', section: 'saved', std: 'Cloud & Offline Log', desc: 'Saved calculations, notes & PDF reports', icon: Bookmark, group: 'reference', accent: 'slate' },
];

const FILTER_TABS: { id: FilterGroup; label: string }[] = [
  { id: 'all', label: 'All Tools' },
  { id: 'power', label: 'Power & Motors' },
  { id: 'cables', label: 'Cables & Busbars' },
  { id: 'solar', label: 'Solar & Harmonics' },
  { id: 'reference', label: 'Guides & Tools' },
];

export const HomeDashboard: React.FC<HomeDashboardProps> = ({ onNavigate }) => {
  const { language, favorites, isPremium, standards, savedCalculations } = useApp();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterGroup>('all');

  const q = search.trim().toLowerCase();
  const matchedTiles = HOME_TILES.filter((tile) => {
    const passesGroup = filter === 'all' || tile.group === filter;
    if (!passesGroup) return false;
    if (!q) return true;
    return (
      t(language, tile.titleKey).toLowerCase().includes(q) ||
      tile.desc.toLowerCase().includes(q) ||
      tile.std.toLowerCase().includes(q)
    );
  });

  const matchedTools = q
    ? UTILITY_TOOLS.filter(
        (u) => u.title.toLowerCase().includes(q) || u.standard.toLowerCase().includes(q) || u.category.toLowerCase().includes(q)
      )
    : [];

  const favTiles = HOME_TILES.filter((tile) => favorites.includes(tile.id));

  return (
    <div className="space-y-8">
      {/* Modern Architectural Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-950 text-white shadow-sm">
        <img
          src="/src/assets/images/hero_electrical_panel_1797958670521.jpg"
          alt="Modern industrial electrical switchgear with copper busbars"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-right opacity-75"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-950/82 to-slate-900/35" />

        <div className="relative z-10 p-6 sm:p-8 lg:p-10 space-y-6">
          <div className="max-w-2xl space-y-3">
            <div className="text-xs font-medium text-blue-300 tracking-wide">
              {standards.standardsVersion} · Offline-Ready Workbench
            </div>
            <h1
              className="text-2xl sm:text-4xl font-bold tracking-tight text-white leading-tight"
              style={{ textWrap: 'balance' }}
            >
              {t(language, 'heroTitle')}
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed max-w-xl">
              {t(language, 'heroSubtitle')}
            </p>
          </div>

          {/* Search + Quick Actions */}
          <div className="flex flex-col md:flex-row md:items-center gap-3 max-w-3xl">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t(language, 'searchPlaceholder')}
                className="w-full bg-white/12 backdrop-blur-md border border-white/20 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder:text-slate-300/80 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:bg-white/18 transition-colors"
              />
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('motor')}
                className="px-4 py-3 text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white rounded-xl transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 shadow-sm"
              >
                Motor Calc <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('solar')}
                className="px-4 py-3 text-xs font-semibold bg-white/12 hover:bg-white/20 border border-white/20 text-white rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                Solar PV
              </button>
            </div>
          </div>

          {/* Compact Integrated KPI Footer inside Hero */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-5 border-t border-white/12 max-w-3xl">
            {[
              { label: 'Core & Utility Tools', value: '40' },
              { label: 'Cable Sizes (Cu & Al)', value: '17' },
              { label: 'Motor Ratings (HP)', value: '20' },
              { label: 'Saved Logs', value: String(savedCalculations.length) },
            ].map((stat) => (
              <div key={stat.label}>
                <div className="text-[11px] text-slate-300/80">{stat.label}</div>
                <div className="font-mono text-2xl font-bold text-white tabular-nums mt-0.5">
                  {stat.value}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Visual Feature Spotlights (Editorial Split) */}
      {!q && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
          <button
            type="button"
            onClick={() => onNavigate('solar')}
            className="group relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-900 text-left min-h-[168px] p-6 flex flex-col justify-end ecp-card-hover shadow-sm"
          >
            <img
              src="/src/assets/images/card_solar_pv_1797958670116.jpg"
              alt="Rooftop monocrystalline solar PV array"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-slate-950/10" />
            <div className="relative z-10 flex items-end justify-between gap-3">
              <div className="space-y-1">
                <div className="text-[11px] font-medium text-emerald-300">
                  IEC 62548 · New Engineering Suite
                </div>
                <h2 className="text-lg font-bold text-white">Solar PV &amp; Battery Backup</h2>
                <p className="text-xs text-slate-200/90">
                  Array sizing, inverter selection, LiFePO₄ string layout &amp; monthly yield chart
                </p>
              </div>
              <span className="w-9 h-9 rounded-full bg-white/15 backdrop-blur-sm border border-white/25 text-white flex items-center justify-center shrink-0 group-hover:bg-emerald-500 transition-colors">
                <ArrowUpRight className="w-4 h-4" />
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('busbar')}
            className="group relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-900 text-left min-h-[168px] p-6 flex flex-col justify-end ecp-card-hover shadow-sm"
          >
            <img
              src="/src/assets/images/card_copper_busbar_1797958671880.jpg"
              alt="Precision copper and aluminium busbars inside switchgear"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-slate-950/10" />
            <div className="relative z-10 flex items-end justify-between gap-3">
              <div className="space-y-1">
                <div className="text-[11px] font-medium text-amber-300">
                  DIN 43671 · Switchgear Tool
                </div>
                <h2 className="text-lg font-bold text-white">Cu &amp; Al Busbar Calculator</h2>
                <p className="text-xs text-slate-200/90">
                  Ampacity by bar size, parallel runs, short-circuit rating &amp; weight per meter
                </p>
              </div>
              <span className="w-9 h-9 rounded-full bg-white/15 backdrop-blur-sm border border-white/25 text-white flex items-center justify-center shrink-0 group-hover:bg-amber-500 transition-colors">
                <ArrowUpRight className="w-4 h-4" />
              </span>
            </div>
          </button>
        </section>
      )}

      {/* Favourites Quick Row */}
      {!q && favTiles.length > 0 && (
        <section className="space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
            {t(language, 'favourites')}
          </div>
          <div className="flex flex-wrap gap-2">
            {favTiles.map((tile) => (
              <button
                key={tile.id}
                onClick={() => onNavigate(tile.section, tile.utilityId)}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-200 hover:border-blue-500 hover:text-blue-700 dark:hover:text-blue-300 transition-colors shadow-xs"
              >
                <tile.icon className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                {t(language, tile.titleKey)}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Filterable Calculator Workbench */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-white">
            {t(language, 'categories')}
          </h2>

          {/* Interactive Category Filter Segmented Control */}
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-x-auto max-w-full">
            {FILTER_TABS.map((ft) => (
              <button
                key={ft.id}
                type="button"
                onClick={() => setFilter(ft.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 ${
                  filter === ft.id
                    ? 'bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-300 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {ft.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {matchedTiles.map((tile) => {
            const Icon = tile.icon;
            return (
              <button
                key={tile.id}
                onClick={() => onNavigate(tile.section, tile.utilityId)}
                className="group text-left bg-white dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 hover:border-blue-500/70 dark:hover:border-blue-500/70 hover:shadow-md dark:hover:shadow-blue-950/30 flex flex-col justify-between gap-4 ecp-card-hover"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${ACCENT_STYLES[tile.accent]}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    {tile.isPremium && !isPremium && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                        <Lock className="w-3 h-3" /> Pro
                      </span>
                    )}
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-blue-700 dark:group-hover:text-blue-300 transition-colors">
                      {t(language, tile.titleKey)}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      {tile.desc}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500 pt-2.5 border-t border-slate-100 dark:border-slate-800">
                  <span className="truncate">{tile.std}</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-transform shrink-0" />
                </div>
              </button>
            );
          })}
        </div>

        {matchedTiles.length === 0 && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-sm text-slate-500">
            No calculators match “{search}”. Try clearing the filter or searching for a standard like IS 3961 or IEEE 519.
          </div>
        )}
      </section>

      {/* Live Utility Tool Search Matches */}
      {matchedTools.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Matching Specialized Tools ({matchedTools.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {matchedTools.map((u) => (
              <button
                key={u.id}
                onClick={() => onNavigate('utilities', u.id)}
                className="text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 hover:border-blue-500 transition-colors ecp-card-hover"
              >
                <div className="text-[11px] text-slate-500">{u.category} · {u.standard}</div>
                <div className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5">{u.title}</div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Safety Notice */}
      <section className="bg-amber-50/80 dark:bg-amber-950/25 border border-amber-200/90 dark:border-amber-900/60 rounded-2xl p-4 flex items-start gap-3">
        <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
        <p className="text-xs text-amber-950/85 dark:text-amber-100/85 leading-relaxed">
          {t(language, 'safetyBanner')}
        </p>
      </section>
    </div>
  );
};
