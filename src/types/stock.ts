export interface Stock {
  symbol: string;
  name: string;
  sector: string;
  exchange: 'NSE' | 'BSE';
  logo?: string;
}

export interface StockQuote {
  symbol: string;
  name: string;
  sector: string;
  exchange: 'NSE' | 'BSE';
  price: number;
  previousClose: number;
  change: number;
  changePercent: number;
  open: number;
  high: number;
  low: number;
  volume: number;
  avgVolume: number;
  marketCap: number;
  pe: number;
  weekHigh52: number;
  weekLow52: number;
  dayRange: { low: number; high: number };
  signal: TradingSignal;
  projectedEarnings: ProjectedEarnings;
  sparklineData: number[];
}

export interface ProjectedEarnings {
  oneHour: number;
  oneDay: number;
  timeframe: string;
  confidence: number;
}

export type TradingSignal = 'STRONG_BUY' | 'BUY' | 'HOLD' | 'SELL' | 'STRONG_SELL';

export interface CandleData {
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface TechnicalIndicators {
  sma20: number;
  sma50: number;
  sma200: number;
  ema20: number;
  ema50: number;
  rsi: number;
  macd: {
    macdLine: number;
    signalLine: number;
    histogram: number;
  };
  bollingerBands: {
    upper: number;
    middle: number;
    lower: number;
  };
  volatility: number;
  atr: number;
}

export interface RiskMetrics {
  var95: number;
  var99: number;
  cvar: number;
  sharpeRatio: number;
  beta: number;
  maxDrawdown: number;
  stressTestResult: StressTestResult;
}

export interface StressTestResult {
  scenario: string;
  impactPercent: number;
  portfolioLoss: number;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
}

export interface RiskAgent {
  name: string;
  type: 'position_limiter' | 'var' | 'stress_testing' | 'correlation' | 'stop_loss';
  status: 'OK' | 'WARNING' | 'ALERT' | 'CRITICAL';
  message: string;
  value?: number;
  threshold?: number;
  lastUpdated: string;
}

export interface AIInsight {
  id: string;
  type: 'prediction' | 'sentiment' | 'event' | 'technical' | 'risk';
  title: string;
  description: string;
  impact: 'POSITIVE' | 'NEGATIVE' | 'NEUTRAL';
  confidence: number;
  source: string;
  timestamp: string;
  relatedStocks: string[];
}

export interface MarketEvent {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  impact: 'POSITIVE' | 'NEGATIVE' | 'NEUTRAL';
  sectors: string[];
}

export interface UserPreferences {
  timeHorizon: 'intraday' | 'swing' | 'positional';
  riskTolerance: 'conservative' | 'moderate' | 'aggressive';
  alertThresholds: {
    priceChange: number;
    volumeSpike: number;
    rsiOverbought: number;
    rsiOversold: number;
  };
  watchlist: string[];
  cardVisibility: {
    technicalIndicators: boolean;
    riskAgents: boolean;
    aiInsights: boolean;
    sentimentAnalysis: boolean;
  };
}

export interface PortfolioPosition {
  symbol: string;
  name: string;
  quantity: number;
  avgPrice: number;
  currentPrice: number;
  pnl: number;
  pnlPercent: number;
  allocation: number;
}
