'use client';

import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { CandleData } from '@/types/stock';
import { generateRiskAgents, computeFullRiskMetrics } from '@/utils/riskCalculations';
import { calculateSMA } from '@/utils/technicalIndicators';
import { formatINR, formatPercent, formatVolume, getRiskStatusColor } from '@/utils/format';
import PriceChart from '@/components/PriceChart';
import HoldingsCard from '@/components/HoldingsCard';
import AIAdviceCard from '@/components/AIAdviceCard';
import { ArrowLeft, ArrowUpRight, ArrowDownRight, Shield, Activity, BarChart3, Loader2 } from 'lucide-react';

interface StockDetailData {
  quote: {
    symbol: string; name: string; sector: string; exchange: string;
    price: number; previousClose: number; change: number; changePercent: number;
    open: number; high: number; low: number; volume: number; avgVolume: number;
    pe: number; weekHigh52: number; weekLow52: number;
    signal: string;
    projectedEarnings: { oneHour: number; oneDay: number; confidence: number };
  };
  candles: CandleData[];
  indicators: {
    sma20: number; sma50: number; sma200: number; ema20: number; ema50: number;
    rsi: number; macd: { macdLine: number; signalLine: number; histogram: number };
    bollingerBands: { upper: number; middle: number; lower: number };
    volatility: number; atr: number;
  };
  news: { title: string; link: string; publisher: string; publishedAt: string }[];
}

