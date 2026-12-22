import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  Check,
  Copy,
  FileDown,
  Lock,
  MessageCircle,
  Star,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { t } from '../i18n/translations';
import { ReportPayload } from '../types/electro';
import {
  copyReportToClipboard,
  getWhatsAppShareUrl,
} from '../utils/exportReport';
import { PdfExportModal } from './PdfExportModal';

interface CalcShellProps {
  calculatorId: string;
  title: string;
  subtitle: string;
  standardRef: string;
  isPremiumFeature?: boolean;
  onUpgradeClick?: () => void;
  report: ReportPayload;
  rawInputs: Record<string, string | number | boolean>;
  rawResults: Record<string, string | number | boolean>;
  children: React.ReactNode;
}

export const CalcShell: React.FC<CalcShellProps> = ({
  calculatorId,
  title,
  subtitle,
  standardRef,
  isPremiumFeature = false,
  onUpgradeClick,
  report,
  rawInputs,
  rawResults,
  children,
}) => {
  const { language, favorites, toggleFavorite, saveCalculation, showToast, isPremium } = useApp();
  const isFav = favorites.includes(calculatorId);
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [noteInput, setNoteInput] = useState('');
  const [saveError, setSaveError] = useState<string | null>(null);
  const [pdfModalOpen, setPdfModalOpen] = useState(false);

  const handleCopy = async () => {
    const ok = await copyReportToClipboard(report);
    if (ok) {
      setCopied(true);
      showToast(t(language, 'copiedToast'));
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setSaveError(null);
    try {
      const res = await saveCalculation({
        calculatorId,
        calculatorTitle: title,
        summary: report.summary,
        notes: noteInput,
        formula: report.formula,
        standardRef,
        inputs: rawInputs,
        results: rawResults,
      });
      if (!res.ok && res.reason) {
        setSaveError(res.reason);
      } else {
        setNoteInput('');
      }
    } finally {
      setSaving(false);
    }
  };

  const handlePdf = () => {
    if (!isPremium) {
      showToast('PDF report export is a Pro feature. Upgrade to unlock.');
      onUpgradeClick?.();
      return;
    }
    setPdfModalOpen(true);
  };

  if (isPremiumFeature && !isPremium) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 max-w-2xl mx-auto text-center space-y-4">
        <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-semibold text-slate-900 dark:text-white">{title}</h2>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-md mx-auto">
          This engineering calculator is part of the <strong>Premium Plan</strong>, along with unlimited calculation history, PDF engineering reports, transformer &amp; generator sizing, and all 28 utility tools.
        </p>
        <div className="pt-2">
          <button
            onClick={onUpgradeClick}
            className="px-5 py-2.5 text-sm font-medium bg-blue-700 text-white rounded-lg hover:bg-blue-800 transition-colors"
          >
            {t(language, 'upgradeToPro')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header card */}
      <div className="bg-white dark:bg-slate-900/95 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-blue-700 dark:text-blue-400">
            <span>{standardRef}</span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
            <span className="text-slate-500 dark:text-slate-400 font-normal">Auto-calculated</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
            {subtitle}
          </p>
        </div>

        {/* Action bar */}
        <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">
          <button
            onClick={() => toggleFavorite(calculatorId)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
              isFav
                ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
            title={isFav ? 'Remove favourite' : 'Add to favourites'}
          >
            <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-amber-500 text-amber-500' : ''}`} />
            {isFav ? 'Saved Fav' : 'Favourite'}
          </button>

          <button
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            {t(language, 'copyResult')}
          </button>

          <a
            href={getWhatsAppShareUrl(report)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-emerald-700 dark:text-emerald-400 rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors whitespace-nowrap"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            {t(language, 'shareWhatsApp')}
          </a>

          <button
            onClick={handlePdf}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-blue-700 text-white rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap"
            title={isPremium ? 'Export formatted PDF report' : 'Pro feature: upgrade to export PDF reports'}
          >
            {isPremium ? <FileDown className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
            {t(language, 'exportPdf')}
          </button>
        </div>
      </div>

      {/* Main calculator content */}
      {children}

      {/* Save note strip */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center no-print">
        <input
          type="text"
          value={noteInput}
          onChange={(e) => setNoteInput(e.target.value)}
          placeholder="Optional project note (e.g., Feeder MCC-2 Pump House)..."
          maxLength={500}
          className="flex-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
        />
        <button
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium bg-slate-900 dark:bg-blue-700 text-white rounded-lg hover:bg-slate-800 dark:hover:bg-blue-600 transition-colors whitespace-nowrap disabled:opacity-60"
        >
          <Bookmark className="w-4 h-4" />
          {saving ? 'Saving...' : t(language, 'saveCalc')}
        </button>
      </div>
      {saveError && (
        <div className="text-xs text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-lg px-4 py-2.5 flex items-center justify-between gap-3">
          <span>{saveError}</span>
          {onUpgradeClick && (
            <button
              onClick={onUpgradeClick}
              className="font-semibold underline whitespace-nowrap"
            >
              Upgrade
            </button>
          )}
        </div>
      )}

      {/* Formula, Assumptions & Safety Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            {t(language, 'formulaUsed')}
          </h3>
          <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg p-3.5 font-mono text-xs sm:text-sm text-blue-800 dark:text-blue-300 overflow-x-auto tabular-nums">
            <div className="font-semibold">{report.formula}</div>
            {report.substitutedFormula && (
              <div className="mt-1.5 text-slate-600 dark:text-slate-400">
                {report.substitutedFormula}
              </div>
            )}
          </div>
          {report.assumptions.length > 0 && (
            <div className="pt-1 space-y-1.5">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {t(language, 'assumptions')}
              </div>
              <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {report.assumptions.map((a, idx) => (
                  <li key={idx} className="flex gap-2">
                    <span className="text-slate-400 shrink-0">·</span>
                    <span>{a}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-900/70 rounded-xl p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-amber-900 dark:text-amber-300">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <h3 className="text-sm font-semibold">{t(language, 'safetyNotice')}</h3>
          </div>
          <ul className="space-y-1.5 text-xs text-amber-950/85 dark:text-amber-100/85 leading-relaxed">
            {report.safetyNotes.map((note, idx) => (
              <li key={idx} className="flex gap-2">
                <span className="text-amber-600 dark:text-amber-400 shrink-0">·</span>
                <span>{note}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <PdfExportModal
        open={pdfModalOpen}
        onClose={() => setPdfModalOpen(false)}
        report={report}
        defaultNotes={noteInput}
      />
    </div>
  );
};

export const FieldLabel: React.FC<{ label: string; hint?: string }> = ({ label, hint }) => (
  <div className="flex items-baseline justify-between gap-2 mb-1.5">
    <label className="text-xs font-medium text-slate-700 dark:text-slate-300">{label}</label>
    {hint && <span className="text-[11px] text-slate-400 dark:text-slate-500">{hint}</span>}
  </div>
);

export const inputCls =
  'w-full bg-slate-50/90 dark:bg-slate-950 border border-slate-200 dark:border-slate-700/90 hover:border-slate-300 dark:hover:border-slate-600 rounded-xl px-3.5 py-2.5 text-base font-mono tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600/70 focus:border-blue-600 transition-all';

export const selectCls =
  'w-full bg-slate-50/90 dark:bg-slate-950 border border-slate-200 dark:border-slate-700/90 hover:border-slate-300 dark:hover:border-slate-600 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600/70 focus:border-blue-600 transition-all';

interface ParsedNumeric {
  prefix: string;
  num: number;
  suffix: string;
  decimals: number;
  hasCommas: boolean;
  isIndianGrouping: boolean;
}

function parseNumericValue(value: string | number): ParsedNumeric | null {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return null;
    const str = String(value);
    const dotIdx = str.indexOf('.');
    const decimals = dotIdx === -1 ? 0 : Math.min(4, str.length - dotIdx - 1);
    return {
      prefix: '',
      num: value,
      suffix: '',
      decimals,
      hasCommas: false,
      isIndianGrouping: false,
    };
  }

  const trimmed = value.trim();
  if (!trimmed) return null;
  // Match a single number with optional currency/sign prefix and unit/percent/ratio suffix.
  const match = trimmed.match(/^([^\d\-+]*)([\-+]?[\d,]+(?:\.\d+)?)(.*)$/);
  if (!match) return null;
  const [, prefix, numRaw, suffix] = match;
  // Avoid animating compound strings that contain additional digits (e.g. "2R × 240 mm²", "14–22 A", "3.45:1").
  if (/\d/.test(prefix) || /\d/.test(suffix)) return null;

  const clean = numRaw.replace(/,/g, '');
  const num = Number(clean);
  if (!Number.isFinite(num)) return null;

  const dotIdx = clean.indexOf('.');
  const decimals = dotIdx === -1 ? 0 : Math.min(4, clean.length - dotIdx - 1);
  const hasCommas = numRaw.includes(',');
  const isIndianGrouping = hasCommas && prefix.includes('₹');

  return { prefix, num, suffix, decimals, hasCommas, isIndianGrouping };
}

function formatAnimatedNumber(n: number, meta: ParsedNumeric): string {
  const fixed = n.toFixed(meta.decimals);
  let body = fixed;
  if (meta.hasCommas) {
    const locale = meta.isIndianGrouping ? 'en-IN' : 'en-US';
    body = n.toLocaleString(locale, {
      minimumFractionDigits: meta.decimals,
      maximumFractionDigits: meta.decimals,
    });
  }
  return `${meta.prefix}${body}${meta.suffix}`;
}

export const ResultMetric: React.FC<{
  label: string;
  value: string | number;
  unit?: string;
  sub?: string;
  primary?: boolean;
  tone?: 'default' | 'ok' | 'warn' | 'bad';
}> = ({ label, value, unit, sub, primary = false, tone = 'default' }) => {
  const [displayValue, setDisplayValue] = useState<string | number>(value);
  const [pulseKey, setPulseKey] = useState(0);
  const prevValueRef = useRef<string | number>(value);
  const currentNumRef = useRef<number | null>(parseNumericValue(value)?.num ?? null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const prev = prevValueRef.current;
    if (Object.is(prev, value)) return;
    prevValueRef.current = value;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    const nextParsed = parseNumericValue(value);

    if (prefersReducedMotion) {
      currentNumRef.current = nextParsed?.num ?? null;
      setDisplayValue(value);
      return;
    }

    setPulseKey((k) => k + 1);

    const startNum = currentNumRef.current;
    if (!nextParsed || startNum === null || !Number.isFinite(startNum) || startNum === nextParsed.num) {
      currentNumRef.current = nextParsed?.num ?? null;
      setDisplayValue(value);
      return;
    }

    const duration = 320;
    const startTime = performance.now();
    const endNum = nextParsed.num;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      // Ease-out quart for snappy, tactile engineering readout settle
      const eased = 1 - Math.pow(1 - progress, 4);
      const interpolated = startNum + (endNum - startNum) * eased;
      currentNumRef.current = interpolated;

      if (progress < 1) {
        setDisplayValue(formatAnimatedNumber(interpolated, nextParsed));
        rafRef.current = requestAnimationFrame(tick);
      } else {
        currentNumRef.current = endNum;
        setDisplayValue(value);
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [value]);

  const toneText =
    tone === 'ok'
      ? 'text-emerald-700 dark:text-emerald-400'
      : tone === 'warn'
      ? 'text-amber-700 dark:text-amber-400'
      : tone === 'bad'
      ? 'text-red-700 dark:text-red-400'
      : primary
      ? 'text-blue-700 dark:text-blue-300'
      : 'text-slate-900 dark:text-white';

  const cardBg = primary
    ? 'bg-gradient-to-br from-blue-50 via-white to-indigo-50/60 dark:from-blue-950/55 dark:via-slate-900 dark:to-indigo-950/35 border-blue-200/90 dark:border-blue-800/80 shadow-xs'
    : 'bg-white dark:bg-slate-900/90 border-slate-200/90 dark:border-slate-800';

  const pulseStyle = (
    tone === 'ok'
      ? { '--ecp-pulse-color': 'rgba(16, 185, 129, 0.28)', '--ecp-pulse-bg': 'rgba(16, 185, 129, 0.06)' }
      : tone === 'warn'
      ? { '--ecp-pulse-color': 'rgba(217, 119, 6, 0.28)', '--ecp-pulse-bg': 'rgba(217, 119, 6, 0.06)' }
      : tone === 'bad'
      ? { '--ecp-pulse-color': 'rgba(220, 38, 38, 0.28)', '--ecp-pulse-bg': 'rgba(220, 38, 38, 0.06)' }
      : { '--ecp-pulse-color': 'rgba(37, 99, 235, 0.26)', '--ecp-pulse-bg': 'rgba(37, 99, 235, 0.06)' }
  ) as React.CSSProperties;

  const isNumeric = parseNumericValue(value) !== null;

  return (
    <div className={`relative p-4 rounded-2xl border ${cardBg} transition-colors`}>
      {pulseKey > 0 && (
        <span
          key={pulseKey}
          aria-hidden="true"
          style={pulseStyle}
          className="ecp-metric-pulse absolute inset-0 rounded-2xl pointer-events-none"
        />
      )}
      <div className="relative z-10 text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1.5">{label}</div>
      <div className={`relative z-10 font-mono font-bold tabular-nums tracking-tight ${primary ? 'text-3xl leading-none' : 'text-xl leading-tight'} ${toneText}`}>
        {isNumeric ? (
          <span>{displayValue}</span>
        ) : (
          <span key={pulseKey} className={pulseKey > 0 ? 'ecp-value-flash' : undefined}>
            {displayValue}
          </span>
        )}
        {unit && <span className="text-xs font-medium text-slate-500 dark:text-slate-400 ml-1">{unit}</span>}
      </div>
      {sub && <div className="relative z-10 text-[11px] text-slate-500 dark:text-slate-400 mt-1.5 leading-snug">{sub}</div>}
    </div>
  );
};
