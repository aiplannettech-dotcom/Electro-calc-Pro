import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  ExternalLink,
  FileText,
  Mail,
  ShieldCheck,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { ADMOB_CONFIG } from '../../config/admobConfig';
import { useApp } from '../../context/AppContext';

export type LegalTabId = 'privacy-policy' | 'terms' | 'data-deletion' | 'disclaimer' | 'store-checklist';

interface LegalComplianceViewProps {
  initialTab?: LegalTabId;
}

const TABS: { id: LegalTabId; label: string; staticPath?: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'privacy-policy', label: 'Privacy Policy', staticPath: '/privacy-policy.html', icon: ShieldCheck },
  { id: 'terms', label: 'Terms of Service', staticPath: '/terms-of-service.html', icon: FileText },
  { id: 'data-deletion', label: 'Data Deletion', staticPath: '/data-deletion.html', icon: Trash2 },
  { id: 'disclaimer', label: 'Disclaimer', staticPath: '/disclaimer.html', icon: AlertTriangle },
  { id: 'store-checklist', label: 'Play Store & AdMob', icon: Smartphone },
];

export const LegalComplianceView: React.FC<LegalComplianceViewProps> = ({ initialTab = 'privacy-policy' }) => {
  const { user, savedCalculations, clearAllMyCalculationsAndLocalData, showToast } = useApp();
  const [tab, setTab] = useState<LegalTabId>(initialTab);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://your-app-domain.com';

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      showToast('Copied to clipboard');
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      showToast('Unable to copy');
    }
  };

  const handleDeleteAll = async () => {
    setDeleting(true);
    try {
      const removed = await clearAllMyCalculationsAndLocalData();
      setConfirmDelete(false);
      showToast(`Cleared ${removed} saved calculation(s) and local cache.`);
    } finally {
      setDeleting(false);
    }
  };

  const activeMeta = TABS.find((t) => t.id === tab)!;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-medium text-blue-700 dark:text-blue-400">
            Google Play Store &amp; App Store Compliance · Effective Dec 22, 2026
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Legal, Privacy &amp; Store Readiness
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-2xl">
            Public legal policies, user account/data deletion controls, Google Play Data Safety answers, and official AdMob test ad unit IDs.
          </p>
        </div>

        {activeMeta.staticPath && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => copyText(tab, `${origin}${activeMeta.staticPath}`)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-700 dark:text-slate-300 hover:border-blue-500 transition-colors"
            >
              {copiedKey === tab ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              Copy Public URL
            </button>
            <a
              href={activeMeta.staticPath}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-blue-700 text-white rounded-lg hover:bg-blue-800 transition-colors"
            >
              Standalone HTML <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-fit max-w-full">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                active
                  ? 'bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Content Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
        {tab === 'privacy-policy' && (
          <div className="space-y-5">
            <div className="pb-4 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Privacy Policy</h2>
              <p className="text-xs text-slate-500 mt-1">
                Electro Calc Pro · Effective Date: December 22, 2026 · Contact: {ADMOB_CONFIG.supportEmail}
              </p>
            </div>

            <p>
              This Privacy Policy describes how <strong>Electro Calc Pro</strong> collects, uses, stores, and protects your data across our web app, Progressive Web App (PWA), and Android/iOS mobile distributions on Google Play Store and Apple App Store.
            </p>

            <section className="space-y-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">1. Data We Collect &amp; Purpose</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-200">
                      <th className="text-left p-2.5 border border-slate-200 dark:border-slate-800">Data Type</th>
                      <th className="text-left p-2.5 border border-slate-200 dark:border-slate-800">Purpose</th>
                      <th className="text-left p-2.5 border border-slate-200 dark:border-slate-800">Third-Party Sharing</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="p-2.5 border border-slate-200 dark:border-slate-800 font-medium text-slate-900 dark:text-white">Google Account (Name, Email, Photo)</td>
                      <td className="p-2.5 border border-slate-200 dark:border-slate-800">Optional sign-in, cross-device sync, Pro plan &amp; admin access</td>
                      <td className="p-2.5 border border-slate-200 dark:border-slate-800">Google Firebase Authentication</td>
                    </tr>
                    <tr>
                      <td className="p-2.5 border border-slate-200 dark:border-slate-800 font-medium text-slate-900 dark:text-white">Saved Calculations &amp; Notes</td>
                      <td className="p-2.5 border border-slate-200 dark:border-slate-800">User engineering history, search &amp; PDF exports</td>
                      <td className="p-2.5 border border-slate-200 dark:border-slate-800">Google Cloud Firestore (private owner-scoped)</td>
                    </tr>
                    <tr>
                      <td className="p-2.5 border border-slate-200 dark:border-slate-800 font-medium text-slate-900 dark:text-white">App Preferences &amp; Favourites</td>
                      <td className="p-2.5 border border-slate-200 dark:border-slate-800">Language (EN/HI/MR), theme, favourite tools</td>
                      <td className="p-2.5 border border-slate-200 dark:border-slate-800">None</td>
                    </tr>
                    <tr>
                      <td className="p-2.5 border border-slate-200 dark:border-slate-800 font-medium text-slate-900 dark:text-white">Advertising ID &amp; Diagnostics</td>
                      <td className="p-2.5 border border-slate-200 dark:border-slate-800">Serving ads to free-tier mobile users via Google AdMob</td>
                      <td className="p-2.5 border border-slate-200 dark:border-slate-800">Google Mobile Ads (AdMob)</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-slate-500">All electrical calculators work offline without creating an account.</p>
            </section>

            <section className="space-y-1.5">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">2. Google AdMob &amp; Consent</h3>
              <p>
                Free-tier mobile builds use <strong>Google AdMob</strong> to display banner and interstitial ads. AdMob may process device Advertising IDs, IP-derived approximate location, and ad interaction metrics under Google’s Privacy Policy. Pro/Admin subscribers see no ads. You can switch between <strong>Personalized</strong> and <strong>Non-Personalized (NPA)</strong> ads via the <em>Ad Choices</em> control below the app banner.
              </p>
            </section>

            <section className="space-y-1.5">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">3. Security, Children &amp; User Rights</h3>
              <ul className="list-disc pl-5 space-y-1">
                <li>All data in transit is encrypted via HTTPS/TLS; Firestore records are locked by owner-scoped Security Rules.</li>
                <li>Intended for professionals and students aged 13+. We do not knowingly collect data from children under 13.</li>
                <li>Compliant with GDPR, CCPA, and India’s DPDP Act 2023. You may request access, export, or deletion at any time via the <strong>Data Deletion</strong> tab or by emailing <strong>{ADMOB_CONFIG.supportEmail}</strong>.</li>
              </ul>
            </section>
          </div>
        )}

        {tab === 'terms' && (
          <div className="space-y-5">
            <div className="pb-4 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Terms of Service</h2>
              <p className="text-xs text-slate-500 mt-1">
                Electro Calc Pro · Effective Date: December 22, 2026
              </p>
            </div>

            <section className="space-y-1.5">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">1. License &amp; Acceptable Use</h3>
              <p>
                You are granted a limited, non-exclusive, revocable license to use Electro Calc Pro for educational, commercial, and field-reference engineering calculations. You may not reverse engineer, tamper with cloud endpoints, or redistribute modified copies.
              </p>
            </section>

            <section className="space-y-1.5">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">2. Engineering Reference Disclaimer</h3>
              <p>
                All calculator outputs are indicative estimates only. Final motor protection, cable sizing, busbar design, harmonic filtering, and solar PV installations must be verified by a licensed electrical engineer against site conditions and local standards (IS, IEC, IEEE, CEA, NEC).
              </p>
            </section>

            <section className="space-y-1.5">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">3. Pro Subscriptions &amp; Advertisements</h3>
              <p>
                Free-tier users may see ads served via Google AdMob. Optional Pro plans remove ads and expand cloud history limits. Subscription requests and billing inquiries are handled directly via <strong>{ADMOB_CONFIG.supportEmail}</strong>.
              </p>
            </section>

            <section className="space-y-1.5">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">4. Limitation of Liability</h3>
              <p>
                To the maximum extent permitted by law, Electro Calc Pro and its developer are not liable for equipment damage, electrical injury, outages, or financial loss resulting from unverified reliance on app outputs.
              </p>
            </section>
          </div>
        )}

        {tab === 'data-deletion' && (
          <div className="space-y-6">
            <div className="pb-4 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Account &amp; Data Deletion</h2>
              <p className="text-xs text-slate-500 mt-1">
                Required by Google Play Store User Data &amp; Account Deletion Policy
              </p>
            </div>

            {/* Instant In-App Cleanup */}
            <div className="p-5 rounded-xl bg-red-50/60 dark:bg-red-950/20 border border-red-200 dark:border-red-900/60 space-y-3">
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-red-900 dark:text-red-300">
                    Option 1: Clear All Saved Calculations &amp; Local Cache (Instant)
                  </h3>
                  <p className="text-xs text-red-900/80 dark:text-red-200/80">
                    Deletes your {savedCalculations.length} saved calculation record(s){user ? ' from Cloud Firestore' : ''} and clears local device preferences, offline cache, and ad consent settings.
                  </p>
                </div>
                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete My Saved Data
                  </button>
                ) : (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={handleDeleteAll}
                      className="px-3.5 py-2 text-xs font-semibold bg-red-700 text-white rounded-lg disabled:opacity-60"
                    >
                      {deleting ? 'Deleting...' : 'Confirm Permanent Delete'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="px-3 py-2 text-xs font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Email Full Account Deletion */}
            <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Option 2: Request Complete Account Deletion via Email
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                To permanently remove your Google Sign-In profile record, account metadata, and any subscription request history from our servers (completed within 7 business days), email us from your registered account address:
              </p>
              <a
                href={`mailto:${ADMOB_CONFIG.supportEmail}?subject=${encodeURIComponent('Electro Calc Pro - Account & Data Deletion Request')}&body=${encodeURIComponent(`Please permanently delete my Electro Calc Pro account and all associated cloud data.\n\nRegistered Email: ${user?.email ?? ''}`)}`}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-blue-700 text-white rounded-lg hover:bg-blue-800 transition-colors"
              >
                <Mail className="w-3.5 h-3.5" />
                Request Account Deletion ({ADMOB_CONFIG.supportEmail})
              </a>
            </div>
          </div>
        )}

        {tab === 'disclaimer' && (
          <div className="space-y-5">
            <div className="pb-4 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Electrical Engineering Disclaimer</h2>
            </div>

            <div className="p-4 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 flex items-start gap-3 text-xs text-amber-950 dark:text-amber-200">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700 dark:text-amber-400" />
              <span>
                All outputs from Electro Calc Pro are preliminary engineering estimates for reference and educational use only. Final designs, switchgear ratings, and protection settings must be verified and stamped by a licensed electrical engineer.
              </span>
            </div>

            <ul className="list-disc pl-5 space-y-2 text-xs sm:text-sm">
              <li><strong>Standards Basis:</strong> IS 732, IS 3961, IS 1554, IS 7098, IS 8084, IS 1180, IS 12615, IS 13340, IS 16221, IEC 60364, IEC 60034, IEC 62548, IEEE 519-2022, IEEE C57.110, DIN 43671, and CEA Safety Regulations.</li>
              <li><strong>Harmonics &amp; Filters:</strong> Always confirm distortion spectra on site with a Class-A Power Quality Analyzer (PQA) before procuring Active Harmonic Filters or detuned reactors.</li>
              <li><strong>Solar PV &amp; Batteries:</strong> Validate structural roof load, shading, cold-temperature open-circuit voltage (Voc), SPDs, earthing, and local utility net-metering approvals.</li>
              <li><strong>Cables &amp; Busbars:</strong> Confirm actual vendor datasheets, grouping, soil thermal resistivity, enclosure IP ventilation, and prospective short-circuit fault level (kA).</li>
            </ul>
          </div>
        )}

        {tab === 'store-checklist' && (
          <div className="space-y-6">
            <div className="pb-4 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Google Play Store &amp; AdMob Integration Guide
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Ready-to-paste URLs, Data Safety answers, and official Google AdMob test IDs.
              </p>
            </div>

            {/* Static Public URLs */}
            <div className="space-y-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                1. Public Static Legal URLs (for Play Console &amp; App Store Connect)
              </h3>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                {[
                  { label: 'Privacy Policy URL', path: '/privacy-policy.html' },
                  { label: 'Terms of Service URL', path: '/terms-of-service.html' },
                  { label: 'Account / Data Deletion URL', path: '/data-deletion.html' },
                  { label: 'Engineering Disclaimer URL', path: '/disclaimer.html' },
                ].map((u) => {
                  const full = `${origin}${u.path}`;
                  return (
                    <div key={u.path} className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50/50 dark:bg-slate-950/50">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 dark:text-white">{u.label}</div>
                        <div className="text-[11px] font-mono text-slate-500 truncate">{full}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyText(u.path, full)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shrink-0"
                      >
                        {copiedKey === u.path ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                        Copy URL
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Official AdMob Test IDs */}
            <div className="space-y-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                2. Google AdMob Test IDs (Active in App)
              </h3>
              <p className="text-xs text-slate-500">
                Use these official Google test IDs during development and review. Wrap this web app using <strong>Capacitor</strong> (<code>@capacitor-community/admob</code>) or <strong>TWA</strong> to serve native Android/iOS AdMob SDK ads. Replace with your real AdMob IDs only after publishing.
              </p>
              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse font-mono">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-950 font-sans">
                      <th className="text-left p-2.5 border border-slate-200 dark:border-slate-800">Identifier</th>
                      <th className="text-left p-2.5 border border-slate-200 dark:border-slate-800">Android Test ID</th>
                      <th className="text-left p-2.5 border border-slate-200 dark:border-slate-800">iOS Test ID</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="p-2.5 border border-slate-200 dark:border-slate-800 font-sans font-medium">App ID</td>
                      <td className="p-2.5 border border-slate-200 dark:border-slate-800">{ADMOB_CONFIG.appIdAndroid}</td>
                      <td className="p-2.5 border border-slate-200 dark:border-slate-800">{ADMOB_CONFIG.appIdIos}</td>
                    </tr>
                    <tr>
                      <td className="p-2.5 border border-slate-200 dark:border-slate-800 font-sans font-medium">Banner Unit</td>
                      <td className="p-2.5 border border-slate-200 dark:border-slate-800">{ADMOB_CONFIG.bannerUnitIdAndroid}</td>
                      <td className="p-2.5 border border-slate-200 dark:border-slate-800">{ADMOB_CONFIG.bannerUnitIdIos}</td>
                    </tr>
                    <tr>
                      <td className="p-2.5 border border-slate-200 dark:border-slate-800 font-sans font-medium">Interstitial Unit</td>
                      <td className="p-2.5 border border-slate-200 dark:border-slate-800">{ADMOB_CONFIG.interstitialUnitIdAndroid}</td>
                      <td className="p-2.5 border border-slate-200 dark:border-slate-800">{ADMOB_CONFIG.interstitialUnitIdIos}</td>
                    </tr>
                    <tr>
                      <td className="p-2.5 border border-slate-200 dark:border-slate-800 font-sans font-medium">Rewarded Unit</td>
                      <td className="p-2.5 border border-slate-200 dark:border-slate-800">{ADMOB_CONFIG.rewardedUnitIdAndroid}</td>
                      <td className="p-2.5 border border-slate-200 dark:border-slate-800">{ADMOB_CONFIG.rewardedUnitIdIos}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Play Console Data Safety Answers */}
            <div className="space-y-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                3. Google Play Console Declarations Summary
              </h3>
              <ul className="list-disc pl-5 space-y-1.5 text-xs">
                <li><strong>Contains Ads:</strong> Yes (Google AdMob for free tier; ad-free for Pro subscribers).</li>
                <li><strong>Advertising ID:</strong> Yes — used for advertising/marketing via AdMob SDK in native Android builds.</li>
                <li><strong>Data Safety — Collected:</strong> Name, Email Address (optional Google Sign-In), User IDs, App Interactions / Diagnostics (AdMob), User-saved Calculation Content.</li>
                <li><strong>Data Encrypted in Transit:</strong> Yes (HTTPS/TLS).</li>
                <li><strong>User Can Request Data Deletion:</strong> Yes — link to <code>/data-deletion.html</code>.</li>
                <li><strong>Target Audience:</strong> 13+ / Professionals &amp; Students (not designed for children under 13).</li>
                <li><strong>App Category / Content Rating:</strong> Productivity / Tools · Everyone (PEGI 3 / USK 0).</li>
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
