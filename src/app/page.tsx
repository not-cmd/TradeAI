'use client';

import { useEffect, useState, useCallback } from 'react';
import StockCard from '@/components/StockCard';
import SortControls, { SortOption, SortDirection } from '@/components/SortControls';
import { formatNumber, formatPercent } from '@/utils/format';
import { TrendingUp, TrendingDown, BarChart3, Activity, RefreshCw, Loader2 } from 'lucide-react';
import { getIndexData } from '@/data/mockStocks';

interface StockData {
  symbol: string; name: string; sector: string; exchange: string;
  price: number; previousClose: number; change: number; changePercent: number;
  open: number; high: number; low: number; volume: number; avgVolume: number;
  marketCap: number; pe: number; weekHigh52: number; weekLow52: number;
  dayRange: { low: number; high: number };
  signal: string; projectedEarnings: { oneHour: number; oneDay: number; timeframe: string; confidence: number };
  sparklineData: number[];
}

const SIGNAL_RANK: Record<string, number> = { STRONG_BUY: 5, BUY: 4, HOLD: 3, SELL: 2, STRONG_SELL: 1 };

export default function HomePage() {
  const [stocks, setStocks] = useState<StockData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<SortOption>('projected');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');
  const [watchlist, setWatchlist] = useState<string[]>([]);

  // Load watchlist from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem('tradeai-watchlist');
      if (saved) setWatchlist(JSON.parse(saved));
    } catch {}
  }, []);

  // Fetch real stock data
  const fetchStocks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/stocks');
      const data = await res.json();
      if (data.stocks) setStocks(data.stocks);
      else setError('Failed to load stock data');
    } catch {
      setError('Network error — using cached data if available');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchStocks(); }, [fetchStocks]);

  // Sort logic
  const sortedStocks = [...stocks].sort((a, b) => {
    let diff = 0;
    switch (sortBy) {
      case 'projected': diff = a.projectedEarnings.oneDay - b.projectedEarnings.oneDay; break;
      case 'price': diff = a.price - b.price; break;
      case 'change': diff = a.changePercent - b.changePercent; break;
      case 'volume': diff = a.volume - b.volume; break;
      case 'signal': diff = (SIGNAL_RANK[a.signal] || 3) - (SIGNAL_RANK[b.signal] || 3); break;
    }
    return sortDir === 'desc' ? -diff : diff;
  });

  const handleSortChange = (newSort: SortOption) => {
    if (newSort === sortBy) setSortDir(d => d === 'desc' ? 'asc' : 'desc');
    else { setSortBy(newSort); setSortDir('desc'); }
  };

  const handleWatchlistToggle = (symbol: string) => {
    setWatchlist(prev => {
      const next = prev.includes(symbol) ? prev.filter(s => s !== symbol) : [...prev, symbol];
      localStorage.setItem('tradeai-watchlist', JSON.stringify(next));
      // Dispatch event so sidebar picks it up
      window.dispatchEvent(new CustomEvent('watchlist-changed', { detail: next }));
      return next;
    });
  };

  const indices = getIndexData();
  const gainers = stocks.filter(s => s.change > 0).length;
  const losers = stocks.length - gainers;

  return (
    <>
      <div className="page-title">Dashboard</div>
      <div className="page-subtitle">Top-performing stocks for day trading — live data from NSE</div>

      {/* Market Overview Cards */}
      <div className="metrics-grid" style={{ marginBottom: 24 }}>
        <div className="metric-card">
          <div className="metric-label">NIFTY 50</div>
          <div className={`metric-value ${indices.nifty50.change >= 0 ? 'text-success' : 'text-danger'}`}>{formatNumber(indices.nifty50.value)}</div>
          <div className={`metric-sub ${indices.nifty50.change >= 0 ? 'text-success' : 'text-danger'}`}>
            {indices.nifty50.change >= 0 ? <TrendingUp size={12} style={{ display: 'inline', verticalAlign: 'middle' }} /> : <TrendingDown size={12} style={{ display: 'inline', verticalAlign: 'middle' }} />}
            {' '}{formatPercent(indices.nifty50.changePercent)}
          </div>
        </div>
        <div className="metric-card">
          <div className="metric-label">SENSEX</div>
          <div className={`metric-value ${indices.sensex.change >= 0 ? 'text-success' : 'text-danger'}`}>{formatNumber(indices.sensex.value)}</div>
          <div className={`metric-sub ${indices.sensex.change >= 0 ? 'text-success' : 'text-danger'}`}>
            {indices.sensex.change >= 0 ? <TrendingUp size={12} style={{ display: 'inline', verticalAlign: 'middle' }} /> : <TrendingDown size={12} style={{ display: 'inline', verticalAlign: 'middle' }} />}
            {' '}{formatPercent(indices.sensex.changePercent)}
          </div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Gainers / Losers</div>
          <div className="metric-value">
            <span className="text-success">{gainers}</span>
            <span style={{ color: 'var(--color-text-dim)', margin: '0 4px' }}>/</span>
            <span className="text-danger">{losers}</span>
          </div>
          <div className="metric-sub">Out of {stocks.length} tracked stocks</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Market Breadth</div>
          <div className="metric-value" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Activity size={18} style={{ color: 'var(--color-accent)' }} />
            <span className={gainers > losers ? 'text-success' : 'text-danger'}>{gainers > losers ? 'Bullish' : 'Bearish'}</span>
          </div>
          <div className="metric-sub">Based on momentum signals</div>
        </div>
      </div>

      {/* Header + Sort + Refresh */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
        <h2 style={{ fontSize: 18, fontWeight: 700 }}>
          <BarChart3 size={18} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 8, color: 'var(--color-accent)' }} />
          Top Stocks — Live Data
        </h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <SortControls sortBy={sortBy} sortDir={sortDir} onSortChange={handleSortChange} />
          <button className="chart-btn" onClick={fetchStocks} disabled={loading} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <RefreshCw size={12} style={loading ? { animation: 'spin 1s linear infinite' } : undefined} /> Refresh
          </button>
        </div>
      </div>

      {/* Loading state */}
      {loading && stocks.length === 0 && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 48, gap: 10, color: 'var(--color-text-muted)' }}>
          <Loader2 size={24} style={{ animation: 'spin 1s linear infinite' }} />
          Fetching live stock data from NSE...
        </div>
      )}

      {/* Error */}
      {error && <div style={{ padding: 12, marginBottom: 16, background: 'var(--color-danger-bg)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 'var(--border-radius-sm)', color: 'var(--color-danger)', fontSize: 13 }}>{error}</div>}

      {/* Stock Grid */}
      <div className="stock-grid">
        {sortedStocks.map((stock, i) => (
          <StockCard
            key={stock.symbol}
            stock={stock as never}
            rank={i}
            inWatchlist={watchlist.includes(stock.symbol)}
            onWatchlistToggle={() => handleWatchlistToggle(stock.symbol)}
          />
        ))}
      </div>

      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </>
  );
}
