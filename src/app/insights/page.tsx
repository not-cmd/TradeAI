'use client';

import { useEffect, useState } from 'react';
import { formatPercent } from '@/utils/format';
import { Brain, Activity, TrendingUp, TrendingDown, Minus, BarChart3, Zap, Loader2 } from 'lucide-react';

interface NewsItem { headline: string; sentiment: 'positive' | 'negative' | 'neutral'; confidence: number; }
interface StockAdvice {
  overallSentiment: 'BULLISH' | 'BEARISH' | 'NEUTRAL';
  sentimentScore: number;
  summary: string;
  keyPoints: string[];
  newsAnalysis: NewsItem[];
  recommendation: string;
}

const INSIGHT_SYMBOLS = ['RELIANCE', 'TCS', 'HDFCBANK', 'INFY', 'SBIN', 'BHARTIARTL', 'TATAMOTORS', 'WIPRO'];

function SentimentDot({ s }: { s: 'positive' | 'negative' | 'neutral' }) {
  const c = s === 'positive' ? 'var(--color-success)' : s === 'negative' ? 'var(--color-danger)' : 'var(--color-warning)';
  return <span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', background: c, flexShrink: 0 }} />;
}

export default function InsightsPage() {
  const [adviceMap, setAdviceMap] = useState<Record<string, StockAdvice>>({});
  const [loading, setLoading] = useState(true);
  const [indicators, setIndicators] = useState<Record<string, { rsi: number; macd: number; volatility: number; signal: string; sector: string }>>({});

  useEffect(() => {
    Promise.allSettled(
      INSIGHT_SYMBOLS.map(async (sym) => {
        const [aiRes, stockRes] = await Promise.all([
          fetch(`/api/stocks/${sym}/ai`).then(r => r.json()),
          fetch(`/api/stocks/${sym}`).then(r => r.json()),
        ]);
        return { sym, advice: aiRes.advice as StockAdvice, stock: stockRes };
      })
    ).then(results => {
      const advMap: Record<string, StockAdvice> = {};
      const indMap: Record<string, { rsi: number; macd: number; volatility: number; signal: string; sector: string }> = {};
      results.forEach(r => {
        if (r.status === 'fulfilled' && r.value.advice) {
          advMap[r.value.sym] = r.value.advice;
          if (r.value.stock?.indicators) {
            indMap[r.value.sym] = {
              rsi: r.value.stock.indicators.rsi,
              macd: r.value.stock.indicators.macd.histogram,
              volatility: r.value.stock.indicators.volatility,
              signal: r.value.stock.quote?.signal || 'HOLD',
              sector: r.value.stock.quote?.sector || '',
            };
          }
        }
      });
      setAdviceMap(advMap);
      setIndicators(indMap);
    }).finally(() => setLoading(false));
  }, []);

  const sectors = [
    { sector: 'IT', stocks: ['TCS', 'INFY', 'WIPRO'] },
    { sector: 'Banking', stocks: ['HDFCBANK', 'SBIN'] },
    { sector: 'Oil & Gas', stocks: ['RELIANCE'] },
    { sector: 'Telecom', stocks: ['BHARTIARTL'] },
    { sector: 'Automobile', stocks: ['TATAMOTORS'] },
  ];

  const getSectorSentiment = (stocks: string[]) => {
    const advices = stocks.map(s => adviceMap[s]).filter(Boolean);
    if (advices.length === 0) return { score: 50, trend: 'neutral' as const };
    const avgScore = advices.reduce((sum, a) => sum + a.sentimentScore, 0) / advices.length;
    return { score: Math.round(50 + avgScore / 2), trend: avgScore > 15 ? 'up' as const : avgScore < -15 ? 'down' as const : 'neutral' as const };
  };

  return (
    <>
      <div className="page-title"><Brain size={24} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 10, color: 'var(--color-accent)' }} />AI Insights & Observations</div>
      <div className="page-subtitle">Real-time sentiment analysis powered by HuggingFace FinBERT — analyzing live news for actionable insights</div>

      {loading ? (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 48, gap: 10, color: 'var(--color-text-muted)' }}>
          <Loader2 size={24} style={{ animation: 'spin 1s linear infinite' }} />
          Running FinBERT sentiment analysis on live news...
        </div>
      ) : (
        <>
          {/* Sector Sentiment */}
          <div className="card" style={{ marginBottom: 24 }}>
            <div className="card-header"><div className="card-title"><Activity size={16} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 8 }} />Sector Sentiment (AI-Powered)</div></div>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              {sectors.map(s => {
                const { score, trend } = getSectorSentiment(s.stocks);
                return (
                  <div key={s.sector} style={{ flex: '1 1 130px', padding: 14, background: 'var(--bg-tertiary)', borderRadius: 'var(--border-radius-md)', border: '1px solid var(--border-color)', textAlign: 'center' }}>
                    <div style={{ fontSize: 11, color: 'var(--color-text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em' }}>{s.sector}</div>
                    <div style={{ fontSize: 24, fontWeight: 800, fontFamily: 'var(--font-mono)', marginTop: 4, color: score >= 60 ? 'var(--color-success)' : score >= 45 ? 'var(--color-warning)' : 'var(--color-danger)' }}>{score}</div>
                    <div style={{ fontSize: 10, marginTop: 2 }}>
                      {trend === 'up' ? <TrendingUp size={10} className="text-success" /> : trend === 'down' ? <TrendingDown size={10} className="text-danger" /> : <Minus size={10} className="text-warning" />}
                      <span style={{ color: 'var(--color-text-dim)', marginLeft: 4 }}>{trend === 'up' ? 'Bullish' : trend === 'down' ? 'Bearish' : 'Neutral'}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Per-Stock AI Analysis */}
          <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 16 }}>
            <Zap size={18} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 8, color: 'var(--color-accent)' }} />
            AI Analysis per Stock (FinBERT)
          </h2>
          <div className="insights-grid" style={{ marginBottom: 32 }}>
            {Object.entries(adviceMap).map(([sym, advice]) => {
              const sentColor = advice.overallSentiment === 'BULLISH' ? 'var(--color-success)' : advice.overallSentiment === 'BEARISH' ? 'var(--color-danger)' : 'var(--color-warning)';
              return (
                <div key={sym} className="insight-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <span style={{ fontWeight: 800, fontSize: 16 }}>{sym}</span>
                    <span style={{ color: sentColor, fontWeight: 700, fontSize: 13, display: 'flex', alignItems: 'center', gap: 4 }}>
                      {advice.overallSentiment === 'BULLISH' ? <TrendingUp size={14} /> : advice.overallSentiment === 'BEARISH' ? <TrendingDown size={14} /> : <Minus size={14} />}
                      {advice.overallSentiment}
                    </span>
                  </div>
                  <p style={{ fontSize: 12, lineHeight: 1.5, color: 'var(--color-text-secondary)', marginBottom: 10 }}>{advice.recommendation}</p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {advice.newsAnalysis.slice(0, 3).map((n, i) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 6, fontSize: 11, color: 'var(--color-text-dim)' }}>
                        <SentimentDot s={n.sentiment} />
                        <span style={{ flex: 1, lineHeight: 1.3 }}>{n.headline}</span>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, flexShrink: 0 }}>{n.confidence}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Technical Indicator Table */}
          <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 16 }}>
            <BarChart3 size={18} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 8, color: 'var(--color-accent)' }} />
            Technical Indicator Summary
          </h2>
          <div className="card" style={{ marginBottom: 32, overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                  {['Stock', 'RSI', 'MACD', 'Volatility', 'AI Sentiment', 'Signal'].map(h => (
                    <th key={h} style={{ textAlign: h === 'Stock' ? 'left' : h === 'Signal' || h === 'AI Sentiment' ? 'center' : 'right', padding: '10px 12px', color: 'var(--color-text-muted)', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {INSIGHT_SYMBOLS.map(sym => {
                  const ind = indicators[sym];
                  const adv = adviceMap[sym];
                  if (!ind) return null;
                  const sigClass = ind.signal.toLowerCase().replace('_', '-');
                  return (
                    <tr key={sym} style={{ borderBottom: '1px solid var(--border-color)' }}>
                      <td style={{ padding: '10px 12px' }}>
                        <span style={{ fontWeight: 700 }}>{sym}</span>
                        <span style={{ fontSize: 11, color: 'var(--color-text-dim)', marginLeft: 6 }}>{ind.sector}</span>
                      </td>
                      <td style={{ padding: '10px 12px', textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 600, color: ind.rsi > 70 ? 'var(--color-danger)' : ind.rsi < 30 ? 'var(--color-success)' : 'var(--color-text-primary)' }}>{ind.rsi.toFixed(1)}</td>
                      <td style={{ padding: '10px 12px', textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 600, color: ind.macd >= 0 ? 'var(--color-success)' : 'var(--color-danger)' }}>{ind.macd.toFixed(2)}</td>
                      <td style={{ padding: '10px 12px', textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{ind.volatility.toFixed(1)}%</td>
                      <td style={{ padding: '10px 12px', textAlign: 'center' }}>
                        {adv ? (
                          <span style={{ color: adv.overallSentiment === 'BULLISH' ? 'var(--color-success)' : adv.overallSentiment === 'BEARISH' ? 'var(--color-danger)' : 'var(--color-warning)', fontWeight: 700, fontSize: 12 }}>{adv.overallSentiment}</span>
                        ) : '—'}
                      </td>
                      <td style={{ padding: '10px 12px', textAlign: 'center' }}>
                        <span className={`stock-signal signal-${sigClass}`} style={{ fontSize: 10 }}>{ind.signal.replace('_', ' ')}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </>
  );
}
