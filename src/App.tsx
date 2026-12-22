import React, { useEffect, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  BookOpen,
  Bookmark,
  Cable,
  Check,
  Columns3,
  Cpu,
  CreditCard,
  Database,
  FileText,
  Gauge,
  Home,
  Layers,
  LayoutDashboard,
  Menu,
  Moon,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Sun,
  SunMedium,
  TableProperties,
  TrendingDown,
  User,
  Users,
  Waves,
  X,
  Zap,
} from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OfflineIndicator, PWAInstallButton } from './components/PWAWidgets';
import { t } from './i18n/translations';
import { NavSectionId } from './types/electro';
import { HomeDashboard } from './components/views/HomeDashboard';
import { MotorCalculator } from './components/calculators/MotorCalculator';
import { CableCalculator } from './components/calculators/CableCalculator';
import { PowerCalculator } from './components/calculators/PowerCalculator';
import { PowerFactorCalculator } from './components/calculators/PowerFactorCalculator';
import { LoadCalculator } from './components/calculators/LoadCalculator';
import { TransformerCalculator } from './components/calculators/TransformerCalculator';
import { VoltageDropCalculator } from './components/calculators/VoltageDropCalculator';
import { BusbarCalculator } from './components/calculators/BusbarCalculator';
import { HarmonicCalculator } from './components/calculators/HarmonicCalculator';
import { SolarCalculator } from './components/calculators/SolarCalculator';
import { BoqBuilder } from './components/calculators/BoqBuilder';
import { UtilityToolsHub } from './components/calculators/UtilityToolsHub';
import { FormulaLibraryView } from './components/views/FormulaLibraryView';
import { SavedCalculationsView } from './components/views/SavedCalculationsView';
import { PlansAndProfileView } from './components/views/PlansAndProfileView';
import { AdminDashboardView, AdminTabId } from './components/views/AdminDashboardView';
import { LegalComplianceView, LegalTabId } from './components/views/LegalComplianceView';
import { AdMobBannerSlot } from './components/AdMobSlot';
import { QuickSearchModal } from './components/QuickSearchModal';

interface NavItem {
  id: NavSectionId;
  labelKey: string;
  icon: React.FC<{ className?: string }>;
  group: 'core' | 'reference' | 'account';
}

const NAV_ITEMS: NavItem[] = [
  { id: 'home', labelKey: 'home', icon: Home, group: 'core' },
  { id: 'motor', labelKey: 'motor', icon: Cpu, group: 'core' },
  { id: 'aluminium-cable', labelKey: 'aluminiumCable', icon: Cable, group: 'core' },
  { id: 'copper-cable', labelKey: 'copperCable', icon: Cable, group: 'core' },
  { id: 'power', labelKey: 'power', icon: Zap, group: 'core' },
  { id: 'power-factor', labelKey: 'powerFactor', icon: Activity, group: 'core' },
  { id: 'load', labelKey: 'load', icon: Layers, group: 'core' },
  { id: 'transformer', labelKey: 'transformer', icon: Gauge, group: 'core' },
  { id: 'voltage-drop', labelKey: 'voltageDrop', icon: TrendingDown, group: 'core' },
  { id: 'busbar', labelKey: 'busbar', icon: Columns3, group: 'core' },
  { id: 'harmonics', labelKey: 'harmonics', icon: Waves, group: 'core' },
  { id: 'solar', labelKey: 'solar', icon: SunMedium, group: 'core' },
  { id: 'boq-builder', labelKey: 'boqBuilder', icon: TableProperties, group: 'core' },
  { id: 'utilities', labelKey: 'utilities', icon: SlidersHorizontal, group: 'reference' },
  { id: 'formulas', labelKey: 'formulas', icon: BookOpen, group: 'reference' },
  { id: 'saved', labelKey: 'saved', icon: Bookmark, group: 'reference' },
  { id: 'plans', labelKey: 'plans', icon: CreditCard, group: 'account' },
  { id: 'profile', labelKey: 'profile', icon: User, group: 'account' },
  { id: 'legal', labelKey: 'legal', icon: FileText, group: 'account' },
];