export default function StockDetailPage({ params }: { params: Promise<{ symbol: string }> }) {
  const { symbol } = use(params);
  const sym = symbol.toUpperCase();
  const [data, setData] = useState<StockDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/stocks/${sym}`)
      .then(r => r.json())
      .then(d => {
        if (d.error) setError(d.error);
        else setData(d);
      })
      .catch(() => setError(`Failed to load data for ${sym}`))
      .finally(() => setLoading(false));
  }, [sym]);

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 48, gap: 10, color: 'var(--color-text-muted)' }}>
        <Loader2 size={24} style={{ animation: 'spin 1s linear infinite' }} /> Loading {sym} data...
        <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div>
        <Link href="/" className="back-btn"><ArrowLeft size={14} /> Back to Dashboard</Link>
        <div className="card" style={{ textAlign: 'center', padding: 48 }}>
          <h2>Stock not found</h2>
          <p style={{ color: 'var(--color-text-muted)', marginTop: 8 }}>{error || `Symbol "${sym}" is not available.`}</p>
        </div>
      </div>
    );
  }

  const { quote, candles, indicators } = data;
  const closePrices = candles.map(c => c.close);
  const isPositive = quote.change >= 0;

  // SMA overlay data
  const sma20Data = candles.length >= 20 ? candles.slice(19).map((c, i) => ({
    time: c.time, value: calculateSMA(closePrices.slice(0, i + 20), 20),
  })) : [];
  const sma50Data = candles.length >= 50 ? candles.slice(49).map((c, i) => ({
    time: c.time, value: calculateSMA(closePrices.slice(0, i + 50), 50),
  })) : [];

  // Projection
  const lastCandle = candles[candles.length - 1];
  const lastPrice = lastCandle?.close || quote.price;
  const projData: { time: string; value: number }[] = lastCandle ? [{ time: lastCandle.time, value: lastPrice }] : [];
  if (lastCandle) {
    for (let i = 1; i <= 10; i++) {
      const date = new Date(lastCandle.time);
      date.setDate(date.getDate() + i);
      if (date.getDay() === 0 || date.getDay() === 6) continue;
      const drift = (quote.projectedEarnings?.oneDay || 0) / 100 / 5;
      projData.push({ time: date.toISOString().split('T')[0], value: +(lastPrice * (1 + drift * i + Math.sin(i) * 0.005)).toFixed(2) });
    }
  }

  // Risk agents
  const riskAgents = generateRiskAgents(quote.price, indicators.volatility, computeFullRiskMetrics(closePrices).var95, quote.volume, quote.avgVolume, indicators.rsi);
  const riskMetrics = computeFullRiskMetrics(closePrices);
  const signalClass = (quote.signal || 'HOLD').toLowerCase().replace('_', '-');

  return (
    <>
      <Link href="/" className="back-btn"><ArrowLeft size={14} /> Back to Dashboard</Link>

      {/* Stock Header */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <h1 style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-0.03em' }}>{quote.symbol}</h1>
              <span className={`stock-signal signal-${signalClass}`} style={{ fontSize: 12 }}>{(quote.signal || 'HOLD').replace('_', ' ')}</span>
            </div>
            <div style={{ fontSize: 14, color: 'var(--color-text-secondary)', marginTop: 4 }}>{quote.name}</div>
            <div className="stock-sector" style={{ marginTop: 6 }}>{quote.sector} · NSE</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 36, fontWeight: 800, fontFamily: 'var(--font-mono)', letterSpacing: '-0.03em' }}>{formatINR(quote.price)}</div>
            <div className={`stock-change ${isPositive ? 'positive' : 'negative'}`} style={{ fontSize: 16 }}>
              {isPositive ? <ArrowUpRight size={16} style={{ display: 'inline', verticalAlign: 'middle' }} /> : <ArrowDownRight size={16} style={{ display: 'inline', verticalAlign: 'middle' }} />}
              {' '}{formatINR(Math.abs(quote.change)).replace('₹', '')} ({formatPercent(quote.changePercent)})
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 24, marginTop: 16, paddingTop: 16, borderTop: '1px solid var(--border-color)', flexWrap: 'wrap' }}>
          {quote.projectedEarnings && (
            <>
              <div>
                <div style={{ fontSize: 11, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>Projected (1hr)</div>
                <div className={`${quote.projectedEarnings.oneHour >= 0 ? 'text-success' : 'text-danger'}`} style={{ fontSize: 20, fontWeight: 700, fontFamily: 'var(--font-mono)' }}>{formatPercent(quote.projectedEarnings.oneHour)}</div>
              </div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>Projected (1 Day)</div>
                <div className={`${quote.projectedEarnings.oneDay >= 0 ? 'text-success' : 'text-danger'}`} style={{ fontSize: 20, fontWeight: 700, fontFamily: 'var(--font-mono)' }}>{formatPercent(quote.projectedEarnings.oneDay)}</div>
              </div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>Confidence</div>
                <div style={{ fontSize: 20, fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--color-accent)' }}>{quote.projectedEarnings.confidence.toFixed(0)}%</div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Price Chart */}
      <div style={{ marginBottom: 20 }}><PriceChart candles={candles} sma20Data={sma20Data} sma50Data={sma50Data} projectionData={projData} /></div>

      {/* Key Metrics + Technicals */}
      <div className="dashboard-grid" style={{ marginBottom: 20 }}>
        <div className="card">
          <div className="card-header"><div><div className="card-title"><BarChart3 size={16} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 8 }} />Key Metrics</div></div></div>
          <div className="metrics-grid">
            <div className="metric-card"><div className="metric-label">Open</div><div className="metric-value">{formatINR(quote.open)}</div></div>
            <div className="metric-card"><div className="metric-label">Day High</div><div className="metric-value text-success">{formatINR(quote.high)}</div></div>
            <div className="metric-card"><div className="metric-label">Day Low</div><div className="metric-value text-danger">{formatINR(quote.low)}</div></div>
            <div className="metric-card"><div className="metric-label">Volume</div><div className="metric-value">{formatVolume(quote.volume)}</div></div>
            <div className="metric-card"><div className="metric-label">Avg Volume</div><div className="metric-value">{formatVolume(quote.avgVolume)}</div></div>
            <div className="metric-card"><div className="metric-label">P/E Ratio</div><div className="metric-value">{quote.pe ? quote.pe.toFixed(1) : '—'}</div></div>
            <div className="metric-card"><div className="metric-label">52W High</div><div className="metric-value">{formatINR(quote.weekHigh52)}</div></div>
            <div className="metric-card"><div className="metric-label">52W Low</div><div className="metric-value">{formatINR(quote.weekLow52)}</div></div>
          </div>
        </div>
        <div className="card">
          <div className="card-header"><div><div className="card-title"><Activity size={16} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 8 }} />Technical Indicators</div></div></div>
          <div className="metrics-grid">
            <div className="metric-card">
              <div className="metric-label">RSI (14)</div>
              <div className={`metric-value ${indicators.rsi > 70 ? 'text-danger' : indicators.rsi < 30 ? 'text-success' : ''}`}>{indicators.rsi.toFixed(1)}</div>
              <div className="metric-sub">{indicators.rsi > 70 ? 'Overbought' : indicators.rsi < 30 ? 'Oversold' : 'Neutral'}</div>
            </div>
            <div className="metric-card"><div className="metric-label">SMA 20</div><div className="metric-value">{formatINR(indicators.sma20)}</div></div>
            <div className="metric-card"><div className="metric-label">SMA 50</div><div className="metric-value">{formatINR(indicators.sma50)}</div></div>
            <div className="metric-card"><div className="metric-label">EMA 20</div><div className="metric-value">{formatINR(indicators.ema20)}</div></div>
            <div className="metric-card">
              <div className="metric-label">MACD</div>
              <div className={`metric-value ${indicators.macd.histogram >= 0 ? 'text-success' : 'text-danger'}`}>{indicators.macd.macdLine.toFixed(2)}</div>
              <div className="metric-sub">Signal: {indicators.macd.signalLine.toFixed(2)}</div>
            </div>
            <div className="metric-card"><div className="metric-label">Volatility</div><div className="metric-value">{indicators.volatility.toFixed(1)}%</div></div>
            <div className="metric-card"><div className="metric-label">BB Upper</div><div className="metric-value">{formatINR(indicators.bollingerBands.upper)}</div></div>
            <div className="metric-card"><div className="metric-label">BB Lower</div><div className="metric-value">{formatINR(indicators.bollingerBands.lower)}</div></div>
          </div>
        </div>
      </div>

      {/* Holdings + AI Advice */}
      <div className="dashboard-grid" style={{ marginBottom: 20 }}>
        <HoldingsCard symbol={sym} />
        <AIAdviceCard symbol={sym} />
      </div>

      {/* Risk Agents */}
      <div className="card">
        <div className="card-header"><div className="card-title"><Shield size={16} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 8 }} />Risk Agents</div></div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 12 }}>
          {riskAgents.map(agent => (
            <div key={agent.name} className="risk-agent">
              <div className="risk-agent-dot" style={{ background: getRiskStatusColor(agent.status) }} />
              <div style={{ flex: 1 }}>
                <div className="risk-agent-name">{agent.name}</div>
                <div className="risk-agent-msg">{agent.message}</div>
                <div className="risk-agent-time">Status: <span style={{ color: getRiskStatusColor(agent.status), fontWeight: 600 }}>{agent.status}</span></div>
              </div>
            </div>
          ))}
        </div>
        <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid var(--border-color)' }}>
          <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
            <div><div className="metric-label">VaR (95%)</div><div style={{ fontSize: 16, fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--color-danger)' }}>-{riskMetrics.var95.toFixed(2)}%</div></div>
            <div><div className="metric-label">Max Drawdown</div><div style={{ fontSize: 16, fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--color-danger)' }}>-{riskMetrics.maxDrawdown.toFixed(2)}%</div></div>
            <div><div className="metric-label">Sharpe Ratio</div><div style={{ fontSize: 16, fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--color-accent)' }}>{riskMetrics.sharpeRatio.toFixed(2)}</div></div>
          </div>
        </div>
      </div>

      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </>
  );
}
