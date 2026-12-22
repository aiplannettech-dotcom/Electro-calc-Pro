import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut as fbSignOut, User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testFirestoreConnection,
} from '../firebase';
import { DEFAULT_FORMULAS } from '../engine/formulaLibrary';
import { DEFAULT_PRICING_CONFIG, DEFAULT_STANDARDS_CONFIG } from '../engine/standardsData';
import {
  FormulaEntry,
  Language,
  PricingConfig,
  SavedCalculation,
  StandardsConfig,
  UserProfile,
} from '../types/electro';

interface AppContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  isAdmin: boolean;
  isPremium: boolean;
  planDaysRemaining: number | null;
  isPlanExpired: boolean;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  language: Language;
  setLanguage: (lang: Language) => void;
  pricing: PricingConfig;
  standards: StandardsConfig;
  formulas: FormulaEntry[];
  savedCalculations: SavedCalculation[];
  favorites: string[];
  toggleFavorite: (calcId: string) => Promise<void>;
  saveCalculation: (entry: Omit<SavedCalculation, 'id' | 'ownerId' | 'createdAtMs'>) => Promise<{ ok: boolean; reason?: string }>;
  deleteSavedCalculation: (id: string) => Promise<void>;
  clearAllMyCalculationsAndLocalData: () => Promise<number>;
  updateSavedNote: (id: string, notes: string) => Promise<void>;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshPublicConfig: () => Promise<void>;
  refreshSavedCalculations: () => Promise<void>;
  refreshFormulas: () => Promise<void>;
  toast: string | null;
  showToast: (msg: string) => void;
  isOnline: boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

