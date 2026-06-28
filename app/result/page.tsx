'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { ArrowLeft, TrendingUp, TrendingDown, CheckCircle, XCircle, Loader2 } from 'lucide-react';

type HistoricalYear = {
  year: string;
  revenue?: number;         revenueStr?: string;
  netIncome?: number;       netIncomeStr?: string;
  grossProfit?: number;     grossProfitStr?: string;
  operatingIncome?: number; operatingIncomeStr?: string;
};

export type ResearchResult = {
  company: string;
  ticker: string;
  verdict: 'INVEST' | 'PASS';
  score: number;
  summary: string;
  reasoning: string;
  pros: string[];
  cons: string[];
  metrics: {
    price: string;
    change: string;
    changePercent: string;
    marketCap: string;
    peRatio: string;
    revenue: string;
    sector: string;
  };
  news: Array<{
    title: string;
    source: string;
    sentiment: 'positive' | 'negative' | 'neutral';
    url: string;
  }>;
  chartData?: Array<{ date: string; price: number }>;
  financials?: {
    revenue: string; grossProfit: string; operatingMargin: string;
    profitMargin: string; returnOnEquity: string; debtToEquity: string;
    currentRatio: string; freeCashFlow: string; eps: string;
    forwardPE: string; week52High: string; week52Low: string;
    beta: string; dividendYield: string; marketCap: string;
  } | null;
  historicalFinancials?: HistoricalYear[] | null;
};

function PriceChart({ data, isPositive }: { data: Array<{ date: string; price: number }>; isPositive: boolean }) {
  if (!data || data.length < 2) return null;

  const W = 1000, H = 180;
  const pad = { t: 16, r: 16, b: 36, l: 60 };
  const innerW = W - pad.l - pad.r;
  const innerH = H - pad.t - pad.b;

  const prices = data.map(d => d.price);
  const minP   = Math.min(...prices);
  const maxP   = Math.max(...prices);
  const range  = maxP - minP || 1;

  const xS = (i: number) => pad.l + (i / (data.length - 1)) * innerW;
  const yS = (p: number) => pad.t + (1 - (p - minP) / range) * innerH;

  const linePath = data.map((d, i) => `${i === 0 ? 'M' : 'L'}${xS(i).toFixed(1)},${yS(d.price).toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L${xS(data.length - 1).toFixed(1)},${(pad.t + innerH).toFixed(1)} L${xS(0).toFixed(1)},${(pad.t + innerH).toFixed(1)}Z`;

  const color   = isPositive ? '#22c55e' : '#ef4444';
  const labelIdx = [0, 0.25, 0.5, 0.75, 1].map(t => Math.round(t * (data.length - 1)));
  const yLabels = [maxP, (maxP + minP) / 2, minP];
  const fmtP    = (p: number) => p >= 1000 ? `${(p / 1000).toFixed(1)}K` : p.toFixed(p < 10 ? 2 : 0);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
      <defs>
        <linearGradient id="cgrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"   stopColor={color} stopOpacity="0.22" />
          <stop offset="100%" stopColor={color} stopOpacity="0"    />
        </linearGradient>
      </defs>
      {yLabels.map(p => (
        <line key={p} x1={pad.l} y1={yS(p)} x2={W - pad.r} y2={yS(p)} stroke="#1e293b" strokeWidth="1" />
      ))}
      <path d={areaPath} fill="url(#cgrad)" />
      <path d={linePath} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={xS(data.length - 1)} cy={yS(prices[prices.length - 1])} r="4" fill={color} />
      {labelIdx.map(i => (
        <text key={i} x={xS(i)} y={H - 6} textAnchor="middle" fill="#475569" fontSize="11" fontFamily="Inter,sans-serif">
          {new Date(data[i].date + 'T12:00:00Z').toLocaleDateString('en', { month: 'short', day: 'numeric' })}
        </text>
      ))}
      {yLabels.map(p => (
        <text key={p} x={pad.l - 6} y={yS(p) + 4} textAnchor="end" fill="#64748b" fontSize="11" fontFamily="Inter,sans-serif">
          {fmtP(p)}
        </text>
      ))}
    </svg>
  );
}

