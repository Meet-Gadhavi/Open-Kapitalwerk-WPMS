import React, { useEffect, useMemo, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  AiBrain01Icon,
  ArrowRight01Icon,
  Cancel01Icon,
  CheckmarkCircle02Icon,
  LockPasswordIcon,
  Plug01Icon,
} from '@hugeicons/core-free-icons';
import { usePms } from '../context/PmsContext';

export const OAuthConsentPage: React.FC = () => {
  const { userProfile, logout } = usePms();

  const params = useMemo(
    () =>
      typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search)
        : new URLSearchParams(),
    []
  );

  const clientId = params.get('client_id') ?? '';
  const redirectUri = params.get('redirect_uri') ?? '';
  const codeChallenge = params.get('code_challenge') ?? '';
  const codeChallengeMethod = params.get('code_challenge_method') ?? 'S256';
  const requestedScope = params.get('scope') ?? 'mcp:read mcp:write';
  const state = params.get('state') ?? '';

  const [clientName, setClientName] = useState<string>('External AI Assistant');
  const [allowWrite, setAllowWrite] = useState<boolean>(
    requestedScope.includes('mcp:write') || !requestedScope.trim()
  );
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!clientId || !redirectUri) {
        setError('Missing OAuth client_id or redirect_uri in authorization request.');
        setLoading(false);
        return;
      }
      try {
        const res = await fetch(
          `/api/oauth/client-info?client_id=${encodeURIComponent(clientId)}&redirect_uri=${encodeURIComponent(redirectUri)}`,
          { cache: 'no-store' }
        );
        const data = (await res.json()) as { clientName?: string; error?: string };
        if (cancelled) return;
        if (!res.ok) {
          setError(data.error ?? 'Invalid OAuth client request.');
        } else if (data.clientName) {
          setClientName(data.clientName);
        }
      } catch {
        if (!cancelled) setError('Could not verify OAuth client registration.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [clientId, redirectUri]);

  const handleApprove = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const scope = allowWrite ? 'mcp:read mcp:write' : 'mcp:read';
      const res = await fetch('/api/oauth/approve', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          client_id: clientId,
          redirect_uri: redirectUri,
          code_challenge: codeChallenge,
          code_challenge_method: codeChallengeMethod,
          scope,
          state,
        }),
      });
      const data = (await res.json()) as { redirectTo?: string; error?: string };
      if (!res.ok || !data.redirectTo) {
        setError(data.error ?? 'Authorization failed.');
        setSubmitting(false);
        return;
      }
      window.location.href = data.redirectTo;
    } catch {
      setError('Network error while approving authorization.');
      setSubmitting(false);
    }
  };

  const handleDeny = () => {
    try {
      const dest = new URL(redirectUri);
      dest.searchParams.set('error', 'access_denied');
      if (state) dest.searchParams.set('state', state);
      window.location.href = dest.toString();
    } catch {
      window.location.href = '/dashboard';
    }
  };

  return (
    <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#F8F6FF] px-4 py-8 text-slate-900">
      <div className="w-full max-w-md space-y-5">
        <div className="flex flex-col items-center text-center">
          <img
            src="/Feednexa%20hahaha.png"
            alt="KapitalWerk"
            className="h-14 w-14 rounded-2xl bg-white p-2 shadow-sm ring-1 ring-[#E6DEFF] object-contain"
          />
          <h1 className="mt-4 font-['IBM_Plex_Sans'] text-xl font-bold tracking-tight text-[#35168A]">
            Connect {clientName} to KapitalWerk
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Signed in as <strong className="text-slate-700">{userProfile?.email}</strong>
          </p>
        </div>

        <div className="space-y-4 rounded-2xl border border-[#E6DEFF] bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3 rounded-xl border border-[#E6DEFF] bg-[#F8F6FF] p-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E6DEFF] text-[#5628D9]">
              <HugeiconsIcon icon={Plug01Icon} size={18} strokeWidth={2} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-bold text-slate-900">
                {clientName}
              </div>
              <div className="truncate text-[11px] text-slate-500">
                Requests MCP access to your KapitalWerk | WPMS data
              </div>
            </div>
          </div>

          {loading ? (
            <div className="py-6 text-center text-xs text-slate-500">
              Verifying OAuth client request...
            </div>
          ) : error ? (
            <div className="space-y-3">
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-700">
                {error}
              </div>
              <button
                type="button"
                onClick={() => {
                  window.location.href = '/dashboard';
                }}
                className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Return to Dashboard
              </button>
            </div>
          ) : (
            <>
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-700">
                  Access Level
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setAllowWrite(true)}
                    className={`rounded-xl border p-2.5 text-left transition ${
                      allowWrite
                        ? 'border-[#5628D9] bg-[#F4F0FF] ring-1 ring-[#5628D9]/25'
                        : 'border-slate-200 bg-white hover:border-[#D4C6FB]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#35168A]">
                      <HugeiconsIcon icon={AiBrain01Icon} size={14} strokeWidth={2} />
                      <span>Read &amp; Edit</span>
                    </div>
                    <div className="mt-0.5 text-[10px] text-slate-500">
                      Manage trades, steps, wallets &amp; accounts
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAllowWrite(false)}
                    className={`rounded-xl border p-2.5 text-left transition ${
                      !allowWrite
                        ? 'border-[#5628D9] bg-[#F4F0FF] ring-1 ring-[#5628D9]/25'
                        : 'border-slate-200 bg-white hover:border-[#D4C6FB]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                      <HugeiconsIcon icon={LockPasswordIcon} size={14} strokeWidth={2} />
                      <span>Read Only</span>
                    </div>
                    <div className="mt-0.5 text-[10px] text-slate-500">
                      View analytics, balances &amp; trades only
                    </div>
                  </button>
                </div>
              </div>

              <div className="space-y-1.5 rounded-xl border border-[#E6DEFF] bg-[#F8F6FF]/70 p-3 text-[11px] text-slate-600">
                <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                  <HugeiconsIcon icon={CheckmarkCircle02Icon} size={13} strokeWidth={2} className="text-emerald-600" />
                  <span>Read workspaces, KPIs, trades, wallets &amp; schedules</span>
                </div>
                {allowWrite && (
                  <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                    <HugeiconsIcon icon={CheckmarkCircle02Icon} size={13} strokeWidth={2} className="text-[#5628D9]" />
                    <span>Add/edit trades, buying &amp; selling steps, wallet transfers &amp; entries</span>
                  </div>
                )}
                <div className="pt-1 text-[10px] text-slate-500">
                  You can disconnect anytime from Settings → AI &amp; MCP Connections.
                </div>
              </div>

              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleDeny}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
                >
                  <HugeiconsIcon icon={Cancel01Icon} size={14} strokeWidth={2} />
                  <span>Cancel</span>
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleApprove}
                  className="inline-flex flex-[1.6] items-center justify-center gap-1.5 rounded-lg bg-[#5628D9] px-4 py-2.5 text-xs font-semibold text-white shadow-2xs transition hover:bg-[#461EB8] disabled:opacity-60"
                >
                  <span>{submitting ? 'Authorizing...' : 'Approve & Connect'}</span>
                  <HugeiconsIcon icon={ArrowRight01Icon} size={14} strokeWidth={2.2} />
                </button>
              </div>
            </>
          )}
        </div>

        <div className="text-center">
          <button
            type="button"
            onClick={() => void logout()}
            className="text-[11px] font-semibold text-slate-500 underline hover:text-[#5628D9]"
          >
            Switch KapitalWerk account
          </button>
        </div>
      </div>
    </div>
  );
};
