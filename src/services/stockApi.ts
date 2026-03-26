// eslint-disable-next-line @typescript-eslint/no-require-imports
const YahooFinance = require('yahoo-finance2').default || require('yahoo-finance2');
const yahooFinance = new YahooFinance();
import { CandleData } from '@/types/stock';
import { calculateSMA, calculateEMA, calculateRSI, calculateMACD, calculateBollingerBands, calculateVolatility, calculateATR, generateTradingSignal } from '@/utils/technicalIndicators';

// ---------- Cache ----------
interface CacheEntry<T> { data: T; expiry: number; }
const cache = new Map<string, CacheEntry<unknown>>();

function getCached<T>(key: string): T | null {
  const entry = cache.get(key) as CacheEntry<T> | undefined;
  if (!entry) return null;
  if (Date.now() > entry.expiry) { cache.delete(key); return null; }
  return entry.data;
}
function setCache<T>(key: string, data: T, ttlMs: number) {
  cache.set(key, { data, expiry: Date.now() + ttlMs });
}

// ---------- Constants ----------
const QUOTE_TTL = 60_000;        // 60s
const HISTORY_TTL = 300_000;     // 5min
const HOLDERS_TTL = 600_000;     // 10min

export const TOP_SYMBOLS = [
  'RELIANCE', 'TCS', 'HDFCBANK', 'INFY', 'ICICIBANK',
  'HINDUNILVR', 'SBIN', 'BHARTIARTL', 'ITC', 'KOTAKBANK',
  'LT', 'AXISBANK', 'WIPRO', 'ADANIENT', 'TATAMOTORS',
  'MARUTI', 'SUNPHARMA', 'TITAN', 'BAJFINANCE', 'HCLTECH',
];

const SECTOR_MAP: Record<string, string> = {
  RELIANCE: 'Oil & Gas', TCS: 'IT', HDFCBANK: 'Banking', INFY: 'IT',
  ICICIBANK: 'Banking', HINDUNILVR: 'FMCG', SBIN: 'Banking',
  BHARTIARTL: 'Telecom', ITC: 'FMCG', KOTAKBANK: 'Banking',
  LT: 'Infrastructure', AXISBANK: 'Banking', WIPRO: 'IT',
  ADANIENT: 'Diversified', TATAMOTORS: 'Automobile', MARUTI: 'Automobile',
  SUNPHARMA: 'Pharma', TITAN: 'Consumer Goods', BAJFINANCE: 'Financial Services',
  HCLTECH: 'IT',
};

function nseSymbol(sym: string) { return `${sym}.NS`; }

