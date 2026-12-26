import React, { useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  ArrowRight01Icon,
  LockPasswordIcon,
  Mail01Icon,
  UserIcon,
  ViewIcon,
  ViewOffIcon,
} from '@hugeicons/core-free-icons';
import { usePms } from '../context/PmsContext';

export const AuthPage: React.FC = () => {
  const { login, register } = usePms();

  const [mode, setMode] = useState<'login' | 'register'>('register');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res =
        mode === 'register'
          ? await register(name, email, password)
          : await login(email, password);
      if (!res.ok) {
        setError(res.error ?? 'Authentication failed.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8F6FF] px-4 py-8 text-slate-900">
      <div className="w-full max-w-md space-y-6">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center">
          <img
            src="/Feednexa%20hahaha.png"
            alt="KapitalWerk"
            className="h-14 w-14 rounded-2xl bg-white p-2 shadow-sm ring-1 ring-[#E6DEFF] object-contain"
          />
          <h1 className="mt-4 font-['IBM_Plex_Sans'] text-2xl font-bold tracking-tight text-[#35168A]">
            KapitalWerk
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            {mode === 'register'
              ? 'Create your private account to start your own portfolios & wallets.'
              : 'Sign in to access your own portfolios, trades, and wallets.'}
          </p>
        </div>

        {/* Auth Card */}
        <div className="rounded-2xl border border-[#E6DEFF] bg-white p-6 shadow-sm">
          {/* Smooth Sliding Mode Toggle: Create Account | Sign In */}
          <div
            role="tablist"
            aria-label="Authentication mode"
            className="relative mb-6 grid grid-cols-2 rounded-xl border border-[#E6DEFF] bg-[#EFEAFF] p-1"
          >
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-lg bg-[#5628D9] shadow-2xs transition-transform duration-250 ease-out ${
                mode === 'login' ? 'translate-x-full' : 'translate-x-0'
              }`}
            />
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`relative z-10 rounded-lg py-2 font-['Open_Sans'] text-xs font-semibold transition-colors ${
                mode === 'register' ? 'text-white' : 'text-slate-600 hover:text-[#35168A]'
              }`}
            >
              Create Account
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`relative z-10 rounded-lg py-2 font-['Open_Sans'] text-xs font-semibold transition-colors ${
                mode === 'login' ? 'text-white' : 'text-slate-600 hover:text-[#35168A]'
              }`}
            >
              Sign In
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="mb-1.5 block font-['Open_Sans'] text-xs font-semibold text-slate-700">
                  Full Name
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-400">
                    <HugeiconsIcon icon={UserIcon} size={16} strokeWidth={1.9} />
                  </span>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Meet Gadhavi"
                    required
                    autoFocus
                    className="w-full rounded-lg border border-slate-200 bg-[#F8F6FF]/60 py-2.5 pl-9 pr-3 text-sm text-slate-900 outline-none transition focus:border-[#5628D9] focus:bg-white focus:ring-2 focus:ring-[#5628D9]/20"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="mb-1.5 block font-['Open_Sans'] text-xs font-semibold text-slate-700">
                Email Address
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-400">
                  <HugeiconsIcon icon={Mail01Icon} size={16} strokeWidth={1.9} />
                </span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  autoFocus={mode === 'login'}
                  className="w-full rounded-lg border border-slate-200 bg-[#F8F6FF]/60 py-2.5 pl-9 pr-3 text-sm text-slate-900 outline-none transition focus:border-[#5628D9] focus:bg-white focus:ring-2 focus:ring-[#5628D9]/20"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block font-['Open_Sans'] text-xs font-semibold text-slate-700">
                Password
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-400">
                  <HugeiconsIcon icon={LockPasswordIcon} size={16} strokeWidth={1.9} />
                </span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'register' ? 'Min. 6 characters' : 'Enter password'}
                  minLength={6}
                  required
                  className="w-full rounded-lg border border-slate-200 bg-[#F8F6FF]/60 py-2.5 pl-9 pr-10 text-sm text-slate-900 outline-none transition focus:border-[#5628D9] focus:bg-white focus:ring-2 focus:ring-[#5628D9]/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-2 flex items-center px-1.5 text-slate-400 transition hover:text-[#5628D9]"
                >
                  <HugeiconsIcon
                    icon={showPassword ? ViewOffIcon : ViewIcon}
                    size={16}
                    strokeWidth={1.9}
                  />
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#5628D9] px-4 py-2.5 font-['Open_Sans'] text-xs font-semibold text-white shadow-2xs transition hover:bg-[#461EB8] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span>
                {submitting
                  ? mode === 'register'
                    ? 'Creating account...'
                    : 'Signing in...'
                  : mode === 'register'
                    ? 'Continue to Setup'
                    : 'Sign In'}
              </span>
              <HugeiconsIcon icon={ArrowRight01Icon} size={14} strokeWidth={2.2} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
