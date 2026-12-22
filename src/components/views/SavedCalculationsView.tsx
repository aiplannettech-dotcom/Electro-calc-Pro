import React, { useState } from 'react';
import { FileDown, Lock, MessageCircle, Search, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { t } from '../../i18n/translations';
import { SavedCalculation, ReportPayload } from '../../types/electro';
import { getWhatsAppShareUrl } from '../../utils/exportReport';
import { PdfExportModal } from '../PdfExportModal';

export const SavedCalculationsView: React.FC<{ onUpgrade: () => void }> = ({ onUpgrade }) => {
  const {
    savedCalculations,
    deleteSavedCalculation,
    updateSavedNote,
    user,
    signIn,
    isPremium,
    pricing,
    language,
    showToast,
  } = useApp();
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [pdfTarget, setPdfTarget] = useState<ReportPayload | null>(null);

  const filtered = savedCalculations.filter((c) => {
    const q = search.trim().toLowerCase();
    return (
      !q ||
      c.calculatorTitle.toLowerCase().includes(q) ||
      c.summary.toLowerCase().includes(q) ||
      c.notes.toLowerCase().includes(q)
    );
  });

  const buildReport = (c: SavedCalculation) => ({
    calculatorTitle: c.calculatorTitle,
    standardRef: c.standardRef,
    summary: c.summary,
    inputs: Object.entries(c.inputs).map(([label, value]) => ({ label, value: String(value) })),
    results: Object.entries(c.results).map(([label, value]) => ({ label, value: String(value) })),
    formula: c.formula,
    substitutedFormula: c.summary,
    assumptions: ['Exported from Electro Calc Pro saved calculation log.'],
    safetyNotes: ['Verify all results against site conditions and applicable IS/IEC standards before installation.'],
    notes: c.notes,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {savedCalculations.length} saved · {isPremium ? 'Unlimited Pro History' : `Free Plan Limit: ${pricing.freeHistoryLimit}`}
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t(language, 'saved')}
          </h1>
        </div>
        {!user && (
          <button
            onClick={signIn}
            className="px-4 py-2 text-xs font-medium bg-blue-700 text-white rounded-lg hover:bg-blue-800 whitespace-nowrap"
          >
            Sign In to Cloud Sync
          </button>
        )}
      </div>

      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search saved calculations or notes..."
          className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-2">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            {t(language, 'noSavedYet')}
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {t(language, 'noSavedHint')}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => {
            const report = buildReport(item);
            return (
              <div
                key={item.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {item.standardRef} · {new Date(item.createdAtMs).toLocaleString()}
                    </div>
                    <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                      {item.calculatorTitle}
                    </h3>
                    <div className="font-mono text-sm text-blue-700 dark:text-blue-400 tabular-nums">
                      {item.summary}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={getWhatsAppShareUrl(report)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 text-emerald-700 dark:text-emerald-400 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                      title="Share on WhatsApp"
                    >
                      <MessageCircle className="w-4 h-4" />
                    </a>
                    <button
                      onClick={() => {
                        if (!isPremium) {
                          showToast('PDF report export is a Pro feature. Upgrade to unlock.');
                          onUpgrade();
                          return;
                        }
                        setPdfTarget(report);
                      }}
                      className="p-2 text-blue-700 dark:text-blue-400 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-950/40"
                      title={isPremium ? 'Export formatted PDF report' : 'Pro feature: upgrade to export PDF'}
                    >
                      {isPremium ? <FileDown className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                    </button>
                    <button
                      onClick={() => deleteSavedCalculation(item.id)}
                      className="p-2 text-slate-400 hover:text-red-600 border border-slate-200 dark:border-slate-700 rounded-lg"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {editingId === item.id ? (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={noteDraft}
                      onChange={(e) => setNoteDraft(e.target.value)}
                      className="flex-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs"
                      maxLength={500}
                    />
                    <button
                      onClick={async () => {
                        await updateSavedNote(item.id, noteDraft);
                        setEditingId(null);
                      }}
                      className="px-3 py-1.5 text-xs font-medium bg-blue-700 text-white rounded-lg"
                    >
                      Save Note
                    </button>
                    <button
                      onClick={() => setEditingId(null)}
                      className="px-3 py-1.5 text-xs text-slate-500"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <span>{item.notes || 'No project note added.'}</span>
                    <button
                      onClick={() => {
                        setEditingId(item.id);
                        setNoteDraft(item.notes || '');
                      }}
                      className="text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
                    >
                      Edit note
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {pdfTarget && (
        <PdfExportModal
          open={Boolean(pdfTarget)}
          onClose={() => setPdfTarget(null)}
          report={pdfTarget}
          defaultNotes={pdfTarget.notes}
        />
      )}
    </div>
  );
};
