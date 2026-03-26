'use client';

import { useEffect, useState } from 'react';
import { HolderEntry } from '@/services/stockApi';
import { formatINR, formatVolume, formatPercent } from '@/utils/format';
import { Building2, TrendingUp, TrendingDown, Users, Loader2 } from 'lucide-react';

interface HoldersData {
  promoterHolding: number | null;
  fiiHolding: number | null;
  diiHolding: number | null;
  publicHolding: number | null;
  institutionsCount: number | null;
  institutionsFloatHeld: number | null;
  topInstitutions: HolderEntry[];
  topFunds: HolderEntry[];
}

interface StockHoldings { symbol: string; name: string; holders: HoldersData; }

const TRACKED_SYMBOLS = ['RELIANCE', 'TCS', 'HDFCBANK', 'INFY', 'ICICIBANK', 'SBIN', 'BHARTIARTL', 'ITC', 'TATAMOTORS', 'TITAN'];
const STOCK_NAMES: Record<string, string> = {
  RELIANCE: 'Reliance Industries', TCS: 'Tata Consultancy', HDFCBANK: 'HDFC Bank', INFY: 'Infosys',
  ICICIBANK: 'ICICI Bank', SBIN: 'State Bank of India', BHARTIARTL: 'Bharti Airtel',
  ITC: 'ITC Ltd', TATAMOTORS: 'Tata Motors', TITAN: 'Titan Company',
};

export default function HoldingsPage() {
  const [data, setData] = useState<StockHoldings[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.allSettled(
      TRACKED_SYMBOLS.map(async sym => {
        const res = await fetch(`/api/stocks/${sym}/holders`);
        const d = await res.json();
        return { symbol: sym, name: STOCK_NAMES[sym] || sym, holders: d.holders } as StockHoldings;
      })
    ).then(results => {
      const valid = results
        .filter((r): r is PromiseFulfilledResult<StockHoldings> => r.status === 'fulfilled' && !!r.value.holders)
        .map(r => r.value);
      setData(valid);
    }).finally(() => setLoading(false));
  }, []);

  return (
    <>
      <div className="page-title">
        <Building2 size={24} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 10, color: 'var(--color-accent)' }} />
        Institutional Holdings
      </div>
      <div className="page-subtitle">FII/FPI, promoter, and mutual fund ownership across top NSE stocks — data from Yahoo Finance</div>

      {loading ? (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 48, gap: 10, color: 'var(--color-text-muted)' }}>
          <Loader2 size={24} style={{ animation: 'spin 1s linear infinite' }} /> Fetching institutional holdings data...
        </div>
      ) : data.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 48, color: 'var(--color-text-muted)' }}>
          No holdings data available. This may be due to rate limiting — try refreshing.
        </div>
      ) : (
        <>
          {/* Overview Table */}
          <div className="card" style={{ marginBottom: 24 }}>
            <div className="card-header">
              <div className="card-title"><Users size={16} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 8 }} />Ownership Overview</div>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                    {['Stock', 'Promoters', 'FII/FPI', 'Public', 'Institutions', 'Float Held by Inst.'].map(h => (
                      <th key={h} style={{ textAlign: h === 'Stock' ? 'left' : 'right', padding: '10px 12px', color: 'var(--color-text-muted)', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.map(item => {
                    const h = item.holders;
                    return (
                      <tr key={item.symbol} style={{ borderBottom: '1px solid var(--border-color)' }}>
                        <td style={{ padding: '10px 12px' }}>
                          <span style={{ fontWeight: 700 }}>{item.symbol}</span>
                          <span style={{ fontSize: 11, color: 'var(--color-text-dim)', marginLeft: 6 }}>{item.name}</span>
                        </td>
                        <td style={{ padding: '10px 12px', textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{h.promoterHolding != null ? `${h.promoterHolding.toFixed(1)}%` : '—'}</td>
                        <td style={{ padding: '10px 12px', textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--color-accent)' }}>{h.fiiHolding != null ? `${h.fiiHolding.toFixed(1)}%` : '—'}</td>
                        <td style={{ padding: '10px 12px', textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{h.publicHolding != null ? `${h.publicHolding.toFixed(1)}%` : '—'}</td>
                        <td style={{ padding: '10px 12px', textAlign: 'right', fontFamily: 'var(--font-mono)' }}>{h.institutionsCount ?? '—'}</td>
                        <td style={{ padding: '10px 12px', textAlign: 'right', fontFamily: 'var(--font-mono)' }}>{h.institutionsFloatHeld != null ? `${h.institutionsFloatHeld.toFixed(1)}%` : '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Top Institutional Investors Across Stocks */}
          <div className="dashboard-grid">
            {data.filter(d => d.holders.topInstitutions.length > 0).slice(0, 6).map(item => (
              <div key={item.symbol} className="card">
                <div className="card-header">
                  <div>
                    <div className="card-title">{item.symbol}</div>
                    <div className="card-subtitle">Top Institutional Holders</div>
                  </div>
                  {item.holders.fiiHolding != null && (
                    <span className="badge positive" style={{ fontSize: 12 }}>{item.holders.fiiHolding.toFixed(1)}% FII</span>
                  )}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {item.holders.topInstitutions.slice(0, 5).map((inst, i) => (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', borderBottom: i < 4 ? '1px solid var(--border-color)' : 'none' }}>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 12, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{inst.name}</div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 600 }}>{inst.percentHeld.toFixed(2)}%</span>
                        {inst.changePercent !== 0 && (
                          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 600, color: inst.changePercent > 0 ? 'var(--color-success)' : 'var(--color-danger)', display: 'flex', alignItems: 'center', gap: 2 }}>
                            {inst.changePercent > 0 ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
                            {Math.abs(inst.changePercent).toFixed(1)}%
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </>
  );
}
