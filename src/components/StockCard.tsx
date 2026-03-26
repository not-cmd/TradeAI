'use client';

import Link from 'next/link';
import { StockQuote } from '@/types/stock';
import { formatINR, formatPercent } from '@/utils/format';
import Sparkline from './Sparkline';
import { TrendingUp, TrendingDown, ArrowUpRight, ArrowDownRight, Star } from 'lucide-react';

interface StockCardProps {
  stock: StockQuote;
  rank?: number;
  inWatchlist?: boolean;
  onWatchlistToggle?: () => void;
}

export default function StockCard({ stock, rank, inWatchlist, onWatchlistToggle }: StockCardProps) {
  const isPositive = stock.change >= 0;
  const signalClass = (stock.signal || 'HOLD').toLowerCase().replace('_', '-');
  const isTopPick = rank !== undefined && rank < 3;

  return (
    <div className={`stock-card ${isPositive ? 'bullish' : 'bearish'} ${isTopPick ? 'top-pick' : ''} fade-in`} style={{ animationDelay: `${(rank || 0) * 50}ms`, position: 'relative' }}>
      {/* Watchlist button */}
      {onWatchlistToggle && (
        <button
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); onWatchlistToggle(); }}
          style={{
            position: 'absolute', top: 10, right: isTopPick ? 80 : 10, zIndex: 2,
            background: inWatchlist ? 'var(--color-accent-dim)' : 'transparent',
            border: `1px solid ${inWatchlist ? 'var(--color-accent)' : 'var(--border-color)'}`,
            borderRadius: 6, padding: '4px 6px', cursor: 'pointer', transition: 'all 0.2s',
            display: 'flex', alignItems: 'center', gap: 3,
            color: inWatchlist ? 'var(--color-accent)' : 'var(--color-text-dim)',
            fontSize: 10, fontWeight: 600, fontFamily: 'var(--font-sans)',
          }}
          title={inWatchlist ? 'Remove from watchlist' : 'Add to watchlist'}
        >
          <Star size={10} fill={inWatchlist ? 'var(--color-accent)' : 'none'} />
          {inWatchlist ? 'Saved' : 'Watch'}
        </button>
      )}

      {isTopPick && (
        <div style={{
          position: 'absolute', top: 10, right: 10, fontSize: 9, fontWeight: 700,
          padding: '2px 8px', borderRadius: 4, background: 'var(--color-accent-dim)',
          color: 'var(--color-accent)', textTransform: 'uppercase', letterSpacing: '0.1em',
        }}>
          ★ Top Pick
        </div>
      )}

      <Link href={`/stock/${stock.symbol}`} style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}>
        <div className="stock-card-row">
          <div>
            <div className="stock-symbol">{stock.symbol}</div>
            <div className="stock-name">{stock.name}</div>
            <div className="stock-sector">{stock.sector}</div>
          </div>
          <div>
            <div className="stock-price">{formatINR(stock.price)}</div>
            <div className={`stock-change ${isPositive ? 'positive' : 'negative'}`}>
              {isPositive ? <ArrowUpRight size={14} style={{ display: 'inline', verticalAlign: 'middle' }} /> : <ArrowDownRight size={14} style={{ display: 'inline', verticalAlign: 'middle' }} />}
              {' '}{formatINR(Math.abs(stock.change)).replace('₹', '')} ({formatPercent(stock.changePercent)})
            </div>
          </div>
        </div>

        <div className="stock-sparkline">
          <Sparkline data={stock.sparklineData || []} width={280} height={40} />
        </div>

        <div className="stock-projection">
          <div>
            <div className="stock-projection-label">Projected (1hr)</div>
            <div className={`stock-projection-value ${stock.projectedEarnings.oneHour >= 0 ? 'text-success' : 'text-danger'}`}>
              {formatPercent(stock.projectedEarnings.oneHour)}
            </div>
          </div>
          <div>
            <div className="stock-projection-label">Projected (1 day)</div>
            <div className={`stock-projection-value ${stock.projectedEarnings.oneDay >= 0 ? 'text-success' : 'text-danger'}`}>
              {formatPercent(stock.projectedEarnings.oneDay)}
            </div>
          </div>
          <div className={`stock-signal signal-${signalClass}`}>
            {isPositive ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
            {(stock.signal || 'HOLD').replace('_', ' ')}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 11, color: 'var(--color-text-dim)' }}>
          <span>Confidence: {stock.projectedEarnings.confidence.toFixed(0)}%</span>
          <span>Vol: {(stock.volume / 1e5).toFixed(1)}L</span>
        </div>
      </Link>
    </div>
  );
}
