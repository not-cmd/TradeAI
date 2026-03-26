/**
 * Technical Indicator Calculations
 * Pure functions for computing trading indicators from price data.
 */

export function calculateSMA(prices: number[], period: number): number {
  if (prices.length < period) return prices[prices.length - 1] || 0;
  const slice = prices.slice(-period);
  return slice.reduce((sum, p) => sum + p, 0) / period;
}

export function calculateEMA(prices: number[], period: number): number {
  if (prices.length === 0) return 0;
  if (prices.length < period) return calculateSMA(prices, prices.length);

  const multiplier = 2 / (period + 1);
  let ema = calculateSMA(prices.slice(0, period), period);

  for (let i = period; i < prices.length; i++) {
    ema = (prices[i] - ema) * multiplier + ema;
  }
  return ema;
}

export function calculateRSI(prices: number[], period: number = 14): number {
  if (prices.length < period + 1) return 50;

  const changes: number[] = [];
  for (let i = 1; i < prices.length; i++) {
    changes.push(prices[i] - prices[i - 1]);
  }

  const recentChanges = changes.slice(-period);
  let avgGain = 0;
  let avgLoss = 0;

  for (const change of recentChanges) {
    if (change > 0) avgGain += change;
    else avgLoss += Math.abs(change);
  }

  avgGain /= period;
  avgLoss /= period;

  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - 100 / (1 + rs);
}

export function calculateMACD(
  prices: number[],
  fastPeriod: number = 12,
  slowPeriod: number = 26,
  signalPeriod: number = 9
): { macdLine: number; signalLine: number; histogram: number } {
  const fastEMA = calculateEMA(prices, fastPeriod);
  const slowEMA = calculateEMA(prices, slowPeriod);
  const macdLine = fastEMA - slowEMA;

  // Simplified signal line calculation
  const macdValues: number[] = [];
  for (let i = slowPeriod; i <= prices.length; i++) {
    const slice = prices.slice(0, i);
    const fast = calculateEMA(slice, fastPeriod);
    const slow = calculateEMA(slice, slowPeriod);
    macdValues.push(fast - slow);
  }

  const signalLine = macdValues.length >= signalPeriod
    ? calculateEMA(macdValues, signalPeriod)
    : macdLine;

  return {
    macdLine,
    signalLine,
    histogram: macdLine - signalLine,
  };
}

export function calculateBollingerBands(
  prices: number[],
  period: number = 20,
  stdDevMultiplier: number = 2
): { upper: number; middle: number; lower: number } {
  const middle = calculateSMA(prices, period);
  const slice = prices.slice(-period);

  const variance = slice.reduce((sum, p) => sum + Math.pow(p - middle, 2), 0) / period;
  const stdDev = Math.sqrt(variance);

  return {
    upper: middle + stdDevMultiplier * stdDev,
    middle,
    lower: middle - stdDevMultiplier * stdDev,
  };
}

export function calculateVolatility(prices: number[], period: number = 20): number {
  if (prices.length < 2) return 0;

  const returns: number[] = [];
  const slice = prices.slice(-period - 1);
  for (let i = 1; i < slice.length; i++) {
    returns.push(Math.log(slice[i] / slice[i - 1]));
  }

  const avgReturn = returns.reduce((sum, r) => sum + r, 0) / returns.length;
  const variance = returns.reduce((sum, r) => sum + Math.pow(r - avgReturn, 2), 0) / returns.length;

  // Annualized volatility (252 trading days)
  return Math.sqrt(variance * 252) * 100;
}

export function calculateATR(
  highs: number[],
  lows: number[],
  closes: number[],
  period: number = 14
): number {
  if (highs.length < 2) return 0;

  const trueRanges: number[] = [];
  for (let i = 1; i < highs.length; i++) {
    const tr = Math.max(
      highs[i] - lows[i],
      Math.abs(highs[i] - closes[i - 1]),
      Math.abs(lows[i] - closes[i - 1])
    );
    trueRanges.push(tr);
  }

  const recentTR = trueRanges.slice(-period);
  return recentTR.reduce((sum, tr) => sum + tr, 0) / recentTR.length;
}

export function generateTradingSignal(indicators: {
  rsi: number;
  macdHistogram: number;
  priceVsSMA20: number;
  priceVsSMA50: number;
  bollingerPosition: number;
}): 'STRONG_BUY' | 'BUY' | 'HOLD' | 'SELL' | 'STRONG_SELL' {
  let score = 0;

  // RSI
  if (indicators.rsi < 30) score += 2;
  else if (indicators.rsi < 40) score += 1;
  else if (indicators.rsi > 70) score -= 2;
  else if (indicators.rsi > 60) score -= 1;

  // MACD
  if (indicators.macdHistogram > 0) score += 1;
  else score -= 1;

  // Price vs SMA
  if (indicators.priceVsSMA20 > 0 && indicators.priceVsSMA50 > 0) score += 1;
  else if (indicators.priceVsSMA20 < 0 && indicators.priceVsSMA50 < 0) score -= 1;

  // Bollinger position (0 = lower band, 1 = upper band)
  if (indicators.bollingerPosition < 0.2) score += 1;
  else if (indicators.bollingerPosition > 0.8) score -= 1;

  if (score >= 3) return 'STRONG_BUY';
  if (score >= 1) return 'BUY';
  if (score <= -3) return 'STRONG_SELL';
  if (score <= -1) return 'SELL';
  return 'HOLD';
}
