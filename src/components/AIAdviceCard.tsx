'use client';

import { useEffect, useState } from 'react';
import { StockAdvice } from '@/services/aiService';
import { Brain, TrendingUp, TrendingDown, Minus, Loader2, AlertCircle, CheckCircle, XCircle } from 'lucide-react';

interface Props { symbol: string; }

export default function AIAdviceCard({ symbol }: Props) {
  const [advice, setAdvice] = useState<StockAdvice | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/stocks/${symbol}/ai`)
      .then(r => r.json())
      .then(d => { if (d.advice) setAdvice(d.advice); else setError('No AI analysis available'); })
      .catch(() => setError('Failed to load AI analysis'))
      .finally(() => setLoading(false));
  }, [symbol]);

  if (loading) {
    return (
      <div className="card">
        <div className="card-header"><div className="card-title"><Brain size={16} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 8 }} />AI Analysis (FinBERT)</div></div>
        <div style={{ height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, color: 'var(--color-text-muted)' }}>
          <Loader2 size={20} className="text-accent" style={{ animation: 'spin 1s linear infinite' }} />
          Analyzing with FinBERT model...
        </div>
        <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (error || !advice) {
    return (
      <div className="card">
        <div className="card-header"><div className="card-title"><Brain size={16} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 8 }} />AI Analysis (FinBERT)</div></div>
        <div style={{ padding: 24, textAlign: 'center', color: 'var(--color-text-muted)' }}>
          <AlertCircle size={24} style={{ marginBottom: 8 }} />
          <div>{error || 'AI analysis not available'}</div>
          <div style={{ fontSize: 11, marginTop: 4 }}>Set HF_TOKEN in .env.local for FinBERT analysis</div>
        </div>
      </div>
    );
  }

  const sentimentColor = advice.overallSentiment === 'BULLISH' ? 'var(--color-success)' : advice.overallSentiment === 'BEARISH' ? 'var(--color-danger)' : 'var(--color-warning)';
  const sentimentIcon = advice.overallSentiment === 'BULLISH' ? <TrendingUp size={20} /> : advice.overallSentiment === 'BEARISH' ? <TrendingDown size={20} /> : <Minus size={20} />;

  return (
    <div className="card">
      <div className="card-header">
        <div className="card-title"><Brain size={16} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 8 }} />AI Analysis (FinBERT)</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: sentimentColor, fontWeight: 700, fontSize: 14 }}>
          {sentimentIcon} {advice.overallSentiment}
        </div>
      </div>

      {/* Summary */}
      <div style={{ padding: 14, background: 'var(--bg-tertiary)', borderRadius: 'var(--border-radius-md)', marginBottom: 16, borderLeft: `3px solid ${sentimentColor}` }}>
        <p style={{ fontSize: 13, lineHeight: 1.6, color: 'var(--color-text-secondary)' }}>{advice.summary}</p>
      </div>

      {/* Recommendation */}
      <div style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--color-accent)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>Recommendation</div>
        <p style={{ fontSize: 13, lineHeight: 1.6 }}>{advice.recommendation}</p>
      </div>

      {/* Key Points */}
      <div style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 8 }}>Key Signals</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {advice.keyPoints.map((point, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 12, color: 'var(--color-text-secondary)' }}>
              <span style={{ marginTop: 2, flexShrink: 0 }}>
                {point.includes('bullish') || point.includes('positive') || point.includes('above') || point.includes('oversold') || point.includes('opportunity')
                  ? <CheckCircle size={12} style={{ color: 'var(--color-success)' }} />
                  : point.includes('bearish') || point.includes('negative') || point.includes('below') || point.includes('overbought') || point.includes('caution')
                    ? <XCircle size={12} style={{ color: 'var(--color-danger)' }} />
                    : <Minus size={12} style={{ color: 'var(--color-text-dim)' }} />
                }
              </span>
              {point}
            </div>
          ))}
        </div>
      </div>

      {/* News Sentiment */}
      {advice.newsAnalysis.length > 0 && (
        <div>
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 8 }}>News Sentiment (FinBERT)</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 200, overflowY: 'auto' }}>
            {advice.newsAnalysis.map((news, i) => (
              <div key={i} style={{
                display: 'flex', alignItems: 'flex-start', gap: 8, padding: '8px 10px',
                background: 'var(--bg-card)', borderRadius: 'var(--border-radius-sm)',
                border: '1px solid var(--border-color)',
              }}>
                <span style={{
                  marginTop: 2, flexShrink: 0, width: 8, height: 8, borderRadius: '50%',
                  background: news.sentiment === 'positive' ? 'var(--color-success)' : news.sentiment === 'negative' ? 'var(--color-danger)' : 'var(--color-warning)',
                }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 12, lineHeight: 1.4 }}>{news.headline}</div>
                  <div style={{ display: 'flex', gap: 8, marginTop: 3 }}>
                    <span style={{
                      fontSize: 10, fontWeight: 700, textTransform: 'uppercase',
                      color: news.sentiment === 'positive' ? 'var(--color-success)' : news.sentiment === 'negative' ? 'var(--color-danger)' : 'var(--color-warning)',
                    }}>{news.sentiment}</span>
                    <span style={{ fontSize: 10, color: 'var(--color-text-dim)', fontFamily: 'var(--font-mono)' }}>{news.confidence}%</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
