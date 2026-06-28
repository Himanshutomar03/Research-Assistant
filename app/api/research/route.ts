import { NextRequest, NextResponse } from 'next/server';
import { runInvestmentAgent } from '@/lib/agent';

const YF_HEADERS = { 'User-Agent': 'Mozilla/5.0' };

type HistoricalYear = {
  year: string;
  revenue?: number;        revenueStr?: string;
  netIncome?: number;      netIncomeStr?: string;
  grossProfit?: number;    grossProfitStr?: string;
  operatingIncome?: number; operatingIncomeStr?: string;
};

async function fetchLivePrice(ticker: string) {
  try {
    const res = await fetch(
      `https://query1.finance.yahoo.com/v8/finance/chart/${ticker}?interval=1d&range=1d`,
      { headers: YF_HEADERS, next: { revalidate: 0 } },
    );
    if (!res.ok) return null;
    const data = await res.json();
    const meta = data?.chart?.result?.[0]?.meta;
    if (!meta?.regularMarketPrice) return null;

    const price     = meta.regularMarketPrice as number;
    const prevClose = (meta.chartPreviousClose ?? meta.previousClose ?? price) as number;
    const change    = price - prevClose;
    const pct       = (change / prevClose) * 100;
    const sym       = meta.currency === 'INR' ? '₹' : '$';

    return {
      price:         `${sym}${price.toFixed(2)}`,
      change:        `${change >= 0 ? '+' : ''}${change.toFixed(2)}`,
      changePercent: `${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%`,
    };
  } catch { return null; }
}

async function fetchChartData(ticker: string) {
  try {
    const res = await fetch(
      `https://query1.finance.yahoo.com/v8/finance/chart/${ticker}?interval=1d&range=3mo`,
      { headers: YF_HEADERS, next: { revalidate: 0 } },
    );
    if (!res.ok) return null;
    const data   = await res.json();
    const result = data?.chart?.result?.[0];
    if (!result) return null;

    const timestamps: number[] = result.timestamp ?? [];
    const closes: number[]     = result.indicators?.quote?.[0]?.close ?? [];

    return timestamps
      .map((ts, i) => ({ date: new Date(ts * 1000).toISOString().split('T')[0], price: closes[i] }))
      .filter(d => d.price != null && !isNaN(d.price));
  } catch { return null; }
}

async function fetchFinancials(ticker: string) {
  try {
    const modules = 'financialData,defaultKeyStatistics,summaryDetail,price';
    const res = await fetch(
      `https://query1.finance.yahoo.com/v10/finance/quoteSummary/${ticker}?modules=${modules}`,
      { headers: YF_HEADERS, next: { revalidate: 0 } },
    );
    if (!res.ok) return null;
    const data = await res.json();
    const fin  = data?.quoteSummary?.result?.[0];
    if (!fin) return null;

    const fd = fin.financialData        ?? {};
    const ks = fin.defaultKeyStatistics ?? {};
    const sd = fin.summaryDetail        ?? {};
    const p  = fin.price                ?? {};
    const fmt = (v: any): string => v?.fmt ?? 'N/A';

    return {
      revenue:         fmt(fd.totalRevenue),
      grossProfit:     fmt(fd.grossProfits),
      operatingMargin: fmt(fd.operatingMargins),
      profitMargin:    fmt(fd.profitMargins),
      returnOnEquity:  fmt(fd.returnOnEquity),
      debtToEquity:    fmt(fd.debtToEquity),
      currentRatio:    fmt(fd.currentRatio),
      freeCashFlow:    fmt(fd.freeCashflow),
      eps:             fmt(ks.trailingEps),
      forwardPE:       fmt(ks.forwardPE),
      week52High:      fmt(sd.fiftyTwoWeekHigh),
      week52Low:       fmt(sd.fiftyTwoWeekLow),
      beta:            fmt(sd.beta),
      dividendYield:   fmt(sd.dividendYield),
      marketCap:       fmt(p.marketCap),
    };
  } catch { return null; }
}

async function fetchHistoricalFinancials(ticker: string): Promise<HistoricalYear[] | null> {
  try {
    const now         = Math.floor(Date.now() / 1000);
    const sixYearsAgo = now - 6 * 365 * 24 * 60 * 60;
    const types       = 'annualTotalRevenue,annualNetIncome,annualGrossProfit,annualOperatingIncome';

    const res = await fetch(
      `https://query1.finance.yahoo.com/ws/fundamentals-timeseries/v1/finance/timeseries/${ticker}?type=${types}&period1=${sixYearsAgo}&period2=${now}`,
      { headers: YF_HEADERS, next: { revalidate: 0 } },
    );
    if (!res.ok) return null;

    const data    = await res.json();
    const results = (data?.timeseries?.result ?? []) as any[];

    const yearMap = new Map<string, HistoricalYear>();

    for (const item of results) {
      const type: string = item.meta?.type?.[0] ?? '';
      if (!type) continue;
      const entries: any[] = item[type] ?? [];

      for (const entry of entries) {
        const year: string = (entry.asOfDate as string)?.split('-')[0];
        if (!year) continue;
        if (!yearMap.has(year)) yearMap.set(year, { year });

        const row = yearMap.get(year)!;
        const raw: number = entry.reportedValue?.raw ?? 0;
        const fmt: string = entry.reportedValue?.fmt ?? 'N/A';

        if (type === 'annualTotalRevenue')     { row.revenue         = raw; row.revenueStr         = fmt; }
        if (type === 'annualNetIncome')        { row.netIncome        = raw; row.netIncomeStr        = fmt; }
        if (type === 'annualGrossProfit')      { row.grossProfit      = raw; row.grossProfitStr      = fmt; }
        if (type === 'annualOperatingIncome')  { row.operatingIncome  = raw; row.operatingIncomeStr  = fmt; }
      }
    }

    const sorted = [...yearMap.values()]
      .filter(d => d.revenue != null && d.revenue !== 0)
      .sort((a, b) => a.year.localeCompare(b.year))
      .slice(-5);

    return sorted.length > 0 ? sorted : null;
  } catch { return null; }
}

export async function POST(req: NextRequest) {
  try {
    const { company } = await req.json();
    if (!company || typeof company !== 'string') {
      return NextResponse.json({ error: 'Company name is required' }, { status: 400 });
    }

    const result = await runInvestmentAgent(company.trim());

    if (result.ticker) {
      const [live, chartData, financials, historicalFinancials] = await Promise.all([
        fetchLivePrice(result.ticker),
        fetchChartData(result.ticker),
        fetchFinancials(result.ticker),
        fetchHistoricalFinancials(result.ticker),
      ]);

      if (live) {
        result.metrics.price         = live.price;
        result.metrics.change        = live.change;
        result.metrics.changePercent = live.changePercent;
      }
      if (financials?.marketCap && financials.marketCap !== 'N/A') result.metrics.marketCap = financials.marketCap;
      if (financials?.revenue   && financials.revenue   !== 'N/A') result.metrics.revenue   = financials.revenue;

      result.chartData            = chartData            ?? [];
      result.financials           = financials           ?? null;
      result.historicalFinancials = historicalFinancials ?? null;
    }

    return NextResponse.json(result);
  } catch (err) {
    console.error('[Research API Error]', err);
    return NextResponse.json(
      { error: 'Failed to research company. Check your API keys and try again.' },
      { status: 500 },
    );
  }
}