const AppShell: React.FC = () => {
  const {
    user,
    isAdmin,
    theme,
    toggleTheme,
    language,
    signIn,
    toast,
  } = useApp();

  const initialLegalQuery = (() => {
    if (typeof window === 'undefined') return null;
    const p = new URLSearchParams(window.location.search).get('page');
    if (p === 'privacy-policy' || p === 'terms' || p === 'data-deletion' || p === 'disclaimer' || p === 'store-checklist') {
      return p as LegalTabId;
    }
    return null;
  })();

  const [section, setSection] = useState<NavSectionId>(initialLegalQuery ? 'legal' : 'home');
  const [adminTab, setAdminTab] = useState<AdminTabId>('overview');
  const [legalTab, setLegalTab] = useState<LegalTabId>(initialLegalQuery ?? 'privacy-policy');
  const [utilityId, setUtilityId] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const isInAdminMode = section === 'admin' && isAdmin;

  const handleNavigate = (next: NavSectionId, utilId?: string | null) => {
    setSection(next);
    setUtilityId(utilId ?? null);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openLegal = (tab: LegalTabId) => {
    setLegalTab(tab);
    setSection('legal');
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeNavLabel =
    section === 'admin'
      ? t(language, 'admin')
      : t(language, NAV_ITEMS.find((n) => n.id === section)?.labelKey ?? 'home');

  const renderContent = () => {
    switch (section) {
      case 'home':
        return <HomeDashboard onNavigate={handleNavigate} />;
      case 'motor':
        return <MotorCalculator onUpgrade={() => handleNavigate('plans')} />;
      case 'aluminium-cable':
        return <CableCalculator key="al" defaultMaterial="aluminium" onUpgrade={() => handleNavigate('plans')} />;
      case 'copper-cable':
        return <CableCalculator key="cu" defaultMaterial="copper" onUpgrade={() => handleNavigate('plans')} />;
      case 'power':
        return <PowerCalculator onUpgrade={() => handleNavigate('plans')} />;
      case 'power-factor':
        return <PowerFactorCalculator onUpgrade={() => handleNavigate('plans')} />;
      case 'load':
        return <LoadCalculator onUpgrade={() => handleNavigate('plans')} />;
      case 'transformer':
        return <TransformerCalculator onUpgrade={() => handleNavigate('plans')} />;
      case 'voltage-drop':
        return <VoltageDropCalculator onUpgrade={() => handleNavigate('plans')} />;
      case 'busbar':
        return <BusbarCalculator onUpgrade={() => handleNavigate('plans')} />;
      case 'harmonics':
        return <HarmonicCalculator onUpgrade={() => handleNavigate('plans')} />;
      case 'solar':
        return <SolarCalculator onUpgrade={() => handleNavigate('plans')} />;
      case 'boq-builder':
        return <BoqBuilder onUpgrade={() => handleNavigate('plans')} />;
      case 'utilities':
        return <UtilityToolsHub key={utilityId ?? 'all'} initialToolId={utilityId} onUpgrade={() => handleNavigate('plans')} />;
      case 'formulas':
        return <FormulaLibraryView onUpgrade={() => handleNavigate('plans')} />;
      case 'saved':
        return <SavedCalculationsView onUpgrade={() => handleNavigate('plans')} />;
      case 'plans':
        return <PlansAndProfileView mode="plans" onNavigate={handleNavigate} onOpenLegal={openLegal} />;
      case 'profile':
        return <PlansAndProfileView mode="profile" onNavigate={handleNavigate} onOpenLegal={openLegal} />;
      case 'admin':
        return (
          <AdminDashboardView
            activeTab={adminTab}
            onTabChange={setAdminTab}
            onExitToUserPanel={() => handleNavigate('profile')}
          />
        );
      case 'legal':
        return <LegalComplianceView key={legalTab} initialTab={legalTab} />;
      default:
        return <HomeDashboard onNavigate={handleNavigate} />;
    }
  };

  const ADMIN_NAV_ITEMS: { id: AdminTabId; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'subscriptions', label: 'Upgrade Requests', icon: Check },
    { id: 'users', label: 'Users & Plans', icon: Users },
    { id: 'pricing', label: 'Subscription Pricing', icon: CreditCard },
    { id: 'standards', label: 'Cable & Standards DB', icon: Database },
    { id: 'formulas', label: 'Formula Editor', icon: BookOpen },
    { id: 'admob', label: 'AdMob & Store IDs', icon: Smartphone },
  ];

  const AdminSidebarContent = () => (
    <div className="flex flex-col h-full bg-slate-950 text-slate-100 border-r border-slate-800">
      <div className="px-5 h-16 flex items-center justify-between border-b border-slate-800 shrink-0">
        <button
          onClick={() => setAdminTab('overview')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0"
        >
          <div className="w-8.5 h-8.5 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-700 text-white flex items-center justify-center shrink-0 shadow-sm">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <span className="text-base font-bold tracking-tight text-white">Admin Panel</span>
        </button>
        <button
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 text-slate-400 hover:text-white"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        <div className="px-3 pb-1.5 text-[11px] font-semibold text-slate-500">
          Console Modules
        </div>
        {ADMIN_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = adminTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                setAdminTab(item.id);
                setMobileMenuOpen(false);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm rounded-xl transition-all whitespace-nowrap ${
                active
                  ? 'bg-indigo-600 text-white font-semibold shadow-sm'
                  : 'text-slate-400 hover:bg-slate-900 hover:text-white font-medium'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-800 space-y-2 shrink-0">
        <button
          onClick={() => handleNavigate('home')}
          className="w-full flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-xl transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to User Panel
        </button>
      </div>
    </div>
  );

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-r border-slate-200/80 dark:border-slate-800/90">
      {/* Brand mark */}
      <div className="px-5 h-16 flex items-center justify-between border-b border-slate-100 dark:border-slate-800/90 shrink-0">
        <button
          onClick={() => handleNavigate('home')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 group"
        >
          <div className="w-8.5 h-8.5 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white flex items-center justify-center shrink-0 shadow-sm shadow-blue-700/30 group-hover:scale-105 transition-transform">
            <Zap className="w-4 h-4 fill-current" />
          </div>
          <span className="text-base font-bold tracking-tight text-slate-900 dark:text-white">
            Electro Calc Pro
          </span>
        </button>
        <button
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-white"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation groups */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {(['core', 'reference', 'account'] as const).map((group) => (
          <div key={group} className="space-y-0.5">
            <div className="px-3 pb-1.5 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
              {group === 'core' ? 'Calculators' : group === 'reference' ? 'Tools & Library' : 'Workspace'}
            </div>
            {NAV_ITEMS.filter((i) => i.group === group).map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavigate(item.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm rounded-xl transition-all whitespace-nowrap ${
                    active
                      ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white font-semibold shadow-sm shadow-blue-700/20'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/90 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white font-medium'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{t(language, item.labelKey)}</span>
                </button>
              );
            })}
            {group === 'account' && isAdmin && (
              <div className="pt-2 mt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  onClick={() => handleNavigate('admin')}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-sm rounded-xl transition-all whitespace-nowrap bg-slate-900 dark:bg-indigo-950/70 text-white dark:text-indigo-200 border border-slate-800 dark:border-indigo-800/80 hover:bg-slate-800 dark:hover:bg-indigo-900 font-semibold"
                >
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>{t(language, 'admin')}</span>
                </button>
              </div>
            )}
          </div>
        ))}
      </nav>

      {/* Bottom utilities (Theme & PWA Install) */}
      <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5 shrink-0">
        <button
          onClick={toggleTheme}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
        >
          {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          {theme === 'dark' ? t(language, 'lightMode') : t(language, 'darkMode')}
        </button>

        <PWAInstallButton />
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex ecp-canvas text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar — Separate Admin Console vs User App */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {isInAdminMode ? <AdminSidebarContent /> : <SidebarContent />}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 max-w-[85vw] h-full shadow-2xl">
            {isInAdminMode ? <AdminSidebarContent /> : <SidebarContent />}
          </div>
          <button
            className="flex-1 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close overlay"
          />
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar (Clean 3-zone contract) */}
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 lg:px-8 bg-white/80 dark:bg-slate-950/80 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm font-medium text-slate-500 dark:text-slate-400 truncate whitespace-nowrap">
              {isInAdminMode ? (
                <>
                  <span className="text-indigo-700 dark:text-indigo-400 font-semibold">Admin Panel</span>
                  <span className="mx-2 text-slate-300 dark:text-slate-700">/</span>
                  <span className="text-slate-900 dark:text-white font-semibold capitalize">
                    {ADMIN_NAV_ITEMS.find((x) => x.id === adminTab)?.label ?? 'Overview'}
                  </span>
                </>
              ) : (
                <>
                  <button onClick={() => handleNavigate('home')} className="hover:text-slate-900 dark:hover:text-white transition-colors">
                    Electro Calc Pro
                  </button>
                  <span className="mx-2 text-slate-300 dark:text-slate-700">/</span>
                  <span className="text-slate-900 dark:text-white font-semibold">{activeNavLabel}</span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isAdmin && (
              <button
                onClick={() => handleNavigate(isInAdminMode ? 'profile' : 'admin')}
                className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 ${
                  isInAdminMode
                    ? 'bg-blue-700 text-white hover:bg-blue-800'
                    : 'bg-slate-900 dark:bg-indigo-600 text-white hover:bg-slate-800 dark:hover:bg-indigo-500'
                }`}
              >
                {isInAdminMode ? (
                  <>
                    <User className="w-3.5 h-3.5" /> User Panel
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5" /> Admin Panel
                  </>
                )}
              </button>
            )}
            {user ? (
              <button
                onClick={() => handleNavigate('profile')}
                className="px-3.5 py-2 text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 truncate max-w-[160px]"
              >
                {user.displayName || user.email}
              </button>
            ) : (
              <button
                onClick={signIn}
                className="px-4 py-2 text-xs font-semibold bg-blue-700 text-white rounded-xl hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
              >
                {t(language, 'signIn')}
              </button>
            )}
          </div>
        </header>

        {/* Active Viewport */}
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {renderContent()}
        </main>

        {/* AdMob Test Banner (hidden for Pro/Admin & legal/billing screens) */}
        {section !== 'plans' && section !== 'admin' && section !== 'legal' && (
          <AdMobBannerSlot
            onUpgrade={() => handleNavigate('plans')}
            onOpenPrivacy={() => openLegal('privacy-policy')}
          />
        )}

        {/* Quiet Footer with Store Policy Links */}
        <footer className="border-t border-slate-200 dark:border-slate-800 px-4 sm:px-6 lg:px-8 py-5 text-xs text-slate-500 dark:text-slate-400 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <span>Electro Calc Pro · IS 732 / IS 3961 / IEC 60364 / IEC 62548 / CEA Basis</span>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <button type="button" onClick={() => openLegal('privacy-policy')} className="hover:text-slate-900 dark:hover:text-white hover:underline">
              Privacy Policy
            </button>
            <span className="text-slate-300 dark:text-slate-700">·</span>
            <button type="button" onClick={() => openLegal('terms')} className="hover:text-slate-900 dark:hover:text-white hover:underline">
              Terms
            </button>
            <span className="text-slate-300 dark:text-slate-700">·</span>
            <button type="button" onClick={() => openLegal('data-deletion')} className="hover:text-slate-900 dark:hover:text-white hover:underline">
              Data Deletion
            </button>
            <span className="text-slate-300 dark:text-slate-700">·</span>
            <button type="button" onClick={() => openLegal('disclaimer')} className="hover:text-slate-900 dark:hover:text-white hover:underline">
              Disclaimer
            </button>
            <span className="text-slate-300 dark:text-slate-700">·</span>
            <button type="button" onClick={() => openLegal('store-checklist')} className="hover:text-slate-900 dark:hover:text-white hover:underline">
              Store &amp; AdMob
            </button>
          </div>
        </footer>
      </div>

      {/* Floating Mobile Quick-Search Button */}
      {!isInAdminMode && (
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          aria-label="Quick search calculators and tools"
          className="lg:hidden fixed bottom-5 left-5 z-40 w-12 h-12 rounded-full bg-blue-700 hover:bg-blue-800 text-white shadow-lg flex items-center justify-center transition-transform active:scale-95"
        >
          <Search className="w-5 h-5" />
        </button>
      )}

      {/* Quick Search Command Palette (Mobile FAB & Ctrl+K / Cmd+K) */}
      <QuickSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelect={handleNavigate}
      />

      {/* Toast notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 dark:bg-blue-700 text-white text-xs font-medium px-4 py-2.5 rounded-lg shadow-lg">
          {toast}
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppShell />
      </AppProvider>
    </ErrorBoundary>
  );
}
