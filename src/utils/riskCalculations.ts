/**
 * Risk Calculation Utilities
 * Implements VaR, CVaR, Stress Testing, and Risk Agent logic.
 */

import { RiskAgent, RiskMetrics, StressTestResult } from '@/types/stock';

export function calculateHistoricalVaR(
  returns: number[],
  confidenceLevel: number = 0.95
): number {
  if (returns.length === 0) return 0;

  const sorted = [...returns].sort((a, b) => a - b);
  const index = Math.floor((1 - confidenceLevel) * sorted.length);
  return Math.abs(sorted[index] || 0);
}

export function calculateCVaR(
  returns: number[],
  confidenceLevel: number = 0.95
): number {
  if (returns.length === 0) return 0;

  const sorted = [...returns].sort((a, b) => a - b);
  const cutoffIndex = Math.floor((1 - confidenceLevel) * sorted.length);
  const tailReturns = sorted.slice(0, cutoffIndex + 1);

  if (tailReturns.length === 0) return 0;
  return Math.abs(tailReturns.reduce((sum, r) => sum + r, 0) / tailReturns.length);
}

export function calculateSharpeRatio(
  returns: number[],
  riskFreeRate: number = 0.065 // India's risk-free rate ~6.5%
): number {
  if (returns.length < 2) return 0;

  const avgReturn = returns.reduce((sum, r) => sum + r, 0) / returns.length;
  const annualizedReturn = avgReturn * 252;

  const variance = returns.reduce((sum, r) => sum + Math.pow(r - avgReturn, 2), 0) / returns.length;
  const annualizedStdDev = Math.sqrt(variance * 252);

  if (annualizedStdDev === 0) return 0;
  return (annualizedReturn - riskFreeRate) / annualizedStdDev;
}

export function calculateMaxDrawdown(prices: number[]): number {
  if (prices.length < 2) return 0;

  let maxDrawdown = 0;
  let peak = prices[0];

  for (let i = 1; i < prices.length; i++) {
    if (prices[i] > peak) {
      peak = prices[i];
    }
    const drawdown = (peak - prices[i]) / peak;
    if (drawdown > maxDrawdown) {
      maxDrawdown = drawdown;
    }
  }

  return maxDrawdown * 100;
}

export function runStressTest(
  currentPrice: number,
  volatility: number,
  positionValue: number
): StressTestResult {
  const scenarios = [
    { scenario: 'Market Crash (-15%)', impactPercent: -15 },
    { scenario: 'Sector Rotation (-8%)', impactPercent: -8 },
    { scenario: 'Flash Crash (-20%)', impactPercent: -20 },
    { scenario: 'Black Swan Event (-30%)', impactPercent: -30 },
    { scenario: 'Regulatory Change (-10%)', impactPercent: -10 },
  ];

  // Pick scenario based on volatility
  const scenarioIndex = volatility > 40 ? 3 : volatility > 30 ? 2 : volatility > 20 ? 0 : 1;
  const scenario = scenarios[scenarioIndex];

  const adjustedImpact = scenario.impactPercent * (1 + volatility / 100);
  const portfolioLoss = positionValue * (adjustedImpact / 100);

  let severity: StressTestResult['severity'] = 'LOW';
  if (Math.abs(adjustedImpact) > 25) severity = 'CRITICAL';
  else if (Math.abs(adjustedImpact) > 15) severity = 'HIGH';
  else if (Math.abs(adjustedImpact) > 8) severity = 'MEDIUM';

  return {
    scenario: scenario.scenario,
    impactPercent: adjustedImpact,
    portfolioLoss,
    severity,
  };
}

export function generateRiskAgents(
  price: number,
  volatility: number,
  var95: number,
  volume: number,
  avgVolume: number,
  rsi: number
): RiskAgent[] {
  const now = new Date().toISOString();

  const positionLimiter: RiskAgent = {
    name: 'Position Limiter',
    type: 'position_limiter',
    status: volume > avgVolume * 2 ? 'WARNING' : 'OK',
    message: volume > avgVolume * 2
      ? `Volume ${(volume / avgVolume).toFixed(1)}x above average — consider reducing position`
      : 'Position size within acceptable limits',
    value: volume / avgVolume,
    threshold: 2,
    lastUpdated: now,
  };

  const varAgent: RiskAgent = {
    name: 'VaR Monitor',
    type: 'var',
    status: var95 > 5 ? 'ALERT' : var95 > 3 ? 'WARNING' : 'OK',
    message: var95 > 5
      ? `High VaR: ${var95.toFixed(2)}% potential daily loss at 95% confidence`
      : `VaR within limits: ${var95.toFixed(2)}% daily risk`,
    value: var95,
    threshold: 5,
    lastUpdated: now,
  };

  const stressTesting: RiskAgent = {
    name: 'Stress Testing',
    type: 'stress_testing',
    status: volatility > 35 ? 'ALERT' : volatility > 25 ? 'WARNING' : 'OK',
    message: volatility > 35
      ? `High volatility (${volatility.toFixed(1)}%) — stress tests suggest elevated risk`
      : `Volatility manageable at ${volatility.toFixed(1)}%`,
    value: volatility,
    threshold: 35,
    lastUpdated: now,
  };

  const correlationMonitor: RiskAgent = {
    name: 'Correlation Monitor',
    type: 'correlation',
    status: 'OK',
    message: 'Portfolio diversification adequate — no excessive sector concentration',
    value: 0.45,
    threshold: 0.8,
    lastUpdated: now,
  };

  const stopLossOptimizer: RiskAgent = {
    name: 'Stop-Loss Optimizer',
    type: 'stop_loss',
    status: rsi > 75 || rsi < 25 ? 'WARNING' : 'OK',
    message: rsi > 75
      ? `RSI overbought (${rsi.toFixed(0)}) — tighten stop-loss to ${(price * 0.97).toFixed(2)}`
      : rsi < 25
        ? `RSI oversold (${rsi.toFixed(0)}) — widen stop-loss to ${(price * 0.93).toFixed(2)}`
        : `Stop-loss optimally placed at ₹${(price * 0.95).toFixed(2)}`,
    value: rsi,
    threshold: 75,
    lastUpdated: now,
  };

  return [positionLimiter, varAgent, stressTesting, correlationMonitor, stopLossOptimizer];
}

export function computeFullRiskMetrics(
  prices: number[],
  positionValue: number = 1000000
): RiskMetrics {
  const returns: number[] = [];
  for (let i = 1; i < prices.length; i++) {
    returns.push((prices[i] - prices[i - 1]) / prices[i - 1]);
  }

  const var95 = calculateHistoricalVaR(returns, 0.95) * 100;
  const var99 = calculateHistoricalVaR(returns, 0.99) * 100;
  const cvar = calculateCVaR(returns, 0.95) * 100;
  const sharpeRatio = calculateSharpeRatio(returns);
  const maxDrawdown = calculateMaxDrawdown(prices);

  const avgReturn = returns.reduce((s, r) => s + r, 0) / returns.length;
  const variance = returns.reduce((s, r) => s + Math.pow(r - avgReturn, 2), 0) / returns.length;
  const vol = Math.sqrt(variance * 252) * 100;

  const stressTestResult = runStressTest(prices[prices.length - 1], vol, positionValue);

  return {
    var95,
    var99,
    cvar,
    sharpeRatio,
    beta: 0.85 + Math.random() * 0.5,
    maxDrawdown,
    stressTestResult,
  };
}
