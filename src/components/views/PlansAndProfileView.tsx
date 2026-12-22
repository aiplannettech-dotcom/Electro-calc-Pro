import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  Check,
  CreditCard,
  FileText,
  LogOut,
  QrCode,
  ShieldCheck,
  Star,
  Trash2,
} from 'lucide-react';
import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../firebase';
import { useApp } from '../../context/AppContext';
import { NavSectionId, SubscriptionRequest } from '../../types/electro';
import {
  AdConsentMode,
  getStoredAdConsent,
  setStoredAdConsent,
} from '../../config/admobConfig';
import { UpiPaymentModal } from '../UpiPaymentModal';

interface PlansAndProfileViewProps {
  mode: 'plans' | 'profile';
  onNavigate?: (section: NavSectionId) => void;
  onOpenLegal?: (tab: 'privacy-policy' | 'terms' | 'data-deletion' | 'disclaimer' | 'store-checklist') => void;
}

export const PlansAndProfileView: React.FC<PlansAndProfileViewProps> = ({
  mode,
  onNavigate,
  onOpenLegal,
}) => {
  const {
    user,
    profile,
    isAdmin,
    isPremium,
    planDaysRemaining,
    isPlanExpired,
    pricing,
    signIn,
    signOut,
    showToast,
    savedCalculations,
    favorites,
  } = useApp();
  const [billing, setBilling] = useState<'monthly' | 'yearly'>('yearly');
  const [upiModalOpen, setUpiModalOpen] = useState(false);
  const [myRequests, setMyRequests] = useState<SubscriptionRequest[]>([]);
  const [adConsent, setAdConsent] = useState<AdConsentMode>(() => getStoredAdConsent());

  const loadMyRequests = async () => {
    if (!user) return;
    try {
      const q = query(
        collection(db, 'subscriptionRequests'),
        where('ownerId', '==', user.uid),
        limit(10)
      );
      const snap = await getDocs(q);
      setMyRequests(
        snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: data.ownerId,
            userEmail: data.userEmail,
            displayName: data.displayName,
            billingCycle: data.billingCycle,
            amountInr: data.amountInr,
            status: data.status,
            transactionNote: data.transactionNote,
            proofImageDataUrl: data.proofImageDataUrl,
            createdAtMs: data.createdAt?.toMillis ? data.createdAt.toMillis() : Date.now(),
          };
        })
      );
    } catch {
      // ignore if offline
    }
  };

  useEffect(() => {
    loadMyRequests();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.uid]);

  const handleOpenUpiCheckout = async () => {
    if (!user) {
      await signIn();
      return;
    }
    setUpiModalOpen(true);
  };

  const handleSubmitUpiProof = async (
    formattedNote: string,
    proofImageDataUrl?: string
  ): Promise<boolean> => {
    if (!user) {
      await signIn();
      return false;
    }
    try {
      const id = `sub_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const amountInr = billing === 'yearly' ? pricing.yearlyPriceInr : pricing.monthlyPriceInr;
      const payload: Record<string, unknown> = {
        ownerId: user.uid,
        userEmail: (user.email || '').slice(0, 160),
        displayName: (user.displayName || 'Engineer').slice(0, 100),
        billingCycle: billing,
        amountInr,
        status: 'pending',
        transactionNote: formattedNote.slice(0, 240),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (proofImageDataUrl && proofImageDataUrl.length <= 200000) {
        payload.proofImageDataUrl = proofImageDataUrl;
      }
      await setDoc(doc(db, 'subscriptionRequests', id), payload);
      showToast('Payment proof submitted for admin verification');
      await loadMyRequests();
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'subscriptionRequests');
      return false;
    }
  };

  const handleAdConsentChange = (next: AdConsentMode) => {
    setAdConsent(next);
    setStoredAdConsent(next);
    showToast(next === 'personalized' ? 'Ad preference: Personalized' : 'Ad preference: Non-personalized');
  };

  const currencySymbol = pricing.currency === 'USD' ? '$' : '₹';

  // ---------------- USER PANEL ----------------
  if (mode === 'profile') {
    const pendingRequests = myRequests.filter((r) => r.status === 'pending').length;

    return (
      <div className="space-y-6">
        {/* User Panel Header Banner */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="text-xs font-semibold text-blue-700 dark:text-blue-400">
              User Panel · Personal Engineering Workspace
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white truncate">
              {user ? user.displayName || 'Electrical Engineer' : 'Guest Engineer'}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {user
                ? `${user.email} · ${isAdmin ? 'Admin Role (Full Access)' : isPremium ? 'Pro Subscriber' : 'Free Tier'}`
                : 'Using offline local storage · Sign in to sync logs & favourites across devices'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {isAdmin && onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('admin')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-slate-900 dark:bg-indigo-600 text-white rounded-xl hover:bg-slate-800 dark:hover:bg-indigo-500 transition-colors whitespace-nowrap"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Open Admin Panel
              </button>
            )}
            {user ? (
              <button
                type="button"
                onClick={signOut}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            ) : (
              <button
                type="button"
                onClick={signIn}
                className="px-4 py-2 text-xs font-semibold bg-blue-700 text-white rounded-xl hover:bg-blue-800 transition-colors whitespace-nowrap"
              >
                Sign In with Google
              </button>
            )}
          </div>
        </div>

        {/* Plan Expiry / Renewal Reminder Banner */}
        {!isAdmin && (isPlanExpired || (isPremium && planDaysRemaining !== null && planDaysRemaining <= 7)) && (
          <div className="bg-amber-50 dark:bg-amber-950/35 border border-amber-300 dark:border-amber-800 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="text-xs text-amber-950 dark:text-amber-100 leading-relaxed">
                {isPlanExpired ? (
                  <>
                    <strong>Your Premium Pro plan has expired</strong>
                    {profile?.planExpiresAtMs ? ` on ${new Date(profile.planExpiresAtMs).toLocaleDateString()}` : ''}. Renew now to restore PDF exports, unlimited history, and ad-free tools.
                  </>
                ) : (
                  <>
                    <strong>Renewal reminder:</strong> Your Premium Pro plan expires in <strong>{planDaysRemaining} day{planDaysRemaining === 1 ? '' : 's'}</strong>
                    {profile?.planExpiresAtMs ? ` (${new Date(profile.planExpiresAtMs).toLocaleDateString()})` : ''}.
                  </>
                )}
              </div>
            </div>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('plans')}
                className="px-4 py-2 text-xs font-semibold bg-amber-700 hover:bg-amber-800 text-white rounded-xl whitespace-nowrap shrink-0"
              >
                Renew Pro
              </button>
            )}
          </div>
        )}

        {/* User Stats Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[
            { label: 'Saved Calculations', value: String(savedCalculations.length), sub: isPremium ? 'Unlimited quota' : `of ${pricing.freeHistoryLimit} free limit` },
            { label: 'Favourite Tools', value: String(favorites.length), sub: 'Pinned to dashboard' },
            {
              label: 'Active Plan',
              value: isPremium ? 'Pro' : isPlanExpired ? 'Expired' : 'Free',
              sub: isAdmin
                ? 'Administrator'
                : isPlanExpired
                ? 'Renew to unlock Pro'
                : profile?.planExpiresAtMs && profile.plan === 'premium'
                ? `Expires ${new Date(profile.planExpiresAtMs).toLocaleDateString()}`
                : profile?.planBillingCycle && profile.planBillingCycle !== 'none'
                ? `${profile.planBillingCycle} billing`
                : 'Standard tier',
            },
            { label: 'Pending Upgrades', value: String(pendingRequests), sub: pendingRequests > 0 ? 'Awaiting review' : 'No open requests' },
          ].map((s) => (
            <div
              key={s.label}
              className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4"
            >
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{s.label}</div>
              <div className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
                {s.value}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">{s.sub}</div>
            </div>
          ))}
        </div>

        {/* Quick Navigation Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[
            { title: 'Saved Logs', desc: 'View, edit notes & export PDF reports', icon: Bookmark, action: () => onNavigate?.('saved') },
            { title: 'Plans & Upgrade', desc: 'Compare Free vs Pro & manage requests', icon: CreditCard, action: () => onNavigate?.('plans') },
            { title: 'Formula Library', desc: 'Equations, units & worked examples', icon: BookOpen, action: () => onNavigate?.('formulas') },
            { title: 'Privacy & Data Deletion', desc: 'Clear local/cloud logs or delete account', icon: Trash2, action: () => onOpenLegal?.('data-deletion') },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.title}
                type="button"
                onClick={item.action}
                className="group text-left bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 hover:border-blue-500/70 ecp-card-hover flex flex-col justify-between gap-4"
              >
                <div className="w-9 h-9 rounded-xl bg-blue-600/10 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300 flex items-center justify-center">
                  <Icon className="w-4.5 h-4.5" />
                </div>
                <div className="space-y-1">
                  <div className="text-sm font-bold text-slate-900 dark:text-white flex items-center justify-between">
                    {item.title}
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 group-hover:translate-x-0.5 transition-all" />
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{item.desc}</p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Lower Split: Recent Saved Calculations + Privacy/Preferences */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">Recent Saved Calculations</h2>
              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate('saved')}
                  className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                >
                  View All
                </button>
              )}
            </div>
            {savedCalculations.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500 space-y-2">
                <p>No saved calculations yet. Run any calculator and click Save to build your log.</p>
                {onNavigate && (
                  <button
                    type="button"
                    onClick={() => onNavigate('motor')}
                    className="px-3.5 py-2 text-xs font-semibold bg-blue-700 text-white rounded-lg hover:bg-blue-800"
                  >
                    Open Motor Calculator
                  </button>
                )}
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {savedCalculations.slice(0, 5).map((c) => (
                  <div key={c.id} className="py-3 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">{c.calculatorTitle}</div>
                      <div className="text-xs text-slate-500 truncate mt-0.5">{c.summary}</div>
                    </div>
                    <span className="text-[11px] font-mono text-slate-400 shrink-0 tabular-nums">
                      {new Date(c.createdAtMs).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 space-y-4">
            {/* Ad Consent & Privacy Control */}
            {!isPremium && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 space-y-3">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">Ad Privacy Preference</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Control whether free-tier AdMob ads are personalized or non-personalized (NPA).
                </p>
                <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 dark:bg-slate-950 rounded-xl">
                  <button
                    type="button"
                    onClick={() => handleAdConsentChange('non_personalized')}
                    className={`py-2 text-xs font-semibold rounded-lg transition-colors ${
                      adConsent === 'non_personalized'
                        ? 'bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-400 shadow-xs'
                        : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    Non-Personalized
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAdConsentChange('personalized')}
                    className={`py-2 text-xs font-semibold rounded-lg transition-colors ${
                      adConsent === 'personalized'
                        ? 'bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-400 shadow-xs'
                        : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    Personalized
                  </button>
                </div>
              </div>
            )}

            {/* Upgrade Requests Log */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">Account Policies &amp; Requests</h2>
                <FileText className="w-4 h-4 text-slate-400" />
              </div>
              {myRequests.length > 0 ? (
                <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {myRequests.slice(0, 3).map((r) => (
                    <div key={r.id} className="py-2 flex items-center justify-between gap-2">
                      <span className="text-slate-600 dark:text-slate-300 capitalize">
                        {r.billingCycle} · {currencySymbol}{r.amountInr}
                      </span>
                      <span className="font-mono font-semibold uppercase text-blue-700 dark:text-blue-400">
                        {r.status}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Manage your engineering data, review terms, or export policies for store compliance.
                </p>
              )}
              <div className="flex flex-wrap gap-3 pt-1 text-xs font-medium text-blue-700 dark:text-blue-400">
                <button type="button" onClick={() => onOpenLegal?.('privacy-policy')} className="hover:underline">
                  Privacy Policy
                </button>
                <button type="button" onClick={() => onOpenLegal?.('terms')} className="hover:underline">
                  Terms
                </button>
                <button type="button" onClick={() => onOpenLegal?.('data-deletion')} className="hover:underline">
                  Data Deletion
                </button>
              </div>
            </div>

            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('home')}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 text-xs font-medium text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl hover:border-blue-500 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Calculators
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ---------------- PLANS & PRICING ----------------
  return (
    <div className="space-y-6 max-w-4xl">
      <div className="space-y-2">
        <div className="text-xs font-medium text-blue-700 dark:text-blue-400">
          Subscription Management · Admin-Controlled Pricing
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Simple plans for field electricians &amp; design engineers
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">{pricing.premiumHeadline}</p>
      </div>

      {/* Billing Cycle Toggle */}
      <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
        <button
          onClick={() => setBilling('monthly')}
          className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
            billing === 'monthly' ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Monthly Billing
        </button>
        <button
          onClick={() => setBilling('yearly')}
          className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
            billing === 'yearly' ? 'bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-400 shadow-sm' : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Yearly Billing (Best Value)
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Free Plan */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div>
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">For electricians &amp; students</div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">Free Plan</h2>
            </div>
            <div className="font-mono text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
              {currencySymbol}0 <span className="text-sm font-sans font-normal text-slate-500">/ forever</span>
            </div>
            <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
              {[
                'Motor HP / kW to current calculator',
                'Aluminium & Copper cable ampacity with derating',
                'Power, Power Factor, Load, Busbar & Solar PV',
                'Core electrical formula library & BOQ CSV export',
                `Up to ${pricing.freeHistoryLimit} saved calculation records`,
              ].map((f) => (
                <li key={f} className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
            {isPremium ? 'Included in your account' : 'Your current active plan'}
          </div>
        </div>

        {/* Premium Plan */}
        <div className="bg-white dark:bg-slate-900 border-2 border-blue-700 rounded-2xl p-6 flex flex-col justify-between space-y-6 shadow-sm">
          <div className="space-y-4">
            <div>
              <div className="text-xs font-semibold text-blue-700 dark:text-blue-400 flex items-center gap-1.5">
                <Star className="w-3.5 h-3.5 fill-current" /> For contractors &amp; consultants
              </div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">Premium Pro</h2>
            </div>
            <div className="font-mono text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
              {currencySymbol}
              {billing === 'yearly' ? pricing.yearlyPriceInr : pricing.monthlyPriceInr}
              <span className="text-sm font-sans font-normal text-slate-500">
                {' '}
                / {billing === 'yearly' ? 'year' : 'month'}
              </span>
            </div>
            <ul className="space-y-2.5 text-sm text-slate-700 dark:text-slate-200">
              {[
                'Everything in Free Plan (ad-free experience)',
                'Transformer & Generator (DG) sizing calculators',
                'Earthing, Short-Circuit, MCCB & Auto Cable Selection',
                'Unlimited cloud calculation history',
                'Branded PDF engineering report downloads',
                'Complete advanced formula library & worked examples',
              ].map((f) => (
                <li key={f} className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          </div>

          {isPremium ? (
            <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                <ShieldCheck className="w-4 h-4" />
                {isAdmin
                  ? 'Admin access enabled (all Pro tools unlocked)'
                  : 'Premium Plan is active on your account'}
              </div>
              {!isAdmin && profile?.planExpiresAtMs && (
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Valid until {new Date(profile.planExpiresAtMs).toLocaleDateString()}
                  {planDaysRemaining !== null ? ` (${planDaysRemaining} day${planDaysRemaining === 1 ? '' : 's'} remaining)` : ''}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              {isPlanExpired && (
                <div className="flex items-center gap-2 text-xs font-semibold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl px-3 py-2">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  Your previous Pro plan expired — renew below to reactivate.
                </div>
              )}
              <button
                type="button"
                onClick={handleOpenUpiCheckout}
                className="w-full py-3 text-sm font-semibold bg-blue-700 text-white rounded-xl hover:bg-blue-800 transition-colors inline-flex items-center justify-center gap-2 shadow-xs"
              >
                <QrCode className="w-4 h-4" />
                {user
                  ? `${isPlanExpired ? 'Renew via UPI QR' : 'Scan UPI QR & Pay'} ${currencySymbol}${billing === 'yearly' ? pricing.yearlyPriceInr : pricing.monthlyPriceInr}`
                  : 'Sign In to Pay via UPI QR'}
              </button>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Choose Google Pay, PhonePe, Paytm, BHIM, or any UPI app. Your Pro plan activates for {billing === 'yearly' ? '365 days' : '30 days'} after admin confirmation.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* User's upgrade request status */}
      {myRequests.length > 0 && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Your Upgrade Requests</h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {myRequests.map((r) => (
              <div key={r.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span className="font-semibold capitalize text-slate-900 dark:text-white">{r.billingCycle}</span>
                  <span className="text-slate-500"> · {currencySymbol}{r.amountInr} · {r.transactionNote}</span>
                </div>
                <span
                  className={`font-mono font-semibold uppercase shrink-0 ${
                    r.status === 'approved'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : r.status === 'rejected'
                      ? 'text-red-600 dark:text-red-400'
                      : 'text-amber-700 dark:text-amber-400'
                  }`}
                >
                  {r.status === 'pending' ? 'Pending Admin Confirmation' : r.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <UpiPaymentModal
        open={upiModalOpen}
        onClose={() => setUpiModalOpen(false)}
        billingCycle={billing}
        amount={billing === 'yearly' ? pricing.yearlyPriceInr : pricing.monthlyPriceInr}
        currency={pricing.currency}
        upiId={pricing.upiId || 'samadhan.psutar-1@okhdfcbank'}
        payeeName={pricing.upiPayeeName || 'Samadhan Sutar'}
        userEmail={user?.email ?? undefined}
        onSubmitProof={handleSubmitUpiProof}
      />
    </div>
  );
};
