import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CreditCard,
  Database,
  Eye,
  FileSpreadsheet,
  Plus,
  Save,
  ShieldCheck,
  Smartphone,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../firebase';
import { useApp } from '../../context/AppContext';
import { ADMOB_CONFIG } from '../../config/admobConfig';
import { STANDARD_CABLE_SIZES } from '../../engine/standardsData';
import {
  FormulaCategory,
  FormulaEntry,
  SubscriptionRequest,
  UserProfile,
} from '../../types/electro';
import { FieldLabel, inputCls, selectCls } from '../CalcShell';

export type AdminTabId = 'overview' | 'subscriptions' | 'users' | 'pricing' | 'standards' | 'formulas' | 'admob';

interface AdminDashboardViewProps {
  activeTab?: AdminTabId;
  onTabChange?: (tab: AdminTabId) => void;
  onExitToUserPanel?: () => void;
}

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  activeTab,
  onTabChange,
  onExitToUserPanel,
}) => {
  const {
    user,
    isAdmin,
    pricing,
    standards,
    formulas,
    refreshPublicConfig,
    refreshFormulas,
    showToast,
  } = useApp();

  const [internalTab, setInternalTab] = useState<AdminTabId>('overview');
  const tab = activeTab ?? internalTab;
  const setTab = (next: AdminTabId) => {
    setInternalTab(next);
    onTabChange?.(next);
  };

  // Pricing draft
  const [monthlyPrice, setMonthlyPrice] = useState(pricing.monthlyPriceInr);
  const [yearlyPrice, setYearlyPrice] = useState(pricing.yearlyPriceInr);
  const [currency, setCurrency] = useState<'INR' | 'USD'>(pricing.currency);
  const [freeLimit, setFreeLimit] = useState(pricing.freeHistoryLimit);
  const [headline, setHeadline] = useState(pricing.premiumHeadline);
  const [upiId, setUpiId] = useState(pricing.upiId ?? 'samadhan.psutar-1@okhdfcbank');
  const [upiPayeeName, setUpiPayeeName] = useState(pricing.upiPayeeName ?? 'Samadhan Sutar');

  // Standards draft
  const [stdVer, setStdVer] = useState(standards.standardsVersion);
  const [defV1, setDefV1] = useState(standards.defaultVoltage1P);
  const [defV3, setDefV3] = useState(standards.defaultVoltage3P);
  const [defPf, setDefPf] = useState(standards.defaultPowerFactor);
  const [maxVdLight] = useState(standards.maxVoltageDropLightingPct);
  const [maxVdPower, setMaxVdPower] = useState(standards.maxVoltageDropPowerPct);
  const [cuOverrides, setCuOverrides] = useState<Record<string, number>>(standards.copperAmpacityOverrides);
  const [alOverrides, setAlOverrides] = useState<Record<string, number>>(standards.aluminiumAmpacityOverrides);

  // Formula form
  const [fId, setFId] = useState('');
  const [fTitle, setFTitle] = useState('');
  const [fCat, setFCat] = useState<FormulaCategory>('cable');
  const [fEq, setFEq] = useState('');
  const [fExp, setFExp] = useState('');
  const [fEx, setFEx] = useState('');
  const [fUnits, setFUnits] = useState('');
  const [fStd, setFStd] = useState('IS 732 / IEC 60364');
  const [fPro, setFPro] = useState(false);

  // Subscriptions & Users
  const [requests, setRequests] = useState<SubscriptionRequest[]>([]);
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [previewProof, setPreviewProof] = useState<SubscriptionRequest | null>(null);

  useEffect(() => {
    if (!isAdmin) return;
    const loadAdminData = async () => {
      try {
        const rSnap = await getDocs(query(collection(db, 'subscriptionRequests'), limit(50)));
        setRequests(
          rSnap.docs.map((d) => {
            const x = d.data();
            return {
              id: d.id,
              ownerId: x.ownerId,
              userEmail: x.userEmail,
              displayName: x.displayName,
              billingCycle: x.billingCycle,
              amountInr: x.amountInr,
              status: x.status,
              transactionNote: x.transactionNote,
              proofImageDataUrl: x.proofImageDataUrl,
              createdAtMs: x.createdAt?.toMillis ? x.createdAt.toMillis() : Date.now(),
            };
          })
        );
      } catch {
        // ignore
      }
      try {
        const uSnap = await getDocs(query(collection(db, 'users'), limit(50)));
        setUsersList(uSnap.docs.map((d) => d.data() as UserProfile));
      } catch {
        // ignore
      }
    };
    loadAdminData();
  }, [isAdmin, tab]);

  if (!isAdmin || !user) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 max-w-xl mx-auto space-y-4">
        <div className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">Administrator Access Required</h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
          The Admin Panel is strictly separated from the User Panel. Sign in with the verified administrator account to manage pricing, IS/IEC standards, formulas, upgrade approvals, and user plans.
        </p>
        {onExitToUserPanel && (
          <button
            type="button"
            onClick={onExitToUserPanel}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-blue-700 text-white rounded-xl hover:bg-blue-800"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Return to User Panel
          </button>
        )}
      </div>
    );
  }

  const pendingCount = requests.filter((r) => r.status === 'pending').length;
  const proUsersCount = usersList.filter((u) => u.plan === 'premium').length;
  const currencySymbol = pricing.currency === 'USD' ? '$' : '₹';

  const savePricing = async () => {
    try {
      await setDoc(doc(db, 'config', 'pricing'), {
        monthlyPriceInr: Number(monthlyPrice),
        yearlyPriceInr: Number(yearlyPrice),
        currency,
        freeHistoryLimit: Number(freeLimit),
        premiumHeadline: headline.slice(0, 160),
        upiId: upiId.trim().slice(0, 100),
        upiPayeeName: upiPayeeName.trim().slice(0, 100),
        updatedBy: user.uid,
        updatedAt: serverTimestamp(),
      });
      await refreshPublicConfig();
      showToast('Pricing configuration published');
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, 'config/pricing');
    }
  };

  const saveStandards = async () => {
    try {
      await setDoc(doc(db, 'config', 'standards'), {
        standardsVersion: stdVer.slice(0, 64),
        copperTempRef: 40,
        aluminiumTempRef: 40,
        defaultVoltage1P: Number(defV1),
        defaultVoltage3P: Number(defV3),
        defaultFrequencyHz: 50,
        defaultPowerFactor: Number(defPf),
        maxVoltageDropLightingPct: Number(maxVdLight),
        maxVoltageDropPowerPct: Number(maxVdPower),
        copperAmpacityOverrides: cuOverrides,
        aluminiumAmpacityOverrides: alOverrides,
        updatedBy: user.uid,
        updatedAt: serverTimestamp(),
      });
      await refreshPublicConfig();
      showToast('Engineering standards database updated');
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, 'config/standards');
    }
  };

  const saveFormula = async () => {
    const cleanId = (fId.trim() || fTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-')).slice(0, 64);
    if (!cleanId || !fTitle.trim() || !fEq.trim()) {
      showToast('Provide title and equation');
      return;
    }
    try {
      await setDoc(doc(db, 'formulas', cleanId), {
        formulaId: cleanId,
        title: fTitle.trim().slice(0, 140),
        category: fCat,
        equation: fEq.trim().slice(0, 240),
        explanation: fExp.trim().slice(0, 1000),
        example: fEx.trim().slice(0, 1000),
        units: fUnits.trim().slice(0, 400),
        standardRef: fStd.trim().slice(0, 160),
        isPremium: fPro,
        updatedAt: serverTimestamp(),
      });
      await refreshFormulas();
      setFId('');
      setFTitle('');
      setFEq('');
      setFExp('');
      setFEx('');
      setFUnits('');
      showToast('Formula saved to Firestore');
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `formulas/${cleanId}`);
    }
  };

  const deleteFormula = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'formulas', id));
      await refreshFormulas();
      showToast('Formula deleted');
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `formulas/${id}`);
    }
  };

  const resolveRequest = async (req: SubscriptionRequest, status: 'approved' | 'rejected') => {
    try {
      await updateDoc(doc(db, 'subscriptionRequests', req.id), {
        status,
        transactionNote: req.transactionNote,
        updatedAt: serverTimestamp(),
      });
      if (status === 'approved') {
        const durationDays = req.billingCycle === 'yearly' ? 365 : 30;
        const planExpiresAtMs = Date.now() + durationDays * 86400000;
        await updateDoc(doc(db, 'users', req.ownerId), {
          plan: 'premium',
          planBillingCycle: req.billingCycle,
          planExpiresAtMs,
          updatedAt: serverTimestamp(),
        });
        setUsersList((prev) =>
          prev.map((u) =>
            u.uid === req.ownerId
              ? { ...u, plan: 'premium', planBillingCycle: req.billingCycle, planExpiresAtMs }
              : u
          )
        );
      }
      setRequests((prev) => prev.map((r) => (r.id === req.id ? { ...r, status } : r)));
      showToast(
        status === 'approved'
          ? `Approved — Pro active for ${req.billingCycle === 'yearly' ? '365' : '30'} days`
          : 'Request rejected'
      );
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `subscriptionRequests/${req.id}`);
    }
  };

  const toggleUserPlan = async (u: UserProfile) => {
    const nextPlan = u.plan === 'premium' ? 'free' : 'premium';
    const nextExpiry = nextPlan === 'premium' ? Date.now() + 365 * 86400000 : 0;
    const nextCycle = nextPlan === 'premium' ? 'yearly' : 'none';
    try {
      await updateDoc(doc(db, 'users', u.uid), {
        plan: nextPlan,
        planBillingCycle: nextCycle,
        planExpiresAtMs: nextExpiry,
        updatedAt: serverTimestamp(),
      });
      setUsersList((prev) =>
        prev.map((x) =>
          x.uid === u.uid
            ? { ...x, plan: nextPlan, planBillingCycle: nextCycle, planExpiresAtMs: nextExpiry }
            : x
        )
      );
      showToast(`User set to ${nextPlan}`);
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${u.uid}`);
    }
  };

  const downloadCsv = (filename: string, headers: string[], rows: (string | number)[][]) => {
    const esc = (v: string | number) => {
      const s = String(v ?? '');
      return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const csv = [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\r\n');
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${filename}`);
  };

  const exportRequestsCsv = () => {
    downloadCsv(
      `upgrade-requests-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Request ID', 'Date', 'Name', 'Email', 'Cycle', 'Amount', 'Status', 'UTR / Reference', 'Has Screenshot'],
      requests.map((r) => [
        r.id,
        new Date(r.createdAtMs).toISOString(),
        r.displayName,
        r.userEmail,
        r.billingCycle,
        r.amountInr,
        r.status,
        r.transactionNote,
        r.proofImageDataUrl ? 'Yes' : 'No',
      ])
    );
  };

  const exportUsersCsv = () => {
    downloadCsv(
      `electro-calc-users-${new Date().toISOString().slice(0, 10)}.csv`,
      ['UID', 'Name', 'Email', 'Role', 'Plan', 'Billing Cycle', 'Expires At', 'Saved Calculations'],
      usersList.map((u) => [
        u.uid,
        u.displayName,
        u.email,
        u.role,
        u.plan,
        u.planBillingCycle,
        u.planExpiresAtMs && u.planExpiresAtMs > 0 ? new Date(u.planExpiresAtMs).toISOString().slice(0, 10) : '',
        u.savedCount ?? 0,
      ])
    );
  };

  const editExistingFormula = (f: FormulaEntry) => {
    setFId(f.formulaId);
    setFTitle(f.title);
    setFCat(f.category);
    setFEq(f.equation);
    setFExp(f.explanation);
    setFEx(f.example);
    setFUnits(f.units);
    setFStd(f.standardRef);
    setFPro(f.isPremium);
  };

  const ADMIN_TABS: { id: AdminTabId; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'subscriptions', label: `Upgrade Requests${pendingCount ? ` (${pendingCount})` : ''}` },
    { id: 'users', label: 'Users & Plans' },
    { id: 'pricing', label: 'Pricing' },
    { id: 'standards', label: 'Standards DB' },
    { id: 'formulas', label: 'Formulas' },
    { id: 'admob', label: 'AdMob & Store' },
  ];

  return (
    <div className="space-y-6">
      {/* Dedicated Admin Header */}
      <div className="bg-slate-900 dark:bg-slate-900 text-white border border-slate-800 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
        <div className="space-y-1">
          <div className="text-xs font-medium text-indigo-300">
            Admin Panel · {user.email}
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Administration Console</h1>
          <p className="text-xs text-slate-400">
            Separate management workspace for plans, users, engineering standards, formulas, and AdMob configuration.
          </p>
        </div>

        {onExitToUserPanel && (
          <button
            type="button"
            onClick={onExitToUserPanel}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-white/10 hover:bg-white/20 border border-white/15 rounded-xl text-white transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Switch to User Panel
          </button>
        )}
      </div>

      {/* Horizontal Tab Bar (useful on mobile & quick jump) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {ADMIN_TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-xl whitespace-nowrap shrink-0 transition-colors ${
              tab === t.id
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-indigo-400'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {tab === 'overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            {[
              { label: 'Registered Users', value: String(usersList.length), sub: `${proUsersCount} Pro subscribers` },
              { label: 'Pending Upgrades', value: String(pendingCount), sub: `${requests.length} total requests` },
              { label: 'Published Formulas', value: String(formulas.length), sub: 'Library reference entries' },
              { label: 'Pro Yearly Rate', value: `${currencySymbol}${pricing.yearlyPriceInr}`, sub: `${currencySymbol}${pricing.monthlyPriceInr}/mo` },
            ].map((k) => (
              <div
                key={k.label}
                className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4"
              >
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{k.label}</div>
                <div className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
                  {k.value}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">{k.sub}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { id: 'subscriptions' as AdminTabId, title: 'Approve Upgrade Requests', desc: 'Review payment refs and activate Pro plans instantly.', icon: Check },
              { id: 'users' as AdminTabId, title: 'Manage Users & Tiers', desc: 'Inspect registered accounts and toggle Free or Pro status.', icon: Users },
              { id: 'pricing' as AdminTabId, title: 'Subscription Pricing', desc: 'Update monthly/yearly rates, currency, and free history cap.', icon: CreditCard },
              { id: 'standards' as AdminTabId, title: 'Cable & Standards DB', desc: 'Edit default voltages, PF, VD limits, and ampacity overrides.', icon: Database },
              { id: 'formulas' as AdminTabId, title: 'Formula Library Editor', desc: 'Add, update, or remove verified electrical equations.', icon: BookOpen },
              { id: 'admob' as AdminTabId, title: 'AdMob & Play Store IDs', desc: 'Review active test unit IDs and public compliance URLs.', icon: Smartphone },
            ].map((m) => {
              const Icon = m.icon;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setTab(m.id)}
                  className="group text-left bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 hover:border-indigo-500/70 ecp-card-hover flex flex-col justify-between gap-4"
                >
                  <div className="w-9 h-9 rounded-xl bg-indigo-600/10 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300 flex items-center justify-center">
                    <Icon className="w-4.5 h-4.5" />
                  </div>
                  <div className="space-y-1">
                    <div className="text-sm font-bold text-slate-900 dark:text-white flex items-center justify-between">
                      {m.title}
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-all" />
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{m.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Pricing Tab */}
      {tab === 'pricing' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 max-w-2xl space-y-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Manage Subscription Pricing</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <FieldLabel label="Monthly Price" />
              <input type="number" value={monthlyPrice} onChange={(e) => setMonthlyPrice(Number(e.target.value))} className={inputCls} />
            </div>
            <div>
              <FieldLabel label="Yearly Price" />
              <input type="number" value={yearlyPrice} onChange={(e) => setYearlyPrice(Number(e.target.value))} className={inputCls} />
            </div>
            <div>
              <FieldLabel label="Currency" />
              <select value={currency} onChange={(e) => setCurrency(e.target.value as 'INR' | 'USD')} className={selectCls}>
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <FieldLabel label="Free Plan Saved History Limit" />
              <input type="number" min="1" value={freeLimit} onChange={(e) => setFreeLimit(Number(e.target.value))} className={inputCls} />
            </div>
            <div>
              <FieldLabel label="Promo Headline" />
              <input type="text" value={headline} onChange={(e) => setHeadline(e.target.value)} className={inputCls + ' font-sans text-sm'} />
            </div>
          </div>
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
            <div className="text-xs font-bold text-slate-900 dark:text-white">
              UPI QR Payment Receiving Details
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <FieldLabel label="Merchant UPI ID (pa)" hint="e.g. name@okaxis" />
                <input
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="yourbusiness@upi"
                  className={inputCls + ' text-sm'}
                />
              </div>
              <div>
                <FieldLabel label="Payee Display Name (pn)" />
                <input
                  type="text"
                  value={upiPayeeName}
                  onChange={(e) => setUpiPayeeName(e.target.value)}
                  placeholder="Electro Calc Pro"
                  className={inputCls + ' font-sans text-sm'}
                />
              </div>
            </div>
            <p className="text-[11px] text-slate-500">
              This UPI ID automatically powers the dynamic scannable QR code and GPay / PhonePe / Paytm / BHIM links shown to users during checkout.
            </p>
          </div>
          <button
            onClick={savePricing}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700"
          >
            <Save className="w-4 h-4" />
            Save Pricing &amp; UPI Settings
          </button>
        </div>
      )}

      {/* Standards Tab */}
      {tab === 'standards' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Technical Standards &amp; XLPE Air Ampacity Overrides
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="col-span-2">
              <FieldLabel label="Database Version" />
              <input type="text" value={stdVer} onChange={(e) => setStdVer(e.target.value)} className={inputCls + ' text-xs font-sans'} />
            </div>
            <div>
              <FieldLabel label="Default 1φ (V)" />
              <input type="number" value={defV1} onChange={(e) => setDefV1(Number(e.target.value))} className={inputCls} />
            </div>
            <div>
              <FieldLabel label="Default 3φ (V)" />
              <input type="number" value={defV3} onChange={(e) => setDefV3(Number(e.target.value))} className={inputCls} />
            </div>
            <div>
              <FieldLabel label="Default PF" />
              <input type="number" step="0.01" value={defPf} onChange={(e) => setDefPf(Number(e.target.value))} className={inputCls} />
            </div>
            <div>
              <FieldLabel label="Max VD Power %" />
              <input type="number" step="0.5" value={maxVdPower} onChange={(e) => setMaxVdPower(Number(e.target.value))} className={inputCls} />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-slate-500 border-b border-slate-200 dark:border-slate-800">
                  <th className="py-2 pr-3">Size (mm²)</th>
                  <th className="py-2 px-3">Copper XLPE Air Override (A)</th>
                  <th className="py-2 px-3">Aluminium XLPE Air Override (A)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {STANDARD_CABLE_SIZES.slice(0, 10).map((s) => (
                  <tr key={s}>
                    <td className="py-1.5 pr-3 font-mono font-semibold">{s} mm²</td>
                    <td className="py-1.5 px-3">
                      <input
                        type="number"
                        placeholder="Default IS/IEC"
                        value={cuOverrides[String(s)] ?? ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          setCuOverrides((prev) => {
                            const next = { ...prev };
                            if (!val) delete next[String(s)];
                            else next[String(s)] = Number(val);
                            return next;
                          });
                        }}
                        className="w-36 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 font-mono"
                      />
                    </td>
                    <td className="py-1.5 px-3">
                      <input
                        type="number"
                        placeholder="Default IS/IEC"
                        value={alOverrides[String(s)] ?? ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          setAlOverrides((prev) => {
                            const next = { ...prev };
                            if (!val) delete next[String(s)];
                            else next[String(s)] = Number(val);
                            return next;
                          });
                        }}
                        className="w-36 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 font-mono"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between pt-2">
            <span className="text-xs text-slate-500">Leave blank to retain built-in IS 3961 / IS 7098 baseline values.</span>
            <button
              onClick={saveStandards}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700"
            >
              <Save className="w-4 h-4" />
              Publish Standards
            </button>
          </div>
        </div>
      )}

      {/* Formula Editor */}
      {tab === 'formulas' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Add / Edit Formula</h3>
            <input type="text" placeholder="ID (optional slug)" value={fId} onChange={(e) => setFId(e.target.value)} className={inputCls + ' text-xs'} />
            <input type="text" placeholder="Formula title" value={fTitle} onChange={(e) => setFTitle(e.target.value)} className={inputCls + ' text-sm font-sans'} />
            <select value={fCat} onChange={(e) => setFCat(e.target.value as FormulaCategory)} className={selectCls}>
              <option value="fundamentals">Fundamentals</option>
              <option value="single_phase">Single Phase</option>
              <option value="three_phase">Three Phase</option>
              <option value="motor">Motor</option>
              <option value="cable">Cable</option>
              <option value="transformer">Transformer</option>
              <option value="power_factor">Power Factor</option>
              <option value="protection">Protection</option>
            </select>
            <input type="text" placeholder="Equation (e.g. P = √3 × V × I × cosφ)" value={fEq} onChange={(e) => setFEq(e.target.value)} className={inputCls + ' text-xs'} />
            <textarea rows={2} placeholder="Explanation" value={fExp} onChange={(e) => setFExp(e.target.value)} className={inputCls + ' text-xs font-sans'} />
            <textarea rows={2} placeholder="Worked example" value={fEx} onChange={(e) => setFEx(e.target.value)} className={inputCls + ' text-xs font-sans'} />
            <input type="text" placeholder="Units & symbols" value={fUnits} onChange={(e) => setFUnits(e.target.value)} className={inputCls + ' text-xs font-sans'} />
            <input type="text" placeholder="Standard ref" value={fStd} onChange={(e) => setFStd(e.target.value)} className={inputCls + ' text-xs font-sans'} />
            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
              <input type="checkbox" checked={fPro} onChange={(e) => setFPro(e.target.checked)} />
              Mark as Premium formula
            </label>
            <button
              onClick={saveFormula}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 text-sm font-semibold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700"
            >
              <Plus className="w-4 h-4" /> Save Formula
            </button>
          </div>

          <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800">
            {formulas.map((f) => (
              <div key={f.formulaId} className="p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">{f.title}</div>
                  <div className="text-xs font-mono text-slate-500 truncate">{f.equation}</div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button onClick={() => editExistingFormula(f)} className="text-xs font-medium text-indigo-700 dark:text-indigo-400 hover:underline">
                    Edit
                  </button>
                  <button onClick={() => deleteFormula(f.formulaId)} className="p-1 text-slate-400 hover:text-red-600" aria-label="Delete formula">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Subscriptions Tab */}
      {tab === 'subscriptions' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-950/60">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              {requests.length} Payment Requests ({pendingCount} Pending)
            </span>
            <button
              type="button"
              onClick={exportRequestsCsv}
              disabled={requests.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg disabled:opacity-50"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </div>
          {requests.length === 0 ? (
            <div className="p-8 text-sm text-slate-500 text-center">No subscription upgrade requests yet.</div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {requests.map((r) => (
                <div key={r.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="text-sm font-semibold text-slate-900 dark:text-white">
                      {r.displayName} <span className="text-xs font-normal text-slate-500">({r.userEmail})</span>
                    </div>
                    <div className="text-xs font-mono text-slate-700 dark:text-slate-300 break-words">
                      {r.billingCycle.toUpperCase()} · {currencySymbol}{r.amountInr} · {r.transactionNote}
                    </div>
                    <div className="text-[11px] font-semibold flex flex-wrap items-center gap-3">
                      <span>
                        Status:{' '}
                        <span
                          className={`uppercase ${
                            r.status === 'approved'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : r.status === 'rejected'
                              ? 'text-red-600 dark:text-red-400'
                              : 'text-amber-700 dark:text-amber-400'
                          }`}
                        >
                          {r.status}
                        </span>
                      </span>
                      {r.proofImageDataUrl && (
                        <button
                          type="button"
                          onClick={() => setPreviewProof(r)}
                          className="inline-flex items-center gap-1 text-indigo-700 dark:text-indigo-400 hover:underline"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          View Screenshot
                        </button>
                      )}
                    </div>
                  </div>
                  {r.status === 'pending' && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => resolveRequest(r, 'approved')}
                        className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold bg-emerald-700 text-white rounded-xl hover:bg-emerald-800"
                      >
                        <Check className="w-3.5 h-3.5" /> Confirm &amp; Activate Pro
                      </button>
                      <button
                        onClick={() => resolveRequest(r, 'rejected')}
                        className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium bg-red-50 text-red-700 border border-red-200 rounded-xl hover:bg-red-100"
                      >
                        <X className="w-3.5 h-3.5" /> Reject
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Users Tab */}
      {tab === 'users' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-950/60">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              {usersList.length} Registered Users ({proUsersCount} Pro)
            </span>
            <button
              type="button"
              onClick={exportUsersCsv}
              disabled={usersList.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg disabled:opacity-50"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-950 text-xs text-slate-500">
                <tr>
                  <th className="text-left px-4 py-3">User</th>
                  <th className="text-left px-4 py-3">Role</th>
                  <th className="text-left px-4 py-3">Plan</th>
                  <th className="text-left px-4 py-3">Expires</th>
                  <th className="text-left px-4 py-3">Saved</th>
                  <th className="text-right px-4 py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {usersList.map((u) => {
                  const hasExp = Boolean(u.planExpiresAtMs && u.planExpiresAtMs > 0);
                  const expired = hasExp && (u.planExpiresAtMs ?? 0) <= Date.now();
                  const daysLeft = hasExp ? Math.max(0, Math.ceil(((u.planExpiresAtMs ?? 0) - Date.now()) / 86400000)) : null;
                  return (
                    <tr key={u.uid}>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900 dark:text-white">{u.displayName}</div>
                        <div className="text-xs text-slate-500">{u.email}</div>
                      </td>
                      <td className="px-4 py-3 uppercase font-mono text-xs text-slate-500">{u.role}</td>
                      <td className="px-4 py-3 uppercase font-mono text-xs font-semibold">{u.plan}</td>
                      <td className="px-4 py-3 font-mono text-xs whitespace-nowrap">
                        {u.plan === 'premium' && hasExp ? (
                          <span className={expired ? 'text-red-600 dark:text-red-400 font-semibold' : daysLeft !== null && daysLeft <= 7 ? 'text-amber-700 dark:text-amber-400 font-semibold' : 'text-slate-600 dark:text-slate-300'}>
                            {new Date(u.planExpiresAtMs!).toLocaleDateString()} · {expired ? 'Expired' : `${daysLeft}d left`}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums">{u.savedCount}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => toggleUserPlan(u)}
                          className="px-3 py-1.5 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                        >
                          Switch to {u.plan === 'premium' ? 'Free' : 'Premium'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Payment Screenshot Lightbox Modal */}
      {previewProof && previewProof.proofImageDataUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewProof(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Payment Proof Screenshot"
        >
          <div
            className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {previewProof.displayName} · {currencySymbol}{previewProof.amountInr}
                </div>
                <div className="text-xs font-mono text-slate-500 truncate">{previewProof.transactionNote}</div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewProof(null)}
                className="p-1.5 text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-lg"
                aria-label="Close screenshot preview"
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>
            <div className="p-4 bg-slate-950 flex items-center justify-center">
              <img
                src={previewProof.proofImageDataUrl}
                alt={`Payment proof screenshot from ${previewProof.displayName}`}
                className="max-h-[70vh] w-auto object-contain rounded-lg"
              />
            </div>
          </div>
        </div>
      )}

      {/* AdMob & Store Quick Reference Tab */}
      {tab === 'admob' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">AdMob Test Unit IDs &amp; Compliance Links</h2>
            <p className="text-xs text-slate-500">
              Active mode: <strong>Test Mode (isTesting: true)</strong>. Ads are hidden automatically for Pro and Admin users.
            </p>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs font-mono">
            <div className="py-2.5 flex justify-between gap-3"><span className="font-sans text-slate-500">Android App ID</span><span>{ADMOB_CONFIG.appIdAndroid}</span></div>
            <div className="py-2.5 flex justify-between gap-3"><span className="font-sans text-slate-500">Android Banner Test ID</span><span>{ADMOB_CONFIG.bannerUnitIdAndroid}</span></div>
            <div className="py-2.5 flex justify-between gap-3"><span className="font-sans text-slate-500">Android Interstitial Test ID</span><span>{ADMOB_CONFIG.interstitialUnitIdAndroid}</span></div>
            <div className="py-2.5 flex justify-between gap-3"><span className="font-sans text-slate-500">Android Rewarded Test ID</span><span>{ADMOB_CONFIG.rewardedUnitIdAndroid}</span></div>
          </div>
          <div className="flex flex-wrap gap-3 pt-2 text-xs font-semibold text-indigo-700 dark:text-indigo-400">
            <a href="/privacy-policy.html" target="_blank" rel="noreferrer" className="hover:underline">Privacy Policy HTML</a>
            <a href="/terms-of-service.html" target="_blank" rel="noreferrer" className="hover:underline">Terms HTML</a>
            <a href="/data-deletion.html" target="_blank" rel="noreferrer" className="hover:underline">Data Deletion HTML</a>
            <a href="/disclaimer.html" target="_blank" rel="noreferrer" className="hover:underline">Disclaimer HTML</a>
          </div>
        </div>
      )}
    </div>
  );
};
