import React, { useEffect, useRef, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Add01Icon,
  ArrowUp01Icon,
  Briefcase01Icon,
  CreditCardIcon,
  Home04Icon,
  Logout01Icon,
  Settings01Icon,
  Tick02Icon,
  Wallet01Icon,
} from '@hugeicons/core-free-icons';
import { usePms } from '../context/PmsContext';
import { useToast } from '../context/ToastContext';
import type { TabId } from '../types/pms';
import { PortfolioAvatar } from './PortfolioAvatar';

const NAV_ITEMS: { id: TabId; label: string; icon: typeof Home04Icon }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: Home04Icon },
  { id: 'wallet', label: 'Wallet', icon: Wallet01Icon },
  { id: 'accounts', label: 'Accounts', icon: CreditCardIcon },
  { id: 'portfolio', label: 'Portfolio', icon: Briefcase01Icon },
  { id: 'settings', label: 'Settings', icon: Settings01Icon },
];

interface SidebarProps {
  open: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ open, onCloseMobile }) => {
  const {
    activeTab,
    setActiveTab,
    portfolios,
    activePortfolio,
    activePortfolioId,
    setActivePortfolioId,
    userProfile,
    logout,
  } = usePms();
  const toast = useToast();

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const holdRafRef = useRef<number | null>(null);
  const holdStartRef = useRef<number>(0);

  const stopHoldLogout = () => {
    if (holdRafRef.current !== null) {
      cancelAnimationFrame(holdRafRef.current);
      holdRafRef.current = null;
    }
    setHoldProgress(0);
  };

  useEffect(() => () => {
    if (holdRafRef.current !== null) cancelAnimationFrame(holdRafRef.current);
  }, []);

  const startHoldLogout = () => {
    holdStartRef.current = performance.now();
    const DURATION_MS = 1100;
    const step = (now: number) => {
      const pct = Math.min(100, ((now - holdStartRef.current) / DURATION_MS) * 100);
      setHoldProgress(pct);
      if (pct >= 100) {
        stopHoldLogout();
        void logout();
        toast.info({
          title: 'Signed Out',
          description: 'Your KapitalWerk session has been closed.',
        });
      } else {
        holdRafRef.current = requestAnimationFrame(step);
      }
    };
    holdRafRef.current = requestAnimationFrame(step);
  };

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDropdownOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const handleSelectTab = (tab: TabId) => {
    setActiveTab(tab);
    if (window.innerWidth < 1024) {
      onCloseMobile();
    }
  };

  return (
    <aside
      aria-label="Sidebar"
      className={`flex h-full shrink-0 flex-col overflow-hidden border-r border-[#E6DEFF] bg-white transition-all duration-250 ease-out ${
        open ? 'w-64 opacity-100' : 'w-0 border-r-0 opacity-0'
      }`}
    >
      {/* Sidebar Header — continuous border with top header bar */}
      <div className="flex h-14 shrink-0 items-center border-b border-[#E6DEFF] pl-14 pr-3">
        <span className="truncate font-['IBM_Plex_Sans'] text-base font-bold tracking-tight text-[#35168A]">
          KapitalWerk
        </span>
      </div>

      {/* Navigation Tabs */}
      <nav aria-label="Main navigation" className="flex-1 space-y-1 overflow-y-auto px-2.5 py-2.5">
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectTab(item.id)}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-[13.5px] font-medium whitespace-nowrap transition-colors ${
                isActive
                  ? 'bg-[#E6DEFF] text-[#35168A] ring-1 ring-[#D4C6FB]'
                  : 'text-slate-600 hover:bg-[#F4F0FF] hover:text-[#5628D9]'
              }`}
            >
              <HugeiconsIcon
                icon={item.icon}
                size={17}
                strokeWidth={1.75}
                className="shrink-0"
              />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Bottom Portfolio Switcher Dropdown (opens upward) */}
      <div ref={dropdownRef} className="relative shrink-0 border-t border-[#E6DEFF] p-3">
        {dropdownOpen && (
          <div className="kw-pop-in absolute bottom-full left-3 right-3 z-50 mb-1.5 rounded-xl border border-[#D4C6FB] bg-white p-1.5 shadow-lg shadow-[#5628D9]/12">
            <ul role="listbox" className="max-h-56 space-y-1 overflow-y-auto">
              {portfolios.map((p) => {
                const isSelected = p.id === activePortfolioId;
                return (
                  <li key={p.id} role="option" aria-selected={isSelected}>
                    <button
                      type="button"
                      onClick={() => {
                        setActivePortfolioId(p.id);
                        setDropdownOpen(false);
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded-lg px-2 py-2 text-left text-xs font-medium transition-colors ${
                        isSelected
                          ? 'bg-[#E6DEFF] text-[#35168A]'
                          : 'text-slate-700 hover:bg-[#F4F0FF] hover:text-[#5628D9]'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden rounded-md bg-[#F4F0FF]">
                          <PortfolioAvatar icon={p.icon} size={13} />
                        </span>
                        <span className="truncate">{p.name}</span>
                        <span className="text-[10px] text-slate-400">({p.currency})</span>
                      </span>
                      {isSelected && (
                        <HugeiconsIcon icon={Tick02Icon} size={13} strokeWidth={2.2} className="shrink-0 text-[#5628D9]" />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
            <div className="mt-1.5 border-t border-[#E6DEFF] pt-1.5">
              <button
                type="button"
                onClick={() => {
                  setDropdownOpen(false);
                  handleSelectTab('create-portfolio');
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-xs font-semibold text-[#5628D9] transition hover:bg-[#F4F0FF]"
              >
                <HugeiconsIcon icon={Add01Icon} size={14} strokeWidth={2.2} />
                <span>Create new workspace</span>
              </button>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => setDropdownOpen((v) => !v)}
          aria-haspopup="listbox"
          aria-expanded={dropdownOpen}
          className={`flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left transition outline-none ${
            dropdownOpen
              ? 'border-[#5628D9] bg-white ring-2 ring-[#5628D9]/20'
              : 'border-[#E6DEFF] bg-[#F8F6FF] hover:border-[#D4C6FB] hover:bg-[#F4F0FF]'
          }`}
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-md bg-[#E6DEFF] text-[#5628D9]">
              <PortfolioAvatar icon={activePortfolio.icon} size={15} />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[12.5px] font-semibold text-slate-900">
                {activePortfolio.name}
              </span>
              <span className="block text-[10px] text-slate-500">
                {activePortfolio.currency} · {portfolios.length} workspace{portfolios.length === 1 ? '' : 's'}
              </span>
            </span>
          </span>
          <HugeiconsIcon
            icon={ArrowUp01Icon}
            size={14}
            strokeWidth={2}
            className={`shrink-0 text-slate-500 transition-transform duration-200 ${
              dropdownOpen ? 'rotate-180 text-[#5628D9]' : ''
            }`}
          />
        </button>

        {userProfile && (
          <div
            role="button"
            tabIndex={0}
            onPointerDown={startHoldLogout}
            onPointerUp={stopHoldLogout}
            onPointerLeave={stopHoldLogout}
            onPointerCancel={stopHoldLogout}
            title="Hold to sign out"
            aria-label="Hold to sign out"
            className="relative mt-2.5 flex cursor-pointer select-none items-center justify-between gap-2 overflow-hidden rounded-lg border border-[#E6DEFF] bg-white px-2.5 py-2 transition-colors hover:border-rose-200"
          >
            <span
              aria-hidden="true"
              style={{ width: `${holdProgress}%` }}
              className="pointer-events-none absolute inset-y-0 left-0 bg-rose-100 transition-none"
            />
            <div className="relative z-10 min-w-0">
              <div className="truncate text-xs font-semibold text-slate-900">
                {userProfile.name}
              </div>
              <div className="truncate text-[10px] text-slate-500">
                {holdProgress > 0 ? 'Hold to sign out...' : userProfile.email}
              </div>
            </div>
            <span className="relative z-10 inline-flex shrink-0 items-center justify-center text-slate-400 transition-colors group-hover:text-rose-600">
              <HugeiconsIcon
                icon={Logout01Icon}
                size={15}
                strokeWidth={2}
                className={holdProgress > 0 ? 'text-rose-600' : 'text-slate-400'}
              />
            </span>
          </div>
        )}
        </div>
      </aside>
  );
};
