import React, { useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Building02Icon } from '@hugeicons/core-free-icons';

const PALETTE = [
  'bg-blue-600 text-white',
  'bg-indigo-600 text-white',
  'bg-emerald-600 text-white',
  'bg-amber-600 text-white',
  'bg-rose-600 text-white',
  'bg-cyan-600 text-white',
  'bg-violet-600 text-white',
];

const TICKER_DOMAINS: Record<string, string> = {
  // US Mega / Tech
  AAPL: 'apple.com',
  MSFT: 'microsoft.com',
  NVDA: 'nvidia.com',
  GOOG: 'google.com',
  GOOGL: 'google.com',
  AMZN: 'amazon.com',
  META: 'meta.com',
  TSLA: 'tesla.com',
  NFLX: 'netflix.com',
  AMD: 'amd.com',
  INTC: 'intel.com',
  AVGO: 'broadcom.com',
  ORCL: 'oracle.com',
  CRM: 'salesforce.com',
  ADBE: 'adobe.com',
  UBER: 'uber.com',
  SPOT: 'spotify.com',
  PYPL: 'paypal.com',
  V: 'visa.com',
  MA: 'mastercard.com',
  JPM: 'jpmorganchase.com',
  WMT: 'walmart.com',
  COST: 'costco.com',
  KO: 'coca-cola.com',
  PEP: 'pepsico.com',
  NKE: 'nike.com',
  DIS: 'thewaltdisneycompany.com',
  IBM: 'ibm.com',
  CSCO: 'cisco.com',
  QCOM: 'qualcomm.com',
  PLTR: 'palantir.com',
  NET: 'cloudflare.com',
  ANT: 'anthropic.com',
  // India NSE/BSE
  TCS: 'tcs.com',
  INFY: 'infosys.com',
  RELIANCE: 'ril.com',
  HDFCBANK: 'hdfcbank.com',
  ICICIBANK: 'icicibank.com',
  WIPRO: 'wipro.com',
  SBIN: 'sbi.co.in',
  TATAMOTORS: 'tatamotors.com',
  TATASTEEL: 'tatasteel.com',
  ITC: 'itcportal.com',
  BHARTIARTL: 'airtel.in',
  AXISBANK: 'axisbank.com',
  KOTAKBANK: 'kotak.com',
  HCLTECH: 'hcltech.com',
  LT: 'larsentoubro.com',
  MARUTI: 'marutisuzuki.com',
  SUNPHARMA: 'sunpharma.com',
  ADANIENT: 'adani.com',
  ZOMATO: 'zomato.com',
  BAJFINANCE: 'bajajfinserv.in',
  ASIANPAINT: 'asianpaints.com',
  TITAN: 'titan.co.in',
  NTPC: 'ntpc.co.in',
  ONGC: 'ongcindia.com',
};

function hashTicker(ticker: string): number {
  let h = 0;
  for (let i = 0; i < ticker.length; i++) {
    h = (h * 31 + ticker.charCodeAt(i)) >>> 0;
  }
  return h % PALETTE.length;
}

const LogoImage: React.FC<{ clean: string; logoUrl: string }> = ({ clean, logoUrl }) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    const colorClass = PALETTE[hashTicker(clean)];
    return (
      <div
        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[10.5px] font-bold tracking-tight shadow-2xs ${colorClass}`}
        title={clean}
      >
        {clean.slice(0, 2)}
      </div>
    );
  }

  return (
    <div
      className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white p-0.5 shadow-2xs"
      title={clean}
    >
      <img
        src={logoUrl}
        alt={clean}
        className="h-5 w-5 object-contain"
        loading="lazy"
        onError={() => setFailed(true)}
      />
    </div>
  );
};

export const CompanyBadge: React.FC<{ ticker: string }> = ({ ticker }) => {
  const clean = ticker.trim().toUpperCase().replace(/\.(NS|BO)$/i, '');

  if (!clean) {
    return (
      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-100 text-slate-400">
        <HugeiconsIcon icon={Building02Icon} size={15} strokeWidth={1.75} />
      </div>
    );
  }

  const domain = TICKER_DOMAINS[clean];
  const logoUrl = domain
    ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`
    : `https://financialmodelingprep.com/image-stock/${encodeURIComponent(clean)}.png`;

  return <LogoImage key={clean} clean={clean} logoUrl={logoUrl} />;
};
