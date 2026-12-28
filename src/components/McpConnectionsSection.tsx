import React, { useCallback, useEffect, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Add01Icon,
  AiBrain01Icon,
  Copy01Icon,
  Delete02Icon,
  Key01Icon,
  Link01Icon,
  Plug01Icon,
  RefreshIcon,
} from '@hugeicons/core-free-icons';
import { useDialog } from '../context/DialogContext';
import { useToast } from '../context/ToastContext';

interface McpConnectionItem {
  id: string;
  client_id: string;
  client_name: string;
  token_type: 'oauth' | 'personal';
  scope: string;
  expires_at: string;
  last_used_at: string | null;
  created_at: string;
}

type ClientGuideTab = 'chatgpt' | 'claude' | 'gemini';

export const McpConnectionsSection: React.FC = () => {
  const { confirm } = useDialog();
  const toast = useToast();

  const mcpUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/mcp`
      : 'https://kapitalwerk.appbyme.workers.dev/mcp';

  const [guideTab, setGuideTab] = useState<ClientGuideTab>('chatgpt');
  const [connections, setConnections] = useState<McpConnectionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [tokenLabel, setTokenLabel] = useState('');
  const [tokenWrite, setTokenWrite] = useState(true);
  const [creatingToken, setCreatingToken] = useState(false);
  const [revealedToken, setRevealedToken] = useState<string | null>(null);

  const loadConnections = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/mcp/connections', { cache: 'no-store' });
      if (res.ok) {
        const data = (await res.json()) as { connections?: McpConnectionItem[] };
        setConnections(Array.isArray(data.connections) ? data.connections : []);
      }
    } catch {
      // ignore offline
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadConnections();
  }, [loadConnections]);

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success({ title: `${label} Copied`, description: text.length > 68 ? 'Copied to clipboard.' : text });
    } catch {
      toast.error({ title: 'Copy Failed', description: 'Copy the link manually from the box.' });
    }
  };

  const handleCreateToken = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingToken(true);
    try {
      const res = await fetch('/api/mcp/tokens', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name: tokenLabel.trim() || 'Gemini / Antigravity MCP',
          scope: tokenWrite ? 'mcp:read mcp:write' : 'mcp:read',
        }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        toast.error({ title: 'Token Failed', description: data.error ?? 'Could not create token.' });
        return;
      }
      setRevealedToken(data.token);
      setTokenLabel('');
      await loadConnections();
      toast.success({
        title: 'MCP Token Created',
        description: 'Copy this token now—for security it is shown only once.',
      });
    } catch {
      toast.error({ title: 'Network Error', description: 'Could not reach server.' });
    } finally {
      setCreatingToken(false);
    }
  };

  const handleRevoke = async (item: McpConnectionItem) => {
    const ok = await confirm({
      title: `Disconnect "${item.client_name}"?`,
      description:
        'This AI app or token will immediately lose access to your KapitalWerk workspaces until re-authorized.',
      confirmLabel: 'Disconnect',
      tone: 'danger',
    });
    if (!ok) return;

    try {
      const res = await fetch(`/api/mcp/connections/${encodeURIComponent(item.id)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setConnections((prev) => prev.filter((c) => c.id !== item.id));
        toast.info({ title: 'Disconnected', description: `"${item.client_name}" access was revoked.` });
      }
    } catch {
      toast.error({ title: 'Revoke Failed', description: 'Could not disconnect right now.' });
    }
  };

  const geminiSnippet = JSON.stringify(
    {
      mcpServers: {
        kapitalwerk: {
          httpUrl: mcpUrl,
          headers: {
            Authorization: `Bearer ${revealedToken ?? '<PASTE_PERSONAL_TOKEN_OR_USE_OAUTH>'}`,
          },
        },
      },
    },
    null,
    2
  );

  return (
    <section className="rounded-xl border border-[#E6DEFF] bg-white p-5 shadow-2xs space-y-5 lg:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F4F0FF] pb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F4F0FF] text-[#5628D9]">
            <HugeiconsIcon icon={AiBrain01Icon} size={17} strokeWidth={2} />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">AI &amp; MCP Connections (OAuth 2.1)</h2>
            <p className="text-[11px] text-slate-500">
              Connect ChatGPT, Claude, or Gemini directly to read &amp; edit your Portfolios, Trades, Wallets, and Accounts.
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
          <HugeiconsIcon icon={Plug01Icon} size={13} strokeWidth={2} />
          <span>OAuth 2.1 PKCE Ready</span>
        </span>
      </div>

      {/* Primary MCP Server Connection Link */}
      <div className="rounded-xl border border-[#D4C6FB] bg-[#F8F6FF] p-3.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-xs font-bold text-[#35168A]">
            <HugeiconsIcon icon={Link01Icon} size={14} strokeWidth={2} />
            <span>Your MCP Connection Link</span>
          </span>
          <span className="text-[10px] font-medium text-slate-500">
            Supports Streamable HTTP + OAuth auto-discovery
          </span>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <input
            type="text"
            readOnly
            value={mcpUrl}
            onFocus={(e) => e.currentTarget.select()}
            className="font-mono-num w-full flex-1 rounded-lg border border-[#D4C6FB] bg-white px-3 py-2 text-xs font-semibold text-slate-800 outline-none"
          />
          <button
            type="button"
            onClick={() => void copyText(mcpUrl, 'MCP Connection Link')}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#5628D9] px-3.5 py-2 font-['Open_Sans'] text-xs font-semibold text-white transition hover:bg-[#461EB8]"
          >
            <HugeiconsIcon icon={Copy01Icon} size={14} strokeWidth={2} />
            <span>Copy Link</span>
          </button>
        </div>
      </div>

      {/* Platform Setup Guide Tabs */}
      <div className="space-y-3">
        <div className="inline-flex rounded-xl border border-[#E6DEFF] bg-[#F8F6FF] p-1">
          {([
            { id: 'chatgpt', label: 'ChatGPT' },
            { id: 'claude', label: 'Claude' },
            { id: 'gemini', label: 'Gemini / Antigravity' },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setGuideTab(tab.id)}
              className={`rounded-lg px-3 py-1.5 font-['Open_Sans'] text-xs font-semibold transition ${
                guideTab === tab.id
                  ? 'bg-[#5628D9] text-white shadow-2xs'
                  : 'text-slate-600 hover:text-[#35168A]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {guideTab === 'chatgpt' && (
          <div className="rounded-xl border border-[#E6DEFF] bg-[#F8F6FF]/50 p-3.5 text-xs text-slate-700 space-y-1.5">
            <div className="font-bold text-slate-900">Connect in ChatGPT (OAuth):</div>
            <ol className="list-decimal space-y-1 pl-4 text-[11px] leading-relaxed text-slate-600">
              <li>Open <strong>ChatGPT → Settings → Apps &amp; Connectors</strong> (enable Developer Mode if creating a custom connector).</li>
              <li>Click <strong>Create Connector</strong>, enter Name <code className="rounded bg-white px-1 ring-1 ring-slate-200">KapitalWerk</code>, and paste the MCP Connection Link above.</li>
              <li>Select <strong>OAuth</strong> authentication (leave Client ID / Secret blank — dynamic registration handles it) and sign in to approve access.</li>
            </ol>
          </div>
        )}

        {guideTab === 'claude' && (
          <div className="rounded-xl border border-[#E6DEFF] bg-[#F8F6FF]/50 p-3.5 text-xs text-slate-700 space-y-1.5">
            <div className="font-bold text-slate-900">Connect in Claude (Custom Connector):</div>
            <ol className="list-decimal space-y-1 pl-4 text-[11px] leading-relaxed text-slate-600">
              <li>Open <strong>Claude → Settings → Connectors</strong> and click <strong>Add custom connector</strong>.</li>
              <li>Paste your MCP Connection Link (<code className="rounded bg-white px-1 ring-1 ring-slate-200">{mcpUrl}</code>) and click <strong>Add</strong>.</li>
              <li>Click <strong>Connect</strong> to open KapitalWerk&apos;s OAuth consent screen and grant Read / Edit access.</li>
            </ol>
          </div>
        )}

        {guideTab === 'gemini' && (
          <div className="space-y-3 rounded-xl border border-[#E6DEFF] bg-[#F8F6FF]/50 p-3.5 text-xs text-slate-700">
            <div>
              <div className="font-bold text-slate-900">Connect in Gemini CLI / Antigravity MCP:</div>
              <p className="mt-0.5 text-[11px] text-slate-600">
                Use the OAuth link directly in OAuth-compatible Gemini clients, or generate a revocable Personal Bearer Token below for <code className="rounded bg-white px-1 ring-1 ring-slate-200">mcp_config.json</code>.
              </p>
            </div>

            <form onSubmit={handleCreateToken} className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <input
                type="text"
                value={tokenLabel}
                onChange={(e) => setTokenLabel(e.target.value)}
                placeholder="Token label (e.g. Gemini CLI)"
                className="w-full flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-[#5628D9]"
              />
              <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-[#E6DEFF] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={tokenWrite}
                  onChange={(e) => setTokenWrite(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[#5628D9]"
                />
                <span>Allow Edit</span>
              </label>
              <button
                type="submit"
                disabled={creatingToken}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[#D4C6FB] bg-white px-3 py-1.5 text-xs font-semibold text-[#5628D9] transition hover:bg-[#F4F0FF] disabled:opacity-50"
              >
                <HugeiconsIcon icon={Add01Icon} size={13} strokeWidth={2.2} />
                <span>{creatingToken ? 'Creating...' : 'Generate Token'}</span>
              </button>
            </form>

            {revealedToken && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-2.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-emerald-800">
                  <span className="flex items-center gap-1">
                    <HugeiconsIcon icon={Key01Icon} size={13} strokeWidth={2} />
                    <span>New Token (copy now — shown once):</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => void copyText(revealedToken, 'Personal MCP Token')}
                    className="rounded bg-white px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-100"
                  >
                    Copy Token
                  </button>
                </div>
                <div className="font-mono-num break-all text-[11px] text-emerald-900">
                  {revealedToken}
                </div>
              </div>
            )}

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-slate-600">JSON Config Snippet</span>
                <button
                  type="button"
                  onClick={() => void copyText(geminiSnippet, 'MCP JSON Config')}
                  className="text-[11px] font-semibold text-[#5628D9] hover:underline"
                >
                  Copy JSON
                </button>
              </div>
              <pre className="font-mono-num overflow-x-auto rounded-lg border border-slate-200 bg-white p-2.5 text-[10px] leading-relaxed text-slate-700">
                {geminiSnippet}
              </pre>
            </div>
          </div>
        )}
      </div>

      {/* Active Connected AI Apps / Tokens */}
      <div className="space-y-2.5 border-t border-[#F4F0FF] pt-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-slate-800">
            Connected AI Apps &amp; Tokens ({connections.length})
          </h3>
          <button
            type="button"
            onClick={() => void loadConnections()}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 transition hover:text-[#5628D9]"
          >
            <HugeiconsIcon icon={RefreshIcon} size={12} strokeWidth={2} />
            <span>Refresh</span>
          </button>
        </div>

        {loading ? (
          <div className="py-3 text-xs text-slate-400">Loading connections...</div>
        ) : connections.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#D4C6FB] bg-[#F8F6FF]/50 px-4 py-4 text-center text-xs text-slate-500">
            No AI apps connected yet. Paste your MCP link into ChatGPT, Claude, or Gemini to authorize access.
          </div>
        ) : (
          <div className="space-y-2">
            {connections.map((conn) => {
              const canEdit = conn.scope.split(/\s+/).includes('mcp:write');
              return (
                <div
                  key={conn.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E6DEFF] bg-[#F8F6FF]/60 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-xs font-bold text-slate-900">
                        {conn.client_name}
                      </span>
                      <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-[#5628D9] ring-1 ring-[#D4C6FB]">
                        {conn.token_type === 'oauth' ? 'OAuth 2.1' : 'Personal Token'}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          canEdit
                            ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                            : 'bg-slate-100 text-slate-600 ring-1 ring-slate-200'
                        }`}
                      >
                        {canEdit ? 'Read & Edit' : 'Read Only'}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[10px] text-slate-500">
                      Connected {new Date(conn.created_at).toLocaleDateString()}
                      {conn.last_used_at
                        ? ` · Last used ${new Date(conn.last_used_at).toLocaleString()}`
                        : ' · Not used yet'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleRevoke(conn)}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-rose-600 transition hover:bg-rose-50"
                  >
                    <HugeiconsIcon icon={Delete02Icon} size={13} strokeWidth={2} />
                    <span>Disconnect</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
