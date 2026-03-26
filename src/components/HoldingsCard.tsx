'use client';

import { useEffect, useState } from 'react';
import { HolderEntry } from '@/services/stockApi';
import { formatINR, formatVolume } from '@/utils/format';
import { PieChart, TrendingUp, TrendingDown, Users } from 'lucide-react';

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

interface Props { symbol: string; }

export default function HoldingsCard({ symbol }: Props) {
  const [data, setData] = useState<HoldersData | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'overview' | 'institutions' | 'funds'>('overview');

  useEffect(() => {
    fetch(`/api/stocks/${symbol}/holders`)
      .then(r => r.json())
      .then(d => { if (d.holders) setData(d.holders); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [symbol]);

  if (loading) {
    return (
      <div className="card">
        <div className="card-header"><div className="card-title"><PieChart size={16} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 8 }} />Ownership Breakdown</div></div>
        <div style={{ height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-text-dim)' }}>Loading holdings data...</div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="card">
        <div className="card-header"><div className="card-title"><PieChart size={16} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 8 }} />Ownership Breakdown</div></div>
        <div style={{ padding: 24, textAlign: 'center', color: 'var(--color-text-muted)' }}>Holdings data not available for {symbol}</div>
      </div>
    );
  }

  const segments = [
    { label: 'Promoters', value: data.promoterHolding, color: '#06b6d4' },
    { label: 'FII/FPI', value: data.fiiHolding, color: '#8b5cf6' },
    { label: 'Public', value: data.publicHolding, color: '#f59e0b' },
  ].filter(s => s.value != null && s.value > 0) as { label: string; value: number; color: string }[];

  // Simple donut chart via conic-gradient
  let gradientStr = '';
  let cumulative = 0;
  segments.forEach(seg => {
    const start = cumulative;
    cumulative += seg.value;
    gradientStr += `${seg.color} ${start}% ${cumulative}%, `;
  });
  if (cumulative < 100) gradientStr += `#334155 ${cumulative}% 100%`;
  else gradientStr = gradientStr.slice(0, -2);

  return (
    <div className="card">
      <div className="card-header">
        <div className="card-title"><PieChart size={16} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 8 }} />Ownership Breakdown</div>
        {data.institutionsCount != null && <span style={{ fontSize: 12, color: 'var(--color-text-muted)' }}><Users size={12} style={{ display: 'inline', verticalAlign: 'middle' }} /> {data.institutionsCount} institutions</span>}
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 16 }}>
        {(['overview', 'institutions', 'funds'] as const).map(t => (
          <button key={t} className={`chart-btn ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)} style={{ textTransform: 'capitalize' }}>{t}</button>
        ))}
      </div>

      {tab === 'overview' && (
        <div style={{ display: 'flex', gap: 24, alignItems: 'center', flexWrap: 'wrap' }}>
          {/* Donut */}
          <div style={{
            width: 140, height: 140, borderRadius: '50%',
            background: `conic-gradient(${gradientStr})`,
            display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
          }}>
            <div style={{ width: 90, height: 90, borderRadius: '50%', background: 'var(--bg-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column' }}>
              <div style={{ fontSize: 10, color: 'var(--color-text-dim)' }}>Total</div>
              <div style={{ fontSize: 16, fontWeight: 800, fontFamily: 'var(--font-mono)' }}>100%</div>
            </div>
          </div>
          {/* Legend */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, flex: 1 }}>
            {segments.map(seg => (
              <div key={seg.label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 10, height: 10, borderRadius: 2, background: seg.color }} />
                  <span style={{ fontSize: 13, fontWeight: 500 }}>{seg.label}</span>
                </div>
                <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: 14 }}>{seg.value.toFixed(1)}%</span>
              </div>
            ))}
            {data.institutionsFloatHeld != null && (
              <div style={{ fontSize: 11, color: 'var(--color-text-muted)', borderTop: '1px solid var(--border-color)', paddingTop: 8, marginTop: 4 }}>
                Institutions hold {data.institutionsFloatHeld.toFixed(1)}% of float
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'institutions' && (
        <div style={{ maxHeight: 300, overflowY: 'auto' }}>
          {data.topInstitutions.length === 0 ? (
            <div style={{ padding: 20, textAlign: 'center', color: 'var(--color-text-muted)' }}>No institutional data available</div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                  <th style={{ textAlign: 'left', padding: '8px', color: 'var(--color-text-dim)', fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Institution</th>
                  <th style={{ textAlign: 'right', padding: '8px', color: 'var(--color-text-dim)', fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em' }}>% Held</th>
                  <th style={{ textAlign: 'right', padding: '8px', color: 'var(--color-text-dim)', fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Change</th>
                  <th style={{ textAlign: 'right', padding: '8px', color: 'var(--color-text-dim)', fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Shares</th>
                </tr>
              </thead>
              <tbody>
                {data.topInstitutions.map((inst, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td style={{ padding: '8px', fontWeight: 500, maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{inst.name}</td>
                    <td style={{ padding: '8px', textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{inst.percentHeld.toFixed(2)}%</td>
                    <td style={{ padding: '8px', textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 600, color: inst.changePercent > 0 ? 'var(--color-success)' : inst.changePercent < 0 ? 'var(--color-danger)' : 'var(--color-text-secondary)' }}>
                      {inst.changePercent > 0 ? <TrendingUp size={10} style={{ display: 'inline', marginRight: 2 }} /> : inst.changePercent < 0 ? <TrendingDown size={10} style={{ display: 'inline', marginRight: 2 }} /> : null}
                      {inst.changePercent !== 0 ? `${inst.changePercent > 0 ? '+' : ''}${inst.changePercent.toFixed(1)}%` : '—'}
                    </td>
                    <td style={{ padding: '8px', textAlign: 'right', fontFamily: 'var(--font-mono)' }}>{formatVolume(inst.shares)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {tab === 'funds' && (
        <div style={{ maxHeight: 300, overflowY: 'auto' }}>
          {data.topFunds.length === 0 ? (
            <div style={{ padding: 20, textAlign: 'center', color: 'var(--color-text-muted)' }}>No mutual fund data available</div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                  <th style={{ textAlign: 'left', padding: '8px', color: 'var(--color-text-dim)', fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Fund</th>
                  <th style={{ textAlign: 'right', padding: '8px', color: 'var(--color-text-dim)', fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em' }}>% Held</th>
                  <th style={{ textAlign: 'right', padding: '8px', color: 'var(--color-text-dim)', fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Change</th>
                  <th style={{ textAlign: 'right', padding: '8px', color: 'var(--color-text-dim)', fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Value</th>
                </tr>
              </thead>
              <tbody>
                {data.topFunds.map((fund, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td style={{ padding: '8px', fontWeight: 500, maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{fund.name}</td>
                    <td style={{ padding: '8px', textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{fund.percentHeld.toFixed(2)}%</td>
                    <td style={{ padding: '8px', textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 600, color: fund.changePercent > 0 ? 'var(--color-success)' : fund.changePercent < 0 ? 'var(--color-danger)' : 'var(--color-text-secondary)' }}>
                      {fund.changePercent !== 0 ? `${fund.changePercent > 0 ? '+' : ''}${fund.changePercent.toFixed(1)}%` : '—'}
                    </td>
                    <td style={{ padding: '8px', textAlign: 'right', fontFamily: 'var(--font-mono)' }}>{formatINR(fund.value, true)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
