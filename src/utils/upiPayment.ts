export type UpiAppId = 'any' | 'gpay' | 'phonepe' | 'paytm' | 'bhim';

export interface UpiAppOption {
  id: UpiAppId;
  label: string;
  shortNote: string;
  schemePrefix: string;
}

export const UPI_APPS: UpiAppOption[] = [
  { id: 'any', label: 'Any UPI App', shortNote: 'QR / Default App', schemePrefix: 'upi://pay' },
  { id: 'gpay', label: 'Google Pay', shortNote: 'GPay UPI', schemePrefix: 'tez://upi/pay' },
  { id: 'phonepe', label: 'PhonePe', shortNote: 'PhonePe UPI', schemePrefix: 'phonepe://pay' },
  { id: 'paytm', label: 'Paytm', shortNote: 'Paytm UPI', schemePrefix: 'paytmmp://pay' },
  { id: 'bhim', label: 'BHIM', shortNote: 'NPCI BHIM', schemePrefix: 'bhim://upi/pay' },
];

export interface BuildUpiUriParams {
  upiId: string;
  payeeName: string;
  amount: number;
  currency?: 'INR' | 'USD';
  note: string;
  appId?: UpiAppId;
}

/**
 * Builds an NPCI-compliant UPI deep link URI for QR scanning or direct mobile launch.
 */
export function buildUpiPaymentUri(params: BuildUpiUriParams): string {
  const pa = (params.upiId || 'samadhan.psutar-1@okhdfcbank').trim();
  const pn = (params.payeeName || 'Samadhan Sutar').trim();
  const am = Number(params.amount || 0).toFixed(2);
  const cu = params.currency === 'USD' ? 'INR' : 'INR'; // UPI always settles in INR
  const tn = (params.note || 'Electro Calc Pro Plan').trim().slice(0, 60);

  const app = UPI_APPS.find((a) => a.id === (params.appId ?? 'any')) ?? UPI_APPS[0];
  const qs = new URLSearchParams({
    pa,
    pn,
    am,
    cu,
    tn,
  }).toString();

  return `${app.schemePrefix}?${qs}`;
}

export function formatSubscriptionTxNote(appId: UpiAppId, utr: string, extraNote?: string): string {
  const appLabel = UPI_APPS.find((a) => a.id === appId)?.label ?? 'UPI';
  const cleanUtr = utr.trim().replace(/\s+/g, '');
  const cleanExtra = (extraNote || '').trim();
  const base = `UPI: ${appLabel} | UTR: ${cleanUtr}`;
  return (cleanExtra ? `${base} | ${cleanExtra}` : base).slice(0, 240);
}
