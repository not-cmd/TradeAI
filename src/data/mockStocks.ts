import { StockQuote, CandleData, TechnicalIndicators } from '@/types/stock';
import { calculateSMA, calculateEMA, calculateRSI, calculateMACD, calculateBollingerBands, calculateVolatility, calculateATR, generateTradingSignal } from '@/utils/technicalIndicators';

function seededRandom(seed: number): () => number {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

function generateCandleData(basePrice: number, days: number, seed: number): CandleData[] {
  const rng = seededRandom(seed);
  const candles: CandleData[] = [];
  let price = basePrice;
  const startDate = new Date(); startDate.setDate(startDate.getDate() - days);
  for (let i = 0; i < days; i++) {
    const date = new Date(startDate); date.setDate(date.getDate() + i);
    if (date.getDay() === 0 || date.getDay() === 6) continue;
    const dailyVol = price * (0.005 + rng() * 0.025);
    const dir = rng() > 0.47 ? 1 : -1;
    const open = price;
    const close = price + dir * dailyVol * (0.3 + rng() * 0.7);
    const high = Math.max(open, close) + dailyVol * rng() * 0.5;
    const low = Math.min(open, close) - dailyVol * rng() * 0.5;
    const volume = Math.floor(500000 + rng() * 5000000);
    candles.push({ time: date.toISOString().split('T')[0], open: +open.toFixed(2), high: +high.toFixed(2), low: +low.toFixed(2), close: +close.toFixed(2), volume });
    price = close;
  }
  return candles;
}

export const INDIAN_STOCKS = [
  { symbol: 'RELIANCE', name: 'Reliance Industries Ltd', sector: 'Oil & Gas', basePrice: 2485, seed: 1 },
  { symbol: 'TCS', name: 'Tata Consultancy Services', sector: 'IT', basePrice: 3890, seed: 2 },
  { symbol: 'HDFCBANK', name: 'HDFC Bank Ltd', sector: 'Banking', basePrice: 1652, seed: 3 },
  { symbol: 'INFY', name: 'Infosys Ltd', sector: 'IT', basePrice: 1823, seed: 4 },
  { symbol: 'ICICIBANK', name: 'ICICI Bank Ltd', sector: 'Banking', basePrice: 1245, seed: 5 },
  { symbol: 'HINDUNILVR', name: 'Hindustan Unilever Ltd', sector: 'FMCG', basePrice: 2310, seed: 6 },
  { symbol: 'SBIN', name: 'State Bank of India', sector: 'Banking', basePrice: 782, seed: 7 },
  { symbol: 'BHARTIARTL', name: 'Bharti Airtel Ltd', sector: 'Telecom', basePrice: 1589, seed: 8 },
  { symbol: 'ITC', name: 'ITC Ltd', sector: 'FMCG', basePrice: 428, seed: 9 },
  { symbol: 'KOTAKBANK', name: 'Kotak Mahindra Bank', sector: 'Banking', basePrice: 1780, seed: 10 },
  { symbol: 'LT', name: 'Larsen & Toubro Ltd', sector: 'Infrastructure', basePrice: 3420, seed: 11 },
  { symbol: 'AXISBANK', name: 'Axis Bank Ltd', sector: 'Banking', basePrice: 1135, seed: 12 },
  { symbol: 'WIPRO', name: 'Wipro Ltd', sector: 'IT', basePrice: 452, seed: 13 },
  { symbol: 'ADANIENT', name: 'Adani Enterprises Ltd', sector: 'Diversified', basePrice: 2780, seed: 14 },
  { symbol: 'TATAMOTORS', name: 'Tata Motors Ltd', sector: 'Automobile', basePrice: 645, seed: 15 },
  { symbol: 'MARUTI', name: 'Maruti Suzuki India', sector: 'Automobile', basePrice: 12450, seed: 16 },
  { symbol: 'SUNPHARMA', name: 'Sun Pharmaceutical', sector: 'Pharma', basePrice: 1678, seed: 17 },
  { symbol: 'TITAN', name: 'Titan Company Ltd', sector: 'Consumer Goods', basePrice: 3250, seed: 18 },
  { symbol: 'BAJFINANCE', name: 'Bajaj Finance Ltd', sector: 'Financial Services', basePrice: 6890, seed: 19 },
  { symbol: 'HCLTECH', name: 'HCL Technologies', sector: 'IT', basePrice: 1590, seed: 20 },
];

const candleDataCache: Record<string, CandleData[]> = {};
function getCandleData(symbol: string): CandleData[] {
  if (candleDataCache[symbol]) return candleDataCache[symbol];
  const stock = INDIAN_STOCKS.find(s => s.symbol === symbol);
  if (!stock) return [];
  const candles = generateCandleData(stock.basePrice, 180, stock.seed);
  candleDataCache[symbol] = candles;
  return candles;
}

function computeIndicators(closePrices: number[], candles: CandleData[]): TechnicalIndicators {
  const highs = candles.map(c => c.high);
  const lows = candles.map(c => c.low);
  const closes = candles.map(c => c.close);
  return {
    sma20: calculateSMA(closePrices, 20), sma50: calculateSMA(closePrices, 50), sma200: calculateSMA(closePrices, 200),
    ema20: calculateEMA(closePrices, 20), ema50: calculateEMA(closePrices, 50),
    rsi: calculateRSI(closePrices), macd: calculateMACD(closePrices),
    bollingerBands: calculateBollingerBands(closePrices), volatility: calculateVolatility(closePrices),
    atr: calculateATR(highs, lows, closes),
  };
}

export function getTopStocks(): StockQuote[] {
  return INDIAN_STOCKS.map(stock => {
    const candles = getCandleData(stock.symbol);
    const closePrices = candles.map(c => c.close);
    const last = candles[candles.length - 1], prev = candles[candles.length - 2];
    const price = last.close, previousClose = prev.close;
    const change = price - previousClose, changePercent = (change / previousClose) * 100;
    const ind = computeIndicators(closePrices, candles);
    const cp = closePrices[closePrices.length - 1];
    const bbR = ind.bollingerBands.upper - ind.bollingerBands.lower;
    const bbPos = bbR > 0 ? (cp - ind.bollingerBands.lower) / bbR : 0.5;
    const signal = generateTradingSignal({ rsi: ind.rsi, macdHistogram: ind.macd.histogram, priceVsSMA20: cp - ind.sma20, priceVsSMA50: cp - ind.sma50, bollingerPosition: bbPos });
    const rng = seededRandom(stock.seed + 100);
    const oneHour = (rng() - 0.4) * 4, oneDay = (rng() - 0.35) * 8;
    const vols = candles.map(c => c.volume), avgVol = vols.reduce((s, v) => s + v, 0) / vols.length;
    return {
      symbol: stock.symbol, name: stock.name, sector: stock.sector, exchange: 'NSE' as const,
      price, previousClose, change, changePercent, open: last.open, high: last.high, low: last.low,
      volume: last.volume, avgVolume: avgVol, marketCap: price * (1e7 + rng() * 9e7),
      pe: 15 + rng() * 35, weekHigh52: Math.max(...closePrices) * 1.05, weekLow52: Math.min(...closePrices) * 0.95,
      dayRange: { low: last.low, high: last.high }, signal,
      projectedEarnings: { oneHour, oneDay, timeframe: 'intraday', confidence: 60 + rng() * 30 },
      sparklineData: closePrices.slice(-20),
    };
  }).sort((a, b) => b.projectedEarnings.oneDay - a.projectedEarnings.oneDay);
}

export function getStockDetails(symbol: string) {
  const stock = INDIAN_STOCKS.find(s => s.symbol === symbol);
  if (!stock) return null;
  const candles = getCandleData(symbol);
  const closePrices = candles.map(c => c.close);
  const indicators = computeIndicators(closePrices, candles);
  const quote = getTopStocks().find(q => q.symbol === symbol);
  return { quote: quote!, candles, indicators };
}

export function getStockCandles(symbol: string): CandleData[] { return getCandleData(symbol); }

export function getStockIndicators(symbol: string): TechnicalIndicators | null {
  const candles = getCandleData(symbol);
  if (candles.length === 0) return null;
  return computeIndicators(candles.map(c => c.close), candles);
}

export function getIndexData() {
  return {
    nifty50: { value: 23742.50, change: 127.35, changePercent: 0.54 },
    sensex: { value: 78349.90, change: 418.25, changePercent: 0.54 },
    niftyBank: { value: 51234.80, change: -89.45, changePercent: -0.17 },
  };
}
