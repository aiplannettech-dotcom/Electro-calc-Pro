import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  ImagePlus,
  ShieldCheck,
  Smartphone,
  Trash2,
  X,
} from 'lucide-react';
import {
  buildUpiPaymentUri,
  formatSubscriptionTxNote,
  UPI_APPS,
  UpiAppId,
} from '../utils/upiPayment';

interface UpiPaymentModalProps {
  open: boolean;
  onClose: () => void;
  billingCycle: 'monthly' | 'yearly';
  amount: number;
  currency: 'INR' | 'USD';
  upiId: string;
  payeeName: string;
  userEmail?: string;
  onSubmitProof: (txNote: string, proofImageDataUrl?: string) => Promise<boolean>;
}

export const UpiPaymentModal: React.FC<UpiPaymentModalProps> = ({
  open,
  onClose,
  billingCycle,
  amount,
  currency,
  upiId,
  payeeName,
  userEmail,
  onSubmitProof,
}) => {
  const [selectedApp, setSelectedApp] = useState<UpiAppId>('any');
  const [qrMode, setQrMode] = useState<'official_qr' | 'auto_amount'>('official_qr');
  const [utr, setUtr] = useState('');
  const [extraNote, setExtraNote] = useState('');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [proofDataUrl, setProofDataUrl] = useState<string | undefined>(undefined);
  const [proofName, setProofName] = useState<string>('');
  const [compressing, setCompressing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const effectiveUpiId = (upiId || 'samadhan.psutar-1@okhdfcbank').trim();
  const effectivePayee = (payeeName || 'Samadhan Sutar').trim();

  const standardQrUri = useMemo(
    () =>
      buildUpiPaymentUri({
        upiId: effectiveUpiId,
        payeeName: effectivePayee,
        amount,
        currency,
        note: `ECP ${billingCycle} Pro${userEmail ? ` (${userEmail.split('@')[0]})` : ''}`,
        appId: 'any',
      }),
    [effectiveUpiId, effectivePayee, amount, currency, billingCycle, userEmail]
  );

  const launchAppUri = useMemo(
    () =>
      buildUpiPaymentUri({
        upiId: effectiveUpiId,
        payeeName: effectivePayee,
        amount,
        currency,
        note: `ECP ${billingCycle} Pro`,
        appId: selectedApp,
      }),
    [effectiveUpiId, effectivePayee, amount, currency, billingCycle, selectedApp]
  );

  useEffect(() => {
    if (!open) return;
    setError(null);
    setSubmitted(false);
    QRCode.toDataURL(standardQrUri, {
      width: 260,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    })
      .then((url) => setQrDataUrl(url))
      .catch(() => setQrDataUrl(''));
  }, [open, standardQrUri]);

  if (!open) return null;

  const currencySymbol = currency === 'USD' ? '$' : '₹';
  const activeAppMeta = UPI_APPS.find((a) => a.id === selectedApp) ?? UPI_APPS[0];

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(effectiveUpiId);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleProofFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image screenshot (JPG, PNG, or WebP).');
      return;
    }
    setError(null);
    setCompressing(true);
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxWidth = 640;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setCompressing(false);
          setError('Unable to process screenshot image in this browser.');
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        let compressed = canvas.toDataURL('image/jpeg', 0.6);
        if (compressed.length > 180000) {
          compressed = canvas.toDataURL('image/jpeg', 0.42);
        }
        if (compressed.length > 195000) {
          setError('Image is still too large after compression. Please upload a cropped screenshot.');
          setProofDataUrl(undefined);
          setProofName('');
        } else {
          setProofDataUrl(compressed);
          setProofName(file.name);
        }
        setCompressing(false);
      };
      img.onerror = () => {
        setCompressing(false);
        setError('Could not read the selected image file.');
      };
      img.src = String(reader.result);
    };
    reader.onerror = () => {
      setCompressing(false);
      setError('Could not load screenshot file.');
    };
    reader.readAsDataURL(file);
  };

  const handleConfirmPaid = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = utr.trim().replace(/\s+/g, '');
    if (cleaned.length < 6) {
      setError('Please enter your UPI Transaction ID / 12-digit UTR reference number after completing payment.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const note = formatSubscriptionTxNote(selectedApp, cleaned, extraNote);
      const ok = await onSubmitProof(note, proofDataUrl);
      if (ok) {
        setSubmitted(true);
        setUtr('');
        setExtraNote('');
        setProofDataUrl(undefined);
        setProofName('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="UPI QR Payment Checkout"
    >
      <div className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden my-auto">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-medium text-blue-300">
              UPI QR Checkout · {billingCycle === 'yearly' ? 'Yearly Pro Plan' : 'Monthly Pro Plan'}
            </div>
            <h2 className="text-lg font-bold">
              Scan &amp; Pay {currencySymbol}
              {amount}
              <span className="text-xs font-normal text-slate-300 ml-1.5">
                ({billingCycle === 'yearly' ? '12 Months' : '1 Month'})
              </span>
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Close payment modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {submitted ? (
          <div className="p-8 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <div className="space-y-1.5 max-w-md mx-auto">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Payment Details Submitted
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Your <strong>{billingCycle} Pro</strong> request for <strong>{currencySymbol}{amount}</strong> is now <strong>pending admin verification</strong>. Once the admin confirms your UTR payment, your Premium Pro plan will activate automatically.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2.5 text-sm font-semibold bg-blue-700 text-white rounded-xl hover:bg-blue-800 transition-colors"
            >
              Done
            </button>
          </div>
        ) : (
          <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            {/* Left: Official GPay QR & Auto-Amount Dynamic QR */}
            <div className="md:col-span-5 flex flex-col items-center text-center space-y-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-200/70 dark:bg-slate-900 rounded-lg w-full">
                <button
                  type="button"
                  onClick={() => setQrMode('official_qr')}
                  className={`py-1.5 text-[11px] font-semibold rounded-md transition-colors ${
                    qrMode === 'official_qr'
                      ? 'bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-300 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  GPay QR
                </button>
                <button
                  type="button"
                  onClick={() => setQrMode('auto_amount')}
                  className={`py-1.5 text-[11px] font-semibold rounded-md transition-colors ${
                    qrMode === 'auto_amount'
                      ? 'bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-300 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Auto-Amount
                </button>
              </div>

              <div className="bg-white p-2 rounded-xl border border-slate-200 shadow-xs w-full flex items-center justify-center">
                {qrMode === 'official_qr' ? (
                  <img
                    src="/assets/aistudio/GooglePay_QR_8f8e9b8f.png"
                    alt="Official Google Pay UPI QR scanner for Samadhan Sutar (samadhan.psutar-1@okhdfcbank)"
                    className="w-52 max-h-64 object-contain rounded-lg"
                  />
                ) : qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt={`Dynamic UPI QR code to pay ${currencySymbol}${amount} to ${effectivePayee}`}
                    className="w-48 h-48 object-contain"
                  />
                ) : (
                  <div className="w-48 h-48 flex items-center justify-center text-xs text-slate-400">
                    Generating QR...
                  </div>
                )}
              </div>

              <div className="w-full space-y-1">
                <div className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                  {currencySymbol}{amount}
                </div>
                <div className="text-[11px] text-slate-500">
                  {qrMode === 'official_qr'
                    ? `Enter exact amount ${currencySymbol}${amount} in your UPI app`
                    : `${effectivePayee} · Amount auto-filled`}
                </div>
                <div className="flex items-center justify-center gap-1.5 pt-1">
                  <span className="font-mono text-[11px] text-slate-700 dark:text-slate-300 truncate max-w-[180px]">
                    {effectiveUpiId}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyUpi}
                    className="p-1 text-slate-500 hover:text-blue-700 dark:hover:text-blue-400"
                    title="Copy UPI ID"
                  >
                    {copiedUpi ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>

            {/* Right: UPI App Selection + UTR Proof Submission */}
            <form onSubmit={handleConfirmPaid} className="md:col-span-7 space-y-4">
              {/* Step 1: Choose UPI App */}
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                  <Smartphone className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
                  1. Select Your UPI Payment App
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {UPI_APPS.map((app) => {
                    const active = selectedApp === app.id;
                    return (
                      <button
                        key={app.id}
                        type="button"
                        onClick={() => setSelectedApp(app.id)}
                        className={`px-3 py-2 text-left rounded-xl border transition-all ${
                          active
                            ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-600 text-blue-800 dark:text-blue-200 font-semibold'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-blue-400'
                        }`}
                      >
                        <div className="text-xs font-semibold">{app.label}</div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400">{app.shortNote}</div>
                      </button>
                    );
                  })}
                </div>

                {/* Direct Launch Link on Mobile */}
                <a
                  href={launchAppUri}
                  className="inline-flex items-center justify-center gap-2 w-full py-2.5 text-xs font-semibold bg-slate-900 dark:bg-slate-800 text-white rounded-xl hover:bg-slate-800 dark:hover:bg-slate-700 transition-colors"
                >
                  Open {activeAppMeta.label} to Pay {currencySymbol}{amount}
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              {/* Step 2: Enter UTR after payment */}
              <div className="space-y-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  2. Enter Payment Reference (UTR / Transaction ID)
                </div>
                <input
                  type="text"
                  required
                  value={utr}
                  onChange={(e) => setUtr(e.target.value)}
                  placeholder="e.g. 432198765432 (12-digit UTR number)"
                  maxLength={60}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <input
                  type="text"
                  value={extraNote}
                  onChange={(e) => setExtraNote(e.target.value)}
                  placeholder="Sender name or company (optional)"
                  maxLength={120}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                />

                {/* Optional Payment Screenshot Upload */}
                <div className="pt-1">
                  {proofDataUrl ? (
                    <div className="flex items-center justify-between gap-3 p-2.5 bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/70 rounded-xl">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={proofDataUrl}
                          alt="Uploaded UPI payment screenshot preview"
                          className="w-11 h-11 rounded-lg object-cover border border-emerald-300 dark:border-emerald-700 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 truncate">
                            {proofName || 'Payment screenshot attached'}
                          </div>
                          <div className="text-[10px] text-emerald-700/80 dark:text-emerald-400/80">
                            Compressed {Math.round(proofDataUrl.length / 1024)} KB · Ready for admin review
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setProofDataUrl(undefined);
                          setProofName('');
                        }}
                        className="p-1.5 text-slate-500 hover:text-red-600 rounded-lg"
                        title="Remove screenshot"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <label className="flex items-center justify-center gap-2 w-full px-3.5 py-2.5 text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-950 border border-dashed border-slate-300 dark:border-slate-700 hover:border-blue-500 rounded-xl cursor-pointer transition-colors">
                      <ImagePlus className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                      <span>{compressing ? 'Compressing screenshot...' : 'Upload Payment Screenshot (optional, auto-compressed)'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleProofFile}
                        className="sr-only"
                        disabled={compressing}
                      />
                    </label>
                  )}
                </div>

                {error && (
                  <p className="text-xs text-red-600 dark:text-red-400 font-medium">{error}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 text-sm font-semibold bg-blue-700 hover:bg-blue-800 text-white rounded-xl transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-2"
              >
                <ShieldCheck className="w-4 h-4" />
                {submitting ? 'Submitting Payment Proof...' : 'I Have Paid — Submit for Admin Approval'}
              </button>

              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                After payment, your Premium Pro plan will be activated by the Administrator once your UTR reference is confirmed in the Admin Panel.
              </p>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