// ---------- Fetch Quote ----------
export async function fetchQuote(symbol: string) {
  const cacheKey = `quote:${symbol}`;
  const cached = getCached<ReturnType<typeof transformQuote>>(cacheKey);
  if (cached) return cached;

  try {
    const result = await yahooFinance.quote(nseSymbol(symbol));
    const data = transformQuote(symbol, result);
    setCache(cacheKey, data, QUOTE_TTL);
    return data;
  } catch (e) {
    console.error(`Failed to fetch quote for ${symbol}:`, e);
    return null;
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function transformQuote(symbol: string, q: any) {
  return {
    symbol,
    name: q.longName || q.shortName || symbol,
    sector: SECTOR_MAP[symbol] || 'Unknown',
    exchange: 'NSE' as const,
    price: q.regularMarketPrice ?? 0,
    previousClose: q.regularMarketPreviousClose ?? 0,
    change: q.regularMarketChange ?? 0,
    changePercent: q.regularMarketChangePercent ?? 0,
    open: q.regularMarketOpen ?? 0,
    high: q.regularMarketDayHigh ?? 0,
    low: q.regularMarketDayLow ?? 0,
    volume: q.regularMarketVolume ?? 0,
    avgVolume: q.averageDailyVolume3Month ?? 0,
    marketCap: q.marketCap ?? 0,
    pe: q.trailingPE ?? 0,
    weekHigh52: q.fiftyTwoWeekHigh ?? 0,
    weekLow52: q.fiftyTwoWeekLow ?? 0,
    dayRange: { low: q.regularMarketDayLow ?? 0, high: q.regularMarketDayHigh ?? 0 },
  };
}

// ---------- Fetch History ----------
export async function fetchHistory(symbol: string, period: string = '6mo'): Promise<CandleData[]> {
  const cacheKey = `history:${symbol}:${period}`;
  const cached = getCached<CandleData[]>(cacheKey);
  if (cached) return cached;

  try {
    const result = await yahooFinance.chart(nseSymbol(symbol), {
      period1: getStartDate(period),
      interval: '1d',
    });

    const uniqueMap = new Map<string, CandleData>();
    
    (result.quotes || [])
      .filter((q: { date: Date | null }) => q.date)
      .forEach((q: { date: Date; open: number | null; high: number | null; low: number | null; close: number | null; volume: number | null }) => {
        const time = q.date!.toISOString().split('T')[0];
        uniqueMap.set(time, {
          time,
          open: +(q.open ?? 0).toFixed(2),
          high: +(q.high ?? 0).toFixed(2),
          low: +(q.low ?? 0).toFixed(2),
          close: +(q.close ?? 0).toFixed(2),
          volume: q.volume ?? 0,
        });
      });

    const candles: CandleData[] = Array.from(uniqueMap.values()).sort((a, b) => a.time.localeCompare(b.time));

    setCache(cacheKey, candles, HISTORY_TTL);
    return candles;
  } catch (e) {
    console.error(`Failed to fetch history for ${symbol}:`, e);
    return [];
  }
}

function getStartDate(period: string): string {
  const now = new Date();
  switch (period) {
    case '1mo': now.setMonth(now.getMonth() - 1); break;
    case '3mo': now.setMonth(now.getMonth() - 3); break;
    case '6mo': now.setMonth(now.getMonth() - 6); break;
    case '1y': now.setFullYear(now.getFullYear() - 1); break;
    default: now.setMonth(now.getMonth() - 6);
  }
  return now.toISOString().split('T')[0];
}

// ---------- Compute Indicators from Real Data ----------
export function computeIndicatorsFromCandles(candles: CandleData[]) {
  const closes = candles.map(c => c.close);
  const highs = candles.map(c => c.high);
  const lows = candles.map(c => c.low);

  const sma20 = calculateSMA(closes, 20);
  const sma50 = calculateSMA(closes, 50);
  const sma200 = calculateSMA(closes, 200);
  const ema20 = calculateEMA(closes, 20);
  const ema50 = calculateEMA(closes, 50);
  const rsi = calculateRSI(closes);
  const macd = calculateMACD(closes);
  const bb = calculateBollingerBands(closes);
  const vol = calculateVolatility(closes);
  const atr = calculateATR(highs, lows, closes);

  const currentPrice = closes[closes.length - 1];
  const bbRange = bb.upper - bb.lower;
  const bbPos = bbRange > 0 ? (currentPrice - bb.lower) / bbRange : 0.5;

  const signal = generateTradingSignal({
    rsi,
    macdHistogram: macd.histogram,
    priceVsSMA20: currentPrice - sma20,
    priceVsSMA50: currentPrice - sma50,
    bollingerPosition: bbPos,
  });

  return {
    indicators: { sma20, sma50, sma200, ema20, ema50, rsi, macd, bollingerBands: bb, volatility: vol, atr },
    signal,
  };
}

// ---------- Compute Projected Earnings (from technicals) ----------
export function computeProjections(candles: CandleData[]) {
  const closes = candles.map(c => c.close);
  if (closes.length < 20) return { oneHour: 0, oneDay: 0, confidence: 50 };

  const rsi = calculateRSI(closes);
  const macd = calculateMACD(closes);
  const sma20 = calculateSMA(closes, 20);
  const currentPrice = closes[closes.length - 1];
  
  // Score-based projection
  let momentum = 0;
  if (rsi < 30) momentum += 2;
  else if (rsi < 45) momentum += 1;
  else if (rsi > 70) momentum -= 2;
  else if (rsi > 55) momentum -= 0.5;

  if (macd.histogram > 0) momentum += 1;
  else momentum -= 1;

  if (currentPrice > sma20) momentum += 0.5;
  else momentum -= 0.5;

  // Recent trend
  const recentReturn = (closes[closes.length - 1] - closes[closes.length - 5]) / closes[closes.length - 5] * 100;
  
  const oneHour = momentum * 0.3 + recentReturn * 0.1;
  const oneDay = momentum * 0.8 + recentReturn * 0.3;
  const confidence = 50 + Math.min(Math.abs(momentum) * 8, 35);

  return { oneHour: +oneHour.toFixed(2), oneDay: +oneDay.toFixed(2), confidence: +confidence.toFixed(0) };
}

// ---------- Fetch Holders ----------
export async function fetchHolders(symbol: string) {
  const cacheKey = `holders:${symbol}`;
  const cached = getCached<HoldersData>(cacheKey);
  if (cached) return cached;

  try {
    const result = await yahooFinance.quoteSummary(nseSymbol(symbol), {
      modules: ['majorHoldersBreakdown', 'institutionOwnership', 'fundOwnership'],
    });

    const breakdown = result.majorHoldersBreakdown;
    const institutions = result.institutionOwnership?.ownershipList || [];
    const funds = result.fundOwnership?.ownershipList || [];

    const data: HoldersData = {
      promoterHolding: breakdown?.insidersPercentHeld != null ? +(breakdown.insidersPercentHeld * 100).toFixed(2) : null,
      fiiHolding: breakdown?.institutionsPercentHeld != null ? +(breakdown.institutionsPercentHeld * 100).toFixed(2) : null,
      diiHolding: null, // Yahoo doesn't distinguish DII separately
      publicHolding: breakdown?.insidersPercentHeld != null && breakdown?.institutionsPercentHeld != null
        ? +((1 - breakdown.insidersPercentHeld - breakdown.institutionsPercentHeld) * 100).toFixed(2) : null,
      institutionsCount: breakdown?.institutionsCount ?? null,
      institutionsFloatHeld: breakdown?.institutionsFloatPercentHeld != null ? +(breakdown.institutionsFloatPercentHeld * 100).toFixed(2) : null,
      topInstitutions: institutions.slice(0, 10).map((inst: InstitutionEntry) => ({
        name: inst.organization || 'Unknown',
        shares: inst.position?.raw ?? 0,
        value: inst.value?.raw ?? 0,
        percentHeld: inst.pctHeld?.raw != null ? +(inst.pctHeld.raw * 100).toFixed(2) : 0,
        changePercent: inst.pctChange?.raw != null ? +(inst.pctChange.raw * 100).toFixed(2) : 0,
      })),
      topFunds: funds.slice(0, 10).map((fund: FundEntry) => ({
        name: fund.organization || 'Unknown',
        shares: fund.position?.raw ?? 0,
        value: fund.value?.raw ?? 0,
        percentHeld: fund.pctHeld?.raw != null ? +(fund.pctHeld.raw * 100).toFixed(2) : 0,
        changePercent: fund.pctChange?.raw != null ? +(fund.pctChange.raw * 100).toFixed(2) : 0,
      })),
    };

    setCache(cacheKey, data, HOLDERS_TTL);
    return data;
  } catch (e) {
    console.error(`Failed to fetch holders for ${symbol}:`, e);
    return null;
  }
}

interface RawValue { raw?: number }
interface InstitutionEntry { organization?: string; position?: RawValue; value?: RawValue; pctHeld?: RawValue; pctChange?: RawValue }
interface FundEntry { organization?: string; position?: RawValue; value?: RawValue; pctHeld?: RawValue; pctChange?: RawValue }

export interface HolderEntry {
  name: string;
  shares: number;
  value: number;
  percentHeld: number;
  changePercent: number;
}

export interface HoldersData {
  promoterHolding: number | null;
  fiiHolding: number | null;
  diiHolding: number | null;
  publicHolding: number | null;
  institutionsCount: number | null;
  institutionsFloatHeld: number | null;
  topInstitutions: HolderEntry[];
  topFunds: HolderEntry[];
}

// ---------- Fetch Bulk Quotes ----------
export async function fetchBulkQuotes(symbols: string[] = TOP_SYMBOLS) {
  const results = await Promise.allSettled(symbols.map(s => fetchQuote(s)));
  return results
    .map((r, i) => r.status === 'fulfilled' ? r.value : null)
    .filter(Boolean);
}

// ---------- Fetch News Headlines for a Stock ----------
export async function fetchNewsHeadlines(symbol: string): Promise<{ title: string; link: string; publisher: string; publishedAt: string }[]> {
  const cacheKey = `news:${symbol}`;
  const cached = getCached<{ title: string; link: string; publisher: string; publishedAt: string }[]>(cacheKey);
  if (cached) return cached;

  try {
    const result = await yahooFinance.search(nseSymbol(symbol), { newsCount: 8 });
    const news = (result.news || []).map((n: { title: string; link: string; publisher?: string; providerPublishTime?: Date }) => ({
      title: n.title,
      link: n.link,
      publisher: n.publisher || 'Unknown',
      publishedAt: n.providerPublishTime ? n.providerPublishTime.toISOString() : new Date().toISOString(),
    }));
    setCache(cacheKey, news, QUOTE_TTL);
    return news;
  } catch (e) {
    console.error(`Failed to fetch news for ${symbol}:`, e);
    return [];
  }
}
