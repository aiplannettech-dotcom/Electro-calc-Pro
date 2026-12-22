import React, { useEffect, useState } from 'react';
import { ExternalLink, ShieldCheck, X } from 'lucide-react';
import {
  ADMOB_CONFIG,
  AdConsentMode,
  getStoredAdConsent,
  hideNativeBanner,
  isNativeAdMobAvailable,
  setStoredAdConsent,
  showNativeTestBanner,
  showNativeTestInterstitial,
} from '../config/admobConfig';
import { useApp } from '../context/AppContext';

interface AdMobBannerSlotProps {
  onUpgrade: () => void;
  onOpenPrivacy: () => void;
}

/**
 * Policy-compliant Google AdMob Test Banner placement.
 * - Hidden automatically for Pro/Admin subscribers.
 * - Placed clearly separated below calculator workspace to avoid accidental clicks.
 * - Invokes real native AdMob plugin when wrapped with Capacitor on Android/iOS;
 *   displays Google's official labeled Test Ad preview in web browsers.
 */
export const AdMobBannerSlot: React.FC<AdMobBannerSlotProps> = ({ onUpgrade, onOpenPrivacy }) => {
  const { isPremium, showToast } = useApp();
  const [consent, setConsent] = useState<AdConsentMode>(() => getStoredAdConsent());
  const [nativeActive, setNativeActive] = useState(false);
  const [consentOpen, setConsentOpen] = useState(false);
  const [interstitialOpen, setInterstitialOpen] = useState(false);
  const [countdown, setCountdown] = useState(3);

  useEffect(() => {
    if (isPremium) {
      hideNativeBanner();
      setNativeActive(false);
      return;
    }
    if (isNativeAdMobAvailable()) {
      showNativeTestBanner(consent).then((ok) => setNativeActive(ok));
    }
    return () => {
      if (isNativeAdMobAvailable()) {
        hideNativeBanner();
      }
    };
  }, [isPremium, consent]);

  useEffect(() => {
    if (!interstitialOpen) return;
    setCountdown(3);
    const id = window.setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [interstitialOpen]);

  if (isPremium) return null;

  const handleToggleConsent = (next: AdConsentMode) => {
    setConsent(next);
    setStoredAdConsent(next);
    setConsentOpen(false);
    showToast(next === 'personalized' ? 'Ad preference: Personalized' : 'Ad preference: Non-personalized');
  };

  const handlePreviewInterstitial = async () => {
    const result = await showNativeTestInterstitial(consent);
    if (result === 'web_preview') {
      setInterstitialOpen(true);
    }
  };

  // When running natively inside Capacitor Android/iOS, native AdMob overlays the bottom edge
  if (nativeActive) {
    return (
      <div className="h-16 px-4 flex items-center justify-center text-[11px] text-slate-400">
        AdMob Test Banner Active ({ADMOB_CONFIG.bannerUnitIdAndroid})
      </div>
    );
  }

  return (
    <>
      <div className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pb-4">
        <div className="bg-slate-100/90 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <span className="inline-flex items-center px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800 rounded shrink-0">
              Test Ad
            </span>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                Google AdMob Test Banner · Nice job! Your test ad integration works.
              </div>
              <div className="text-[10.5px] font-mono text-slate-500 dark:text-slate-400 truncate mt-0.5">
                {ADMOB_CONFIG.bannerUnitIdAndroid} · {consent === 'non_personalized' ? 'NPA' : 'Personalized'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={handlePreviewInterstitial}
              className="px-2.5 py-1.5 text-[11px] font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:border-blue-500 transition-colors"
            >
              Test Interstitial
            </button>
            <button
              type="button"
              onClick={() => setConsentOpen((v) => !v)}
              className="px-2.5 py-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white inline-flex items-center gap-1"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Ad Choices
            </button>
            <button
              type="button"
              onClick={onUpgrade}
              className="px-2.5 py-1.5 text-[11px] font-semibold text-blue-700 dark:text-blue-400 hover:underline"
            >
              Remove Ads (Pro)
            </button>
          </div>
        </div>

        {/* Inline Consent Preferences Drawer */}
        {consentOpen && (
          <div className="mt-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-slate-600 dark:text-slate-400 space-y-0.5">
              <div className="font-semibold text-slate-900 dark:text-white">
                AdMob Privacy &amp; Consent Preference
              </div>
              <p>
                Choose whether native mobile builds request personalized or non-personalized ads (GDPR / DPDP).{' '}
                <button type="button" onClick={onOpenPrivacy} className="text-blue-700 dark:text-blue-400 underline">
                  Read Privacy Policy
                </button>
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleToggleConsent('non_personalized')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border ${
                  consent === 'non_personalized'
                    ? 'bg-blue-700 border-blue-700 text-white'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                Non-Personalized
              </button>
              <button
                type="button"
                onClick={() => handleToggleConsent('personalized')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border ${
                  consent === 'personalized'
                    ? 'bg-blue-700 border-blue-700 text-white'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                Personalized
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Interstitial Test Ad Preview Modal */}
      {interstitialOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="AdMob Test Interstitial Ad"
        >
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
            <div className="px-4 py-3 bg-slate-100 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="px-1.5 py-0.5 text-[10px] font-bold uppercase bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800 rounded">
                  Test Ad
                </span>
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Google AdMob Interstitial
                </span>
              </div>
              <button
                type="button"
                disabled={countdown > 0}
                onClick={() => setInterstitialOpen(false)}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 disabled:opacity-60"
              >
                {countdown > 0 ? `Close in ${countdown}s` : (
                  <>
                    <X className="w-3.5 h-3.5" /> Close
                  </>
                )}
              </button>
            </div>

            <div className="p-6 text-center space-y-4">
              <div className="w-12 h-12 mx-auto rounded-xl bg-blue-700 text-white flex items-center justify-center font-bold text-lg">
                Ad
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Sample Interstitial Test Ad
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  In a native Android or iOS build wrapped via Capacitor/TWA, this placement serves Google’s live test interstitial using the official unit ID below.
                </p>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono text-[11px] text-slate-700 dark:text-slate-300 break-all">
                {ADMOB_CONFIG.interstitialUnitIdAndroid}
              </div>
              <div className="flex items-center justify-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setInterstitialOpen(false);
                    onUpgrade();
                  }}
                  className="px-4 py-2 text-xs font-semibold bg-blue-700 text-white rounded-lg hover:bg-blue-800 transition-colors"
                >
                  Upgrade to Remove Ads
                </button>
                <a
                  href="https://developers.google.com/admob/android/test-ads"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:underline"
                >
                  AdMob Docs <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
