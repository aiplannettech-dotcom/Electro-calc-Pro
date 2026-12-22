import React, { useEffect, useState } from 'react';
import { FileDown, FileText, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PdfReportMetadata, ReportPayload } from '../types/electro';
import { exportCalculationPdf, generateReportId } from '../utils/exportReport';
import { FieldLabel, inputCls } from './CalcShell';

interface PdfExportModalProps {
  open: boolean;
  onClose: () => void;
  report: ReportPayload;
  defaultNotes?: string;
}

export const PdfExportModal: React.FC<PdfExportModalProps> = ({
  open,
  onClose,
  report,
  defaultNotes = '',
}) => {
  const { user, showToast } = useApp();
  const [projectName, setProjectName] = useState('');
  const [clientSite, setClientSite] = useState('');
  const [preparedBy, setPreparedBy] = useState(user?.displayName || '');
  const [checkedBy, setCheckedBy] = useState('');
  const [reportId, setReportId] = useState(() => generateReportId());
  const [revision, setRevision] = useState('Rev 0');
  const [notes, setNotes] = useState(defaultNotes || report.notes || '');
  const [includeSignOff, setIncludeSignOff] = useState(true);
  const [includeSafetyDisclaimer, setIncludeSafetyDisclaimer] = useState(true);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (open) {
      setReportId(generateReportId());
      setNotes(defaultNotes || report.notes || '');
      if (user?.displayName && !preparedBy) {
        setPreparedBy(user.displayName);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, defaultNotes, report.notes, user?.displayName]);

  if (!open) return null;

  const handleDownload = (e: React.FormEvent) => {
    e.preventDefault();
    setExporting(true);
    try {
      const meta: PdfReportMetadata = {
        projectName,
        clientSite,
        preparedBy,
        checkedBy,
        reportId,
        revision,
        notes,
        includeSignOff,
        includeSafetyDisclaimer,
      };
      const file = exportCalculationPdf(report, meta);
      showToast(`PDF downloaded: ${file}`);
      onClose();
    } catch (err) {
      console.error('PDF Export failed:', err);
      showToast('Failed to generate PDF report');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdf-export-title"
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-4 sticky top-0 bg-white dark:bg-slate-900 z-10">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 flex items-center justify-center shrink-0">
              <FileText className="w-4.5 h-4.5" />
            </div>
            <div>
              <h2 id="pdf-export-title" className="text-base font-bold text-slate-900 dark:text-white">
                Export Formatted PDF Report
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {report.calculatorTitle} · {report.standardRef}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-lg"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleDownload} className="p-6 space-y-5">
          {/* Compact Preview Banner */}
          <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span>Report Preview Summary</span>
              <span className="font-mono tabular-nums">{reportId} · {revision}</span>
            </div>
            <div className="font-mono text-sm font-semibold text-blue-700 dark:text-blue-400 tabular-nums">
              {report.summary}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              Includes {report.inputs.length} input rows · {report.results.length} result rows · Formula &amp; substitution · Assumptions
            </div>
          </div>

          {/* Document Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <FieldLabel label="Project / Feeder Name" hint="Optional" />
              <input
                type="text"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                placeholder="e.g., MCC Panel-2 Pump Feeder"
                maxLength={100}
                className={inputCls + ' font-sans text-sm py-2'}
              />
            </div>
            <div>
              <FieldLabel label="Client / Site Location" hint="Optional" />
              <input
                type="text"
                value={clientSite}
                onChange={(e) => setClientSite(e.target.value)}
                placeholder="e.g., MIDC Phase II, Pune"
                maxLength={100}
                className={inputCls + ' font-sans text-sm py-2'}
              />
            </div>
            <div>
              <FieldLabel label="Prepared By (Engineer)" hint="Optional" />
              <input
                type="text"
                value={preparedBy}
                onChange={(e) => setPreparedBy(e.target.value)}
                placeholder="Name / License No."
                maxLength={80}
                className={inputCls + ' font-sans text-sm py-2'}
              />
            </div>
            <div>
              <FieldLabel label="Checked / Verified By" hint="Optional" />
              <input
                type="text"
                value={checkedBy}
                onChange={(e) => setCheckedBy(e.target.value)}
                placeholder="Reviewer / Consultant"
                maxLength={80}
                className={inputCls + ' font-sans text-sm py-2'}
              />
            </div>
            <div>
              <FieldLabel label="Report Reference ID" />
              <input
                type="text"
                value={reportId}
                onChange={(e) => setReportId(e.target.value)}
                maxLength={40}
                className={inputCls + ' text-sm py-2'}
              />
            </div>
            <div>
              <FieldLabel label="Revision" />
              <input
                type="text"
                value={revision}
                onChange={(e) => setRevision(e.target.value)}
                placeholder="Rev 0"
                maxLength={20}
                className={inputCls + ' text-sm py-2'}
              />
            </div>
          </div>

          <div>
            <FieldLabel label="Engineer Remarks / Notes" hint="Optional" />
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add cable route details, breaker make, site ambient observations..."
              maxLength={500}
              className={inputCls + ' font-sans text-sm py-2'}
            />
          </div>

          {/* Toggles */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 pt-1 text-xs text-slate-700 dark:text-slate-300">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={includeSignOff}
                onChange={(e) => setIncludeSignOff(e.target.checked)}
                className="rounded accent-blue-700"
              />
              Include Signature &amp; Approval Block
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={includeSafetyDisclaimer}
                onChange={(e) => setIncludeSafetyDisclaimer(e.target.checked)}
                className="rounded accent-blue-700"
              />
              Include IS/IEC Safety Disclaimer
            </label>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={exporting}
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold bg-blue-700 text-white rounded-lg hover:bg-blue-800 transition-colors disabled:opacity-60"
            >
              <FileDown className="w-4 h-4" />
              {exporting ? 'Generating PDF...' : 'Download A4 PDF'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
