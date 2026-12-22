/**
 * Google AdMob Test Configuration
 *
 * Uses Google's official published test App ID and Ad Unit IDs.
 * NEVER replace with live production IDs until the app is published and
 * linked inside the Google AdMob console (prevents invalid-traffic bans).
 *
 * Reference: https://developers.google.com/admob/android/test-ads
 */

export const ADMOB_CONFIG = {
  isTesting: true,
  // Official Google AdMob Sample App IDs (for AndroidManifest.xml / Info.plist)
  appIdAndroid: 'ca-app-pub-3940256099942544~3347511713',
  appIdIos: 'ca-app-pub-3940256099942544~1458002511',

  // Official Google AdMob Test Ad Unit IDs — Android
  bannerUnitIdAndroid: 'ca-app-pub-3940256099942544/6300978111',
  interstitialUnitIdAndroid: 'ca-app-pub-3940256099942544/1033173712',
  rewardedUnitIdAndroid: 'ca-app-pub-3940256099942544/5224354917',

  // Official Google AdMob Test Ad Unit IDs — iOS
  bannerUnitIdIos: 'ca-app-pub-3940256099942544/2934735716',
  interstitialUnitIdIos: 'ca-app-pub-3940256099942544/4411468910',
  rewardedUnitIdIos: 'ca-app-pub-3940256099942544/1712485313',

  // Test developer contact & package name placeholder
  suggestedPackageId: 'com.electrocalcpro.app',
  supportEmail: 'aiplannettech@gmail.com',
} as const;

export type AdConsentMode = 'personalized' | 'non_personalized';

export const LS_AD_CONSENT_KEY = 'ecp_ad_consent_mode';

export function getStoredAdConsent(): AdConsentMode {
  try {
    const val = localStorage.getItem(LS_AD_CONSENT_KEY);
    return val === 'personalized' ? 'personalized' : 'non_personalized';
  } catch {
    return 'non_personalized';
  }
}

export function setStoredAdConsent(mode: AdConsentMode): void {
  try {
    localStorage.setItem(LS_AD_CONSENT_KEY, mode);
  } catch {
    // ignore storage errors
  }
}

interface CapacitorAdMobBridge {
  initialize?: (opts: { initializeForTesting?: boolean }) => Promise<void>;
  showBanner?: (opts: { adId: string; isTesting: boolean; npa?: boolean; position?: string }) => Promise<void>;
  hideBanner?: () => Promise<void>;
  prepareInterstitial?: (opts: { adId: string; isTesting: boolean; npa?: boolean }) => Promise<void>;
  showInterstitial?: () => Promise<void>;
  prepareRewardVideoAd?: (opts: { adId: string; isTesting: boolean; npa?: boolean }) => Promise<void>;
  showRewardVideoAd?: () => Promise<void>;
}

function getNativeAdMobPlugin(): CapacitorAdMobBridge | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    Capacitor?: { isNativePlatform?: () => boolean; Plugins?: { AdMob?: CapacitorAdMobBridge } };
  };
  if (w.Capacitor?.isNativePlatform?.() && w.Capacitor.Plugins?.AdMob) {
    return w.Capacitor.Plugins.AdMob;
  }
  return null;
}

export function isNativeAdMobAvailable(): boolean {
  return getNativeAdMobPlugin() !== null;
}

export async function showNativeTestBanner(consent: AdConsentMode): Promise<boolean> {
  const plugin = getNativeAdMobPlugin();
  if (!plugin?.showBanner) return false;
  try {
    await plugin.initialize?.({ initializeForTesting: ADMOB_CONFIG.isTesting });
    await plugin.showBanner({
      adId: ADMOB_CONFIG.bannerUnitIdAndroid,
      isTesting: ADMOB_CONFIG.isTesting,
      npa: consent === 'non_personalized',
      position: 'BOTTOM_CENTER',
    });
    return true;
  } catch (err) {
    console.warn('AdMob banner error:', err);
    return false;
  }
}

export async function hideNativeBanner(): Promise<void> {
  const plugin = getNativeAdMobPlugin();
  if (!plugin?.hideBanner) return;
  try {
    await plugin.hideBanner();
  } catch {
    // ignore
  }
}

export async function showNativeTestInterstitial(consent: AdConsentMode): Promise<'native_shown' | 'web_preview'> {
  const plugin = getNativeAdMobPlugin();
  if (!plugin?.prepareInterstitial || !plugin?.showInterstitial) {
    return 'web_preview';
  }
  try {
    await plugin.prepareInterstitial({
      adId: ADMOB_CONFIG.interstitialUnitIdAndroid,
      isTesting: ADMOB_CONFIG.isTesting,
      npa: consent === 'non_personalized',
    });
    await plugin.showInterstitial();
    return 'native_shown';
  } catch (err) {
    console.warn('AdMob interstitial error:', err);
    return 'web_preview';
  }
}
