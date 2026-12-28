import React, { useEffect, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Add01Icon,
  Briefcase01Icon,
  Cancel01Icon,
  CheckmarkCircle02Icon,
  InformationCircleIcon,
  RefreshIcon,
  SidebarLeftIcon,
  SlidersHorizontalIcon,
} from '@hugeicons/core-free-icons';
import { PmsProvider, usePms } from './context/PmsContext';
import { RightPanelProvider, useRightPanel } from './context/RightPanelContext';
import { DialogProvider, useDialog } from './context/DialogContext';
import { ToastProvider, useToast } from './context/ToastContext';
import { Sidebar } from './components/Sidebar';
import { DashboardPage } from './components/DashboardPage';
import { WalletPage } from './components/WalletPage';
import { AccountsPage } from './components/AccountsPage';
import { PortfolioPage } from './components/PortfolioPage';
import { AddTradePanel } from './components/AddTradePanel';
import { AddWalletMoneyPanel } from './components/AddWalletMoneyPanel';
import { SettingsPage } from './components/SettingsPage';
import { CreatePortfolioPage } from './components/CreatePortfolioPage';
import { SplashScreen } from './components/SplashScreen';
import { AuthPage } from './components/AuthPage';
import { OnboardingPage } from './components/OnboardingPage';
import { OAuthConsentPage } from './components/OAuthConsentPage';
import { OpenSetupWizard } from './components/OpenSetupWizard';
import { PwaInstallPrompt } from './components/PwaInstallPrompt';