function FinancialBarChart({ data }: { data: HistoricalYear[] }) {
  if (!data || data.length === 0) return null;

  const W = 1000, H = 230;
  const pad = { t: 32, r: 16, b: 40, l: 72 };
  const innerW = W - pad.l - pad.r;
  const innerH = H - pad.t - pad.b;

  const revenues = data.map(d => d.revenue ?? 0);
  const incomes  = data.map(d => Math.abs(d.netIncome ?? 0));
  const maxVal   = Math.max(...revenues, ...incomes) || 1;

  const groupW    = innerW / data.length;
  const barW      = groupW * 0.28;
  const gapW      = groupW * 0.06;
  const barGroup  = 2 * barW + gapW;
  const barOffset = (groupW - barGroup) / 2;

  const revX   = (i: number) => pad.l + i * groupW + barOffset;
  const incX   = (i: number) => revX(i) + barW + gapW;
  const cx     = (i: number) => pad.l + i * groupW + groupW / 2;
  const yTop   = (v: number) => pad.t + (1 - v / maxVal) * innerH;
  const barH   = (v: number) => (v / maxVal) * innerH;
  const fmtY   = (v: number) => {
    if (v >= 1e12) return `${(v / 1e12).toFixed(1)}T`;
    if (v >= 1e9)  return `${(v / 1e9).toFixed(1)}B`;
    if (v >= 1e7)  return `${(v / 1e7).toFixed(1)}Cr`;
    if (v >= 1e6)  return `${(v / 1e6).toFixed(1)}M`;
    return v.toFixed(0);
  };

  const gridTicks = [0, 0.25, 0.5, 0.75, 1];

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
      <rect x={pad.l}      y={8}  width={12} height={10} rx={2} fill="#3b82f6" opacity={0.85} />
      <text x={pad.l + 16} y={17} fill="#94a3b8" fontSize={11} fontFamily="Inter,sans-serif">Revenue</text>
      <rect x={pad.l + 90}      y={8}  width={12} height={10} rx={2} fill="#22c55e" opacity={0.85} />
      <text x={pad.l + 106} y={17} fill="#94a3b8" fontSize={11} fontFamily="Inter,sans-serif">Net Income</text>

      {gridTicks.map(t => {
        const yy = pad.t + t * innerH;
        return (
          <g key={t}>
            <line x1={pad.l} y1={yy} x2={W - pad.r} y2={yy} stroke="#1e293b" strokeWidth={1} />
            <text x={pad.l - 6} y={yy + 4} textAnchor="end" fill="#475569" fontSize={10} fontFamily="Inter,sans-serif">
              {fmtY(maxVal * (1 - t))}
            </text>
          </g>
        );
      })}

      {data.map((d, i) => {
        const rev = d.revenue  ?? 0;
        const inc = d.netIncome ?? 0;
        return (
          <g key={d.year}>
            {rev > 0 && (
              <rect x={revX(i)} y={yTop(rev)} width={barW} height={barH(rev)}
                rx={3} fill="#3b82f6" opacity={0.85} />
            )}
            {inc !== 0 && (
              <rect x={incX(i)} y={yTop(Math.abs(inc))} width={barW} height={barH(Math.abs(inc))}
                rx={3} fill={inc >= 0 ? '#22c55e' : '#ef4444'} opacity={0.85} />
            )}
            <text x={cx(i)} y={H - 10} textAnchor="middle" fill="#475569" fontSize={12} fontFamily="Inter,sans-serif">
              {d.year}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function ResultContent() {
  const searchParams = useSearchParams();
  const router       = useRouter();
  const company      = searchParams.get('company') || '';

  const [result,  setResult]  = useState<ResearchResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');

  useEffect(() => {
    if (!company) return;
    setLoading(true);
    setError('');

    fetch('/api/research', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ company }),
    })
      .then(res => res.json())
      .then(data => {
        if (data.error) setError(data.error);
        else setResult(data);
        setLoading(false);
      })
      .catch(() => {
        setError('Something went wrong. Please try again.');
        setLoading(false);
      });
  }, [company]);

  const isInvest   = result?.verdict === 'INVEST';
  const isUp       = result?.metrics.change.startsWith('+') ?? false;

  const finRows = result?.financials ? [
    ['Revenue (TTM)',    result.financials.revenue],
    ['Gross Profit',     result.financials.grossProfit],
    ['Free Cash Flow',   result.financials.freeCashFlow],
    ['EPS (TTM)',        result.financials.eps],
    ['Operating Margin', result.financials.operatingMargin],
    ['Net Margin',       result.financials.profitMargin],
    ['Return on Equity', result.financials.returnOnEquity],
    ['Debt / Equity',    result.financials.debtToEquity],
    ['Forward P/E',      result.financials.forwardPE],
    ['52-Week High',     result.financials.week52High],
    ['52-Week Low',      result.financials.week52Low],
    ['Beta',             result.financials.beta],
  ] : [];

  return (
    <main className="min-h-screen bg-slate-950">

      <nav className="border-b border-slate-800 sticky top-0 z-50 bg-slate-950">
        <div className="max-w-6xl mx-auto px-8 py-5 flex justify-between items-center">
          <button
            onClick={() => router.push('/')}
            className="flex items-center gap-2 text-slate-400 hover:text-white transition bg-slate-900 border border-slate-700 px-4 py-2 rounded-lg text-sm font-medium"
          >
            <ArrowLeft size={16} /> Back
          </button>
          <h1 className="text-xl font-bold text-white">AI Investment Agent</h1>
        </div>
      </nav>

      <div className="max-w-6xl mx-auto px-8 py-12">

        {loading && (
          <div className="flex flex-col items-center justify-center py-32 gap-6">
            <Loader2 size={48} className="text-blue-500 animate-spin" />
            <h2 className="text-2xl font-bold text-white">
              Researching <span className="text-blue-400">{company}</span>…
            </h2>
            <p className="text-slate-400">AI agent is searching the web and analyzing financials…</p>
          </div>
        )}

        {!loading && error && (
          <div className="flex flex-col items-center justify-center py-32 gap-4">
            <p className="text-red-400 text-lg">⚠️ {error}</p>
            <button onClick={() => router.push('/')}
              className="bg-blue-600 text-white px-6 py-3 rounded-xl font-semibold hover:bg-blue-700 transition">
              Try Again
            </button>
          </div>
        )}

        {!loading && result && (
          <div className="flex flex-col gap-8 fade">

            <div className={`bg-slate-900 rounded-2xl p-8 border ${isInvest ? 'border-green-500/30' : 'border-red-500/30'}`}>
              <div className="flex items-start justify-between flex-wrap gap-6">
                <div>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-12 h-12 rounded-xl bg-slate-800 flex items-center justify-center text-2xl font-bold text-white">
                      {company[0].toUpperCase()}
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-white">{result.company}</h2>
                      <span className="text-slate-400 text-sm">{result.ticker}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 mb-4">
                    {isInvest ? <CheckCircle size={32} className="text-green-400" /> : <XCircle size={32} className="text-red-400" />}
                    <span className={`text-5xl font-black ${isInvest ? 'text-green-400' : 'text-red-400'}`}>{result.verdict}</span>
                  </div>
                  <p className="text-slate-300 max-w-xl">{result.summary}</p>
                </div>
                <div className="flex flex-col items-center gap-2">
                  <div className={`w-24 h-24 rounded-full border-4 flex flex-col items-center justify-center ${isInvest ? 'border-green-400' : 'border-red-400'}`}>
                    <span className={`text-3xl font-black ${isInvest ? 'text-green-400' : 'text-red-400'}`}>{result.score}</span>
                    {isInvest ? <TrendingUp size={14} className="text-green-400" /> : <TrendingDown size={14} className="text-red-400" />}
                  </div>
                  <span className="text-slate-400 text-sm">Score</span>
                </div>
              </div>
            </div>

            {result.chartData && result.chartData.length > 1 && (
              <div className="bg-slate-900 rounded-2xl p-6 border border-slate-800">
                <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
                  <h3 className="text-lg font-bold text-white">
                    Price Chart <span className="text-slate-500 text-sm font-normal ml-1">(3 months)</span>
                  </h3>
                  <div className={`flex items-center gap-2 text-sm font-semibold px-3 py-1 rounded-full ${isUp ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'}`}>
                    <span className="text-xl font-bold text-white">{result.metrics.price}</span>
                    <span>{result.metrics.change} ({result.metrics.changePercent})</span>
                  </div>
                </div>
                <PriceChart data={result.chartData} isPositive={isUp} />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
              <div className="bg-slate-900 rounded-2xl p-6 border border-slate-800">
                <h3 className="text-lg font-bold text-white mb-4">Stock Metrics</h3>
                <div className={`rounded-xl p-4 mb-4 ${isUp ? 'bg-green-500/10 border border-green-500/20' : 'bg-red-500/10 border border-red-500/20'}`}>
                  <span className="text-3xl font-bold text-white">{result.metrics.price}</span>
                  <span className={`ml-3 font-semibold ${isUp ? 'text-green-400' : 'text-red-400'}`}>
                    {result.metrics.change} ({result.metrics.changePercent})
                  </span>
                </div>
                {[
                  ['Market Cap', result.metrics.marketCap],
                  ['P/E Ratio',  result.metrics.peRatio],
                  ['Revenue',    result.metrics.revenue],
                  ['Sector',     result.metrics.sector],
                ].map(([label, value]) => (
                  <div key={label} className="flex justify-between py-3 border-b border-slate-800">
                    <span className="text-slate-400 text-sm">{label}</span>
                    <span className="text-white text-sm font-semibold">{value}</span>
                  </div>
                ))}
              </div>

              <div className="bg-slate-900 rounded-2xl p-6 border border-slate-800">
                <h3 className="text-lg font-bold text-white mb-4">Recent News</h3>
                <div className="flex flex-col gap-3">
                  {(result.news ?? []).map((item, i) => (
                    <div key={i} className="p-3 rounded-xl bg-slate-800 border border-slate-700">
                      {item.url && item.url !== '#' ? (
                        <a href={item.url} target="_blank" rel="noopener noreferrer"
                          className="text-white text-sm hover:text-blue-400 transition line-clamp-2">
                          {item.title}
                        </a>
                      ) : (
                        <p className="text-white text-sm line-clamp-2">{item.title}</p>
                      )}
                      <div className="flex items-center gap-2 mt-2">
                        <span className="text-slate-400 text-xs">{item.source}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                          item.sentiment === 'positive' ? 'bg-green-500/20 text-green-400' :
                          item.sentiment === 'negative' ? 'bg-red-500/20 text-red-400' :
                          'bg-yellow-500/20 text-yellow-400'
                        }`}>{item.sentiment}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {result.financials && finRows.some(([, v]) => v !== 'N/A') && (
              <div className="bg-slate-900 rounded-2xl p-6 border border-slate-800">
                <h3 className="text-lg font-bold text-white mb-5">
                  Financial Highlights
                  <span className="ml-2 text-xs text-slate-500 font-normal">via Yahoo Finance</span>
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {finRows.map(([label, value]) => (
                    <div key={label} className="bg-slate-800 border border-slate-700 rounded-xl p-4">
                      <p className="text-slate-500 text-xs mb-1.5">{label}</p>
                      <p className={`font-semibold text-sm ${value === 'N/A' ? 'text-slate-500' : 'text-white'}`}>{value}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {result.historicalFinancials && result.historicalFinancials.length > 0 && (
              <div className="bg-slate-900 rounded-2xl p-6 border border-slate-800">
                <h3 className="text-lg font-bold text-white mb-1">
                  Annual Financial History
                  <span className="ml-2 text-xs text-slate-500 font-normal">
                    last {result.historicalFinancials.length} fiscal years
                  </span>
                </h3>
                <p className="text-slate-500 text-xs mb-6">Source: Yahoo Finance • All values in reported currency</p>

                <FinancialBarChart data={result.historicalFinancials} />

                <div className="overflow-x-auto mt-6">
                  <table className="w-full text-sm min-w-[560px]">
                    <thead>
                      <tr className="border-b border-slate-700">
                        {['Year', 'Revenue', 'Gross Profit', 'Operating Income', 'Net Income'].map(h => (
                          <th key={h} className={`py-3 text-slate-400 font-medium text-xs uppercase tracking-wide ${h === 'Year' ? 'text-left pr-4' : 'text-right px-3'}`}>
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {result.historicalFinancials.map((row, i) => (
                        <tr key={row.year} className={`border-b border-slate-800 ${i % 2 === 0 ? 'bg-slate-800/30' : ''}`}>
                          <td className="py-3 text-white font-bold pr-4">{row.year}</td>
                          <td className="py-3 text-right text-blue-400 font-medium px-3">{row.revenueStr ?? '—'}</td>
                          <td className="py-3 text-right text-slate-300 px-3">{row.grossProfitStr ?? '—'}</td>
                          <td className="py-3 text-right text-slate-300 px-3">{row.operatingIncomeStr ?? '—'}</td>
                          <td className={`py-3 text-right font-semibold pl-3 ${
                            (row.netIncome ?? 0) >= 0 ? 'text-green-400' : 'text-red-400'
                          }`}>{row.netIncomeStr ?? '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="bg-slate-900 rounded-2xl p-8 border border-slate-800">
              <h3 className="text-lg font-bold text-white mb-4">AI Reasoning</h3>
              <p className="text-slate-300 mb-6 leading-relaxed">{result.reasoning}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <p className="text-green-400 font-semibold mb-3">✓ Strengths</p>
                  {result.pros.map((p, i) => (
                    <div key={i} className="flex gap-2 mb-2 p-3 bg-green-500/10 border border-green-500/20 rounded-xl">
                      <span className="text-green-400 text-sm">{p}</span>
                    </div>
                  ))}
                </div>
                <div>
                  <p className="text-red-400 font-semibold mb-3">✗ Risks</p>
                  {result.cons.map((c, i) => (
                    <div key={i} className="flex gap-2 mb-2 p-3 bg-red-500/10 border border-red-500/20 rounded-xl">
                      <span className="text-red-400 text-sm">{c}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

          </div>
        )}
      </div>
    </main>
  );
}

export default function ResultPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <Loader2 size={40} className="text-blue-500 animate-spin" />
      </div>
    }>
      <ResultContent />
    </Suspense>
  );
}