const LS_THEME = 'ecp_theme';
const LS_LANG = 'ecp_lang';
const LS_FAVS = 'ecp_favorites';
const LS_PRICING = 'ecp_pricing';
const LS_STANDARDS = 'ecp_standards';
const LS_OFFLINE_SAVED = 'ecp_saved_calcs';

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [adminDocExists, setAdminDocExists] = useState(false);

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem(LS_THEME);
    return saved === 'dark' ? 'dark' : 'light';
  });
  const [language, setLanguageState] = useState<Language>('en');

  const [pricing, setPricing] = useState<PricingConfig>(() => readJson(LS_PRICING, DEFAULT_PRICING_CONFIG));
  const [standards, setStandards] = useState<StandardsConfig>(() => readJson(LS_STANDARDS, DEFAULT_STANDARDS_CONFIG));
  const [formulas, setFormulas] = useState<FormulaEntry[]>(DEFAULT_FORMULAS);
  const [savedCalculations, setSavedCalculations] = useState<SavedCalculation[]>(() => readJson(LS_OFFLINE_SAVED, []));
  const [favorites, setFavorites] = useState<string[]>(() => readJson(LS_FAVS, ['motor', 'aluminium-cable', 'copper-cable', 'voltage-drop']));
  const [toast, setToast] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2600);
  }, []);

  // Online/offline listeners
  useEffect(() => {
    const on = () => setIsOnline(true);
    const off = () => setIsOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    localStorage.setItem(LS_THEME, theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const setLanguage = useCallback(
    (lang: Language) => {
      setLanguageState(lang);
      localStorage.setItem(LS_LANG, lang);
      if (user && profile) {
        updateDoc(doc(db, 'users', user.uid), {
          preferredLanguage: lang,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
    },
    [user, profile]
  );

  // Boot connection check & public config
  const refreshPublicConfig = useCallback(async () => {
    try {
      const pSnap = await getDoc(doc(db, 'config', 'pricing'));
      if (pSnap.exists()) {
        const d = pSnap.data() as PricingConfig;
        const merged: PricingConfig = {
          monthlyPriceInr: Number(d.monthlyPriceInr ?? DEFAULT_PRICING_CONFIG.monthlyPriceInr),
          yearlyPriceInr: Number(d.yearlyPriceInr ?? DEFAULT_PRICING_CONFIG.yearlyPriceInr),
          currency: d.currency === 'USD' ? 'USD' : 'INR',
          freeHistoryLimit: Number(d.freeHistoryLimit ?? DEFAULT_PRICING_CONFIG.freeHistoryLimit),
          premiumHeadline: String(d.premiumHeadline ?? DEFAULT_PRICING_CONFIG.premiumHeadline),
          upiId: String(d.upiId ?? DEFAULT_PRICING_CONFIG.upiId ?? 'samadhan.psutar-1@okhdfcbank'),
          upiPayeeName: String(d.upiPayeeName ?? DEFAULT_PRICING_CONFIG.upiPayeeName ?? 'Samadhan Sutar'),
        };
        setPricing(merged);
        localStorage.setItem(LS_PRICING, JSON.stringify(merged));
      }
    } catch {
      // Offline or unseeded: keep default/cached pricing
    }

    try {
      const sSnap = await getDoc(doc(db, 'config', 'standards'));
      if (sSnap.exists()) {
        const d = sSnap.data() as StandardsConfig;
        const merged: StandardsConfig = {
          ...DEFAULT_STANDARDS_CONFIG,
          ...d,
          copperAmpacityOverrides: d.copperAmpacityOverrides ?? {},
          aluminiumAmpacityOverrides: d.aluminiumAmpacityOverrides ?? {},
        };
        setStandards(merged);
        localStorage.setItem(LS_STANDARDS, JSON.stringify(merged));
      }
    } catch {
      // Offline or unseeded: keep default/cached standards
    }
  }, []);

  const refreshFormulas = useCallback(async () => {
    try {
      const snap = await getDocs(query(collection(db, 'formulas'), limit(100)));
      if (!snap.empty) {
        const remote = snap.docs.map((d) => d.data() as FormulaEntry);
        const byId = new Map<string, FormulaEntry>();
        for (const f of DEFAULT_FORMULAS) byId.set(f.formulaId, f);
        for (const f of remote) byId.set(f.formulaId, f);
        setFormulas(Array.from(byId.values()));
      } else {
        setFormulas(DEFAULT_FORMULAS);
      }
    } catch {
      setFormulas(DEFAULT_FORMULAS);
    }
  }, []);

  useEffect(() => {
    testFirestoreConnection();
    refreshPublicConfig();
    refreshFormulas();
  }, [refreshPublicConfig, refreshFormulas]);

  const refreshSavedCalculations = useCallback(async (uidOverride?: string) => {
    const uid = uidOverride ?? auth.currentUser?.uid;
    if (!uid) return;
    try {
      const q = query(
        collection(db, 'calculations'),
        where('ownerId', '==', uid),
        orderBy('createdAt', 'desc'),
        limit(100)
      );
      const snap = await getDocs(q);
      const items: SavedCalculation[] = snap.docs.map((d) => {
        const data = d.data();
        const ts = data.createdAt?.toMillis ? data.createdAt.toMillis() : Date.now();
        return {
          id: d.id,
          ownerId: data.ownerId,
          calculatorId: data.calculatorId,
          calculatorTitle: data.calculatorTitle,
          summary: data.summary,
          notes: data.notes ?? '',
          formula: data.formula ?? '',
          standardRef: data.standardRef ?? '',
          inputs: data.inputs ?? {},
          results: data.results ?? {},
          createdAtMs: ts,
        };
      });
      setSavedCalculations(items);
      localStorage.setItem(LS_OFFLINE_SAVED, JSON.stringify(items));
    } catch (error) {
      // If index not ready, fall back to unordered query
      try {
        const q2 = query(collection(db, 'calculations'), where('ownerId', '==', uid), limit(100));
        const snap = await getDocs(q2);
        const items: SavedCalculation[] = snap.docs
          .map((d) => {
            const data = d.data();
            const ts = data.createdAt?.toMillis ? data.createdAt.toMillis() : Date.now();
            return {
              id: d.id,
              ownerId: data.ownerId,
              calculatorId: data.calculatorId,
              calculatorTitle: data.calculatorTitle,
              summary: data.summary,
              notes: data.notes ?? '',
              formula: data.formula ?? '',
              standardRef: data.standardRef ?? '',
              inputs: data.inputs ?? {},
              results: data.results ?? {},
              createdAtMs: ts,
            };
          })
          .sort((a, b) => b.createdAtMs - a.createdAtMs);
        setSavedCalculations(items);
        localStorage.setItem(LS_OFFLINE_SAVED, JSON.stringify(items));
      } catch (err2) {
        console.warn('Unable to load calculations:', error, err2);
      }
    }
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setUser(fbUser);
      if (!fbUser) {
        setProfile(null);
        setAdminDocExists(false);
        setAuthReady(true);
        return;
      }

      try {
        // Check admin record
        try {
          const adminSnap = await getDoc(doc(db, 'admins', fbUser.uid));
          setAdminDocExists(adminSnap.exists());
        } catch {
          setAdminDocExists(false);
        }

        const userRef = doc(db, 'users', fbUser.uid);
        const snap = await getDoc(userRef);
        if (snap.exists()) {
          const p = snap.data() as UserProfile;
          setProfile(p);
          if (Array.isArray(p.favorites)) {
            setFavorites(p.favorites);
            localStorage.setItem(LS_FAVS, JSON.stringify(p.favorites));
          }
          setLanguageState('en');
          localStorage.setItem(LS_LANG, 'en');
        } else {
          // Create new profile matching blueprint exactly
          const newProfile = {
            uid: fbUser.uid,
            displayName: (fbUser.displayName || 'Engineer').slice(0, 100),
            email: (fbUser.email || '').slice(0, 160),
            photoURL: (fbUser.photoURL || '').slice(0, 500),
            role: 'user' as const,
            plan: 'free' as const,
            planBillingCycle: 'none' as const,
            preferredLanguage: language,
            favorites: favorites.slice(0, 35),
            savedCount: 0,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(userRef, newProfile);
          setProfile({ ...newProfile });
        }

        await refreshSavedCalculations(fbUser.uid);
      } catch (err) {
        console.warn('Auth profile sync warning:', err);
      } finally {
        setAuthReady(true);
      }
    });
    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isAdmin =
    Boolean(user?.emailVerified) &&
    (user?.email === BOOTSTRAPPED_ADMIN_EMAIL || adminDocExists || profile?.role === 'admin');

  const nowMs = Date.now();
  const expiresAtMs = profile?.planExpiresAtMs && profile.planExpiresAtMs > 0 ? profile.planExpiresAtMs : null;
  const isPlanExpired = Boolean(profile?.plan === 'premium' && expiresAtMs !== null && expiresAtMs <= nowMs);
  const planDaysRemaining =
    profile?.plan === 'premium' && expiresAtMs !== null
      ? Math.max(0, Math.ceil((expiresAtMs - nowMs) / (1000 * 60 * 60 * 24)))
      : null;

  const isPremium = isAdmin || (profile?.plan === 'premium' && !isPlanExpired);

  const signIn = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Signed in successfully');
    } catch (err) {
      showToast('Sign-in cancelled or blocked');
      console.warn(err);
    }
  }, [showToast]);

  const signOut = useCallback(async () => {
    await fbSignOut(auth);
    setProfile(null);
    setAdminDocExists(false);
    showToast('Signed out');
  }, [showToast]);

  const toggleFavorite = useCallback(
    async (calcId: string) => {
      const next = favorites.includes(calcId)
        ? favorites.filter((id) => id !== calcId)
        : [calcId, ...favorites].slice(0, 35);
      setFavorites(next);
      localStorage.setItem(LS_FAVS, JSON.stringify(next));
      if (user) {
        try {
          await updateDoc(doc(db, 'users', user.uid), {
            favorites: next,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
        }
      }
    },
    [favorites, user]
  );

  const saveCalculation = useCallback(
    async (entry: Omit<SavedCalculation, 'id' | 'ownerId' | 'createdAtMs'>): Promise<{ ok: boolean; reason?: string }> => {
      if (!isPremium && savedCalculations.length >= pricing.freeHistoryLimit) {
        return {
          ok: false,
          reason: `Free plan allows up to ${pricing.freeHistoryLimit} saved calculations. Upgrade to Pro for unlimited history.`,
        };
      }

      const id = `calc_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const localItem: SavedCalculation = {
        ...entry,
        id,
        ownerId: user?.uid ?? 'local',
        createdAtMs: Date.now(),
      };

      if (!user || !isOnline) {
        const next = [localItem, ...savedCalculations].slice(0, 100);
        setSavedCalculations(next);
        localStorage.setItem(LS_OFFLINE_SAVED, JSON.stringify(next));
        showToast(user ? 'Saved offline (local cache)' : 'Saved locally (sign in to sync)');
        return { ok: true };
      }

      try {
        const payload = {
          ownerId: user.uid,
          calculatorId: entry.calculatorId.replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 64),
          calculatorTitle: entry.calculatorTitle.slice(0, 120),
          summary: entry.summary.slice(0, 300),
          notes: (entry.notes || '').slice(0, 500),
          formula: (entry.formula || '').slice(0, 400),
          standardRef: (entry.standardRef || '').slice(0, 160),
          inputs: entry.inputs,
          results: entry.results,
          createdAt: serverTimestamp(),
        };
        await setDoc(doc(db, 'calculations', id), payload);
        const next = [localItem, ...savedCalculations];
        setSavedCalculations(next);
        localStorage.setItem(LS_OFFLINE_SAVED, JSON.stringify(next));
        updateDoc(doc(db, 'users', user.uid), {
          savedCount: next.length,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
        showToast('Saved to cloud history');
        return { ok: true };
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `calculations/${id}`);
      }
    },
    [isPremium, isOnline, pricing.freeHistoryLimit, savedCalculations, showToast, user]
  );

  const deleteSavedCalculation = useCallback(
    async (id: string) => {
      const next = savedCalculations.filter((c) => c.id !== id);
      setSavedCalculations(next);
      localStorage.setItem(LS_OFFLINE_SAVED, JSON.stringify(next));
      if (user && !id.startsWith('local_') && isOnline) {
        try {
          await deleteDoc(doc(db, 'calculations', id));
        } catch {
          // ignore if local-only
        }
      }
      showToast('Calculation removed');
    },
    [isOnline, savedCalculations, showToast, user]
  );

  const clearAllMyCalculationsAndLocalData = useCallback(async (): Promise<number> => {
    const count = savedCalculations.length;
    if (user && isOnline) {
      for (const item of savedCalculations) {
        if (!item.id.startsWith('local_')) {
          try {
            await deleteDoc(doc(db, 'calculations', item.id));
          } catch {
            // continue clearing remaining entries
          }
        }
      }
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          savedCount: 0,
          favorites: [],
          updatedAt: serverTimestamp(),
        });
      } catch {
        // ignore if offline or permissions changed
      }
    }
    setSavedCalculations([]);
    setFavorites([]);
    try {
      localStorage.removeItem(LS_OFFLINE_SAVED);
      localStorage.removeItem(LS_FAVS);
      localStorage.removeItem(LS_THEME);
      localStorage.removeItem(LS_LANG);
      localStorage.removeItem(LS_PRICING);
      localStorage.removeItem(LS_STANDARDS);
      localStorage.removeItem('ecp_ad_consent_mode');
    } catch {
      // ignore storage errors
    }
    return count;
  }, [isOnline, savedCalculations, user]);

  const updateSavedNote = useCallback(
    async (id: string, notes: string) => {
      const trimmed = notes.slice(0, 500);
      const next = savedCalculations.map((c) => (c.id === id ? { ...c, notes: trimmed } : c));
      setSavedCalculations(next);
      localStorage.setItem(LS_OFFLINE_SAVED, JSON.stringify(next));
      if (user && isOnline) {
        try {
          await updateDoc(doc(db, 'calculations', id), { notes: trimmed });
          showToast('Note updated');
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `calculations/${id}`);
        }
      }
    },
    [isOnline, savedCalculations, showToast, user]
  );

  return (
    <AppContext.Provider
      value={{
        user,
        profile,
        authReady,
        isAdmin,
        isPremium,
        planDaysRemaining,
        isPlanExpired,
        theme,
        toggleTheme,
        language,
        setLanguage,
        pricing,
        standards,
        formulas,
        savedCalculations,
        favorites,
        toggleFavorite,
        saveCalculation,
        deleteSavedCalculation,
        clearAllMyCalculationsAndLocalData,
        updateSavedNote,
        signIn,
        signOut,
        refreshPublicConfig,
        refreshSavedCalculations: () => refreshSavedCalculations(),
        refreshFormulas,
        toast,
        showToast,
        isOnline,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