const MainShell: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    activePortfolio,
    resetPortfolioParams,
    lastSavedAt,
    userProfile,
    authLoading,
    needsOnboarding,
  } = usePms();
  const { panel, closePanel, togglePanel } = useRightPanel();
  const { confirm } = useDialog();
  const toast = useToast();
  // Collapsed by default — stationary toggle icon opens/closes sidebar smoothly.
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showFormulas, setShowFormulas] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [setupChecked, setSetupChecked] = useState(false);
  const [needsInfraSetup, setNeedsInfraSetup] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/setup/status', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : { inSetupServer: false, completed: true }))
      .then((data: { inSetupServer?: boolean; completed?: boolean }) => {
        if (!cancelled) {
          setNeedsInfraSetup(Boolean(data.inSetupServer && !data.completed));
        }
      })
      .catch(() => {
        // Ignore when running outside setup server
      })
      .finally(() => {
        if (!cancelled) setSetupChecked(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const isOAuthAuthorize =
    typeof window !== 'undefined' &&
    window.location.pathname.replace(/\/+$/, '') === '/oauth/authorize';

  useEffect(() => {
    if (showSplash || !setupChecked || needsInfraSetup || authLoading || !userProfile || needsOnboarding || isOAuthAuthorize) return;
    if (typeof window !== 'undefined' && window.location.pathname === '/') {
      window.history.replaceState(null, '', '/dashboard');
    }
  }, [showSplash, setupChecked, needsInfraSetup, authLoading, userProfile, needsOnboarding, isOAuthAuthorize]);

  const ready = !authLoading && setupChecked;
  const splashNode = showSplash ? (
    <SplashScreen ready={ready} onDone={() => setShowSplash(false)} />
  ) : null;

  if (!ready) {
    return <div className="min-h-screen bg-[#F8F6FF]">{splashNode}</div>;
  }

  if (needsInfraSetup) {
    return (
      <>
        <OpenSetupWizard />
        {splashNode}
      </>
    );
  }

  if (!userProfile) {
    return (
      <>
        <AuthPage />
        {splashNode}
      </>
    );
  }

  if (isOAuthAuthorize) {
    return (
      <>
        <OAuthConsentPage />
        {splashNode}
      </>
    );
  }

  if (needsOnboarding) {
    return (
      <>
        <OnboardingPage />
        {splashNode}
      </>
    );
  }

  return (
    <div className="flex h-[100dvh] overflow-hidden bg-[#F8F6FF] pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] text-slate-900">
      {splashNode}
      {/* Stationary sidebar toggle button — pinned to one pixel, only the sidebar moves */}
      <button
        type="button"
        onClick={() => setSidebarOpen((open) => !open)}
        aria-label={sidebarOpen ? 'Collapse sidebar' : 'Open sidebar'}
        className="fixed left-3 top-[calc(0.75rem+env(safe-area-inset-top))] z-50 flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-[#F4F0FF] hover:text-[#5628D9]"
      >
        <HugeiconsIcon icon={SidebarLeftIcon} size={18} strokeWidth={1.75} />
      </button>

      <Sidebar
        open={sidebarOpen}
        onCloseMobile={() => setSidebarOpen(false)}
      />

      {/* Center Column: Header + Main Content (physically slides/reflows when left or right panel opens) */}
      <div
        className={`relative flex h-full w-full min-w-full shrink-0 flex-col transition-all duration-250 ease-out lg:w-auto lg:min-w-0 lg:shrink lg:flex-1 ${
          panel && !sidebarOpen ? '-ml-[86vw] sm:-ml-96 lg:ml-0' : 'ml-0'
        }`}
      >
        {(sidebarOpen || panel) && (
          <div
            aria-hidden="true"
            onClick={() => {
              if (sidebarOpen) setSidebarOpen(false);
              if (panel) closePanel();
            }}
            className="absolute inset-0 z-30 bg-transparent lg:hidden"
          />
        )}
        <header
          className={`flex h-14 shrink-0 items-center justify-between gap-2 border-b border-[#E6DEFF] bg-white pr-3 sm:pr-4 transition-[padding] duration-200 ease-out ${
            sidebarOpen ? 'pl-14 lg:pl-4' : 'pl-14'
          }`}
        >
          <div className="min-w-0 flex-1" />

          {/* Mobile (< sm) Right-Side Header Icon Actions */}
          <div className="flex shrink-0 items-center gap-1.5 sm:hidden">
            {activeTab === 'dashboard' && (
              <>
                <button
                  type="button"
                  onClick={() => setActiveTab('portfolio')}
                  aria-label="Open Portfolio"
                  title="Open Portfolio"
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#5628D9] text-white transition hover:bg-[#461EB8]"
                >
                  <HugeiconsIcon icon={Briefcase01Icon} size={16} strokeWidth={2} />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('settings')}
                  aria-label="Settings"
                  title="Settings"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6DEFF] bg-white text-slate-700 transition hover:bg-[#F4F0FF]"
                >
                  <HugeiconsIcon icon={SlidersHorizontalIcon} size={16} strokeWidth={1.9} />
                </button>
              </>
            )}

            {activeTab === 'wallet' && (
              <button
                type="button"
                onClick={() =>
                  togglePanel({
                    id: 'add-wallet-money',
                    title: 'Transfer to Wallet',
                    content: <AddWalletMoneyPanel />,
                  })
                }
                aria-label="Add Money"
                title="Add Money"
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#5628D9] text-white transition hover:bg-[#461EB8]"
              >
                <HugeiconsIcon icon={Add01Icon} size={16} strokeWidth={2.2} />
              </button>
            )}

            {activeTab === 'accounts' && (
              <button
                type="button"
                onClick={() => setActiveTab('portfolio')}
                aria-label="Open Portfolio"
                title="Open Portfolio"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6DEFF] bg-white text-slate-700 transition hover:bg-[#F4F0FF]"
              >
                <HugeiconsIcon icon={Briefcase01Icon} size={16} strokeWidth={1.9} />
              </button>
            )}

            {activeTab === 'portfolio' && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    togglePanel({
                      id: 'add-trade',
                      title: 'Add New Trade',
                      content: <AddTradePanel />,
                    })
                  }
                  aria-label="Add New Trade"
                  title="Add New Trade"
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#5628D9] text-white transition hover:bg-[#461EB8]"
                >
                  <HugeiconsIcon icon={Add01Icon} size={16} strokeWidth={2.2} />
                </button>
                <button
                  type="button"
                  onClick={() => setShowFormulas((prev) => !prev)}
                  aria-label={showFormulas ? 'Hide Formulas' : 'Formula Guide'}
                  title={showFormulas ? 'Hide Formulas' : 'Formula Guide'}
                  className={`flex h-8 w-8 items-center justify-center rounded-lg border transition ${
                    showFormulas
                      ? 'border-[#5628D9]/40 bg-[#F4F0FF] text-[#35168A]'
                      : 'border-[#E6DEFF] bg-white text-slate-700 hover:bg-[#F4F0FF]'
                  }`}
                >
                  <HugeiconsIcon icon={InformationCircleIcon} size={16} strokeWidth={1.9} />
                </button>
              </>
            )}

            {activeTab === 'settings' && (
              <button
                type="button"
                onClick={async () => {
                  const ok = await confirm({
                    title: 'Reset Workspace Defaults?',
                    description: `This will restore "${activePortfolio.name}" charges, fees, and step allocation percentages back to their default values.`,
                    confirmLabel: 'Reset Defaults',
                    tone: 'danger',
                  });
                  if (ok) {
                    resetPortfolioParams(activePortfolio.id);
                    toast.success({
                      title: 'Defaults Restored',
                      description: `"${activePortfolio.name}" parameters were reset to defaults.`,
                    });
                  }
                }}
                aria-label="Reset Defaults"
                title="Reset Defaults"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6DEFF] bg-white text-slate-700 transition hover:bg-[#F4F0FF]"
              >
                <HugeiconsIcon icon={RefreshIcon} size={16} strokeWidth={1.9} />
              </button>
            )}
          </div>

          <div className="hidden shrink-0 items-center gap-2 sm:flex">
            {activeTab === 'dashboard' && (
              <>
                <button
                  type="button"
                  onClick={() => setActiveTab('portfolio')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#5628D9] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#461EB8] whitespace-nowrap"
                >
                  <HugeiconsIcon icon={Briefcase01Icon} size={14} strokeWidth={2} />
                  <span>Open Portfolio</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('settings')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6DEFF] bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-[#F4F0FF] whitespace-nowrap"
                >
                  <HugeiconsIcon icon={SlidersHorizontalIcon} size={14} strokeWidth={1.9} />
                  <span>Settings</span>
                </button>
              </>
            )}

            {activeTab === 'wallet' && (
              <button
                type="button"
                onClick={() =>
                  togglePanel({
                    id: 'add-wallet-money',
                    title: 'Transfer to Wallet',
                    content: <AddWalletMoneyPanel />,
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#5628D9] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#461EB8] whitespace-nowrap"
              >
                <HugeiconsIcon icon={Add01Icon} size={14} strokeWidth={2} />
                <span>Add Money</span>
              </button>
            )}

            {activeTab === 'accounts' && (
              <button
                type="button"
                onClick={() => setActiveTab('portfolio')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6DEFF] bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-[#F4F0FF] whitespace-nowrap"
              >
                <HugeiconsIcon icon={Briefcase01Icon} size={14} strokeWidth={1.9} />
                <span>Open Portfolio</span>
              </button>
            )}

            {activeTab === 'portfolio' && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    togglePanel({
                      id: 'add-trade',
                      title: 'Add New Trade',
                      content: <AddTradePanel />,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#5628D9] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#461EB8] whitespace-nowrap"
                >
                  <HugeiconsIcon icon={Add01Icon} size={14} strokeWidth={2} />
                  <span>Add New Trade</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowFormulas((prev) => !prev)}
                  title={showFormulas ? 'Hide Formulas' : 'Formula Guide'}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 sm:px-3 py-1.5 text-xs font-medium transition whitespace-nowrap ${
                    showFormulas
                      ? 'border-[#5628D9]/40 bg-[#F4F0FF] text-[#35168A]'
                      : 'border-[#E6DEFF] bg-white text-slate-700 hover:bg-[#F4F0FF]'
                  }`}
                >
                  <HugeiconsIcon icon={InformationCircleIcon} size={14} strokeWidth={1.9} />
                  <span className="hidden sm:inline">{showFormulas ? 'Hide Formulas' : 'Formula Guide'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('settings')}
                  title="Edit Parameters"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6DEFF] bg-white px-2.5 sm:px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-[#F4F0FF] whitespace-nowrap"
                >
                  <HugeiconsIcon icon={SlidersHorizontalIcon} size={14} strokeWidth={1.9} />
                  <span className="hidden md:inline">Edit Parameters</span>
                </button>
              </>
            )}

            {activeTab === 'settings' && (
              <>
                {lastSavedAt && (
                  <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700 whitespace-nowrap">
                    <HugeiconsIcon icon={CheckmarkCircle02Icon} size={13} strokeWidth={2} />
                    <span>Saved {lastSavedAt}</span>
                  </span>
                )}
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await confirm({
                      title: 'Reset Portfolio Defaults?',
                      description: `This will restore "${activePortfolio.name}" charges, fees, and step allocation percentages back to their default values.`,
                      confirmLabel: 'Reset Defaults',
                      tone: 'danger',
                    });
                    if (ok) {
                      resetPortfolioParams(activePortfolio.id);
                      toast.success({
                        title: 'Defaults Restored',
                        description: `"${activePortfolio.name}" parameters were reset to defaults.`,
                      });
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6DEFF] bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-[#F4F0FF] whitespace-nowrap"
                >
                  <HugeiconsIcon icon={RefreshIcon} size={14} strokeWidth={1.9} />
                  <span>Reset Defaults</span>
                </button>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            aria-label="KapitalWerk Home"
            title="KapitalWerk"
            className="flex h-8 w-8 shrink-0 items-center justify-center bg-transparent p-0 transition hover:opacity-85"
          >
            <img
              src="/Feednexa%20hahaha.png"
              alt="KapitalWerk"
              className="h-7 w-7 object-contain"
            />
          </button>
        </header>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div key={activeTab} className="kw-page-enter mx-auto max-w-[1600px]">
            {activeTab === 'dashboard' && <DashboardPage />}
            {activeTab === 'wallet' && <WalletPage />}
            {activeTab === 'accounts' && <AccountsPage />}
            {activeTab === 'portfolio' && <PortfolioPage showFormulas={showFormulas} />}
            {activeTab === 'settings' && <SettingsPage />}
            {activeTab === 'create-portfolio' && <CreatePortfolioPage />}
          </div>
        </main>
      </div>

      {/* Right Collapsible Push Panel (slides window on mobile & desktop, zero blur) */}
      <aside
        aria-label={panel?.title ?? 'Right panel'}
        className={`flex h-full shrink-0 flex-col overflow-hidden border-l border-[#E6DEFF] bg-white transition-all duration-250 ease-out ${
          panel ? 'w-[86vw] sm:w-96 opacity-100' : 'w-0 border-l-0 opacity-0'
        }`}
      >
        {panel && (
          <>
            <div className="flex h-14 shrink-0 items-center justify-between border-b border-[#E6DEFF] px-5">
              <h2 className="truncate font-['IBM_Plex_Sans'] text-sm font-bold text-slate-900">
                {panel.title}
              </h2>
              <button
                type="button"
                onClick={closePanel}
                aria-label="Close panel"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-[#F4F0FF] hover:text-[#5628D9]"
              >
                <HugeiconsIcon icon={Cancel01Icon} size={17} strokeWidth={1.8} />
              </button>
            </div>
            <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
              {panel.content}
            </div>
          </>
        )}
      </aside>
    </div>
  );
};

export function App() {
  return (
    <DialogProvider>
      <ToastProvider>
        <PmsProvider>
          <RightPanelProvider>
            <MainShell />
            <PwaInstallPrompt />
          </RightPanelProvider>
        </PmsProvider>
      </ToastProvider>
    </DialogProvider>
  );
}

export default App;
