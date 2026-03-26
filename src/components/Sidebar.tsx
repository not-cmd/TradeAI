'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, Brain, ShieldAlert, Settings, TrendingUp, LineChart, Building2 } from 'lucide-react';

const navItems = [
  { label: 'Dashboard', href: '/', icon: LayoutDashboard },
  { label: 'AI Insights', href: '/insights', icon: Brain },
  { label: 'Holdings', href: '/holdings', icon: Building2 },
  { label: 'Risk Management', href: '/risk', icon: ShieldAlert },
  { label: 'Settings', href: '/settings', icon: Settings },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [watchlist, setWatchlist] = useState<string[]>(['RELIANCE', 'TCS', 'HDFCBANK', 'INFY', 'SBIN']);

  useEffect(() => {
    // Load from localStorage
    try {
      const saved = localStorage.getItem('tradeai-watchlist');
      if (saved) setWatchlist(JSON.parse(saved));
    } catch {}

    // Listen for watchlist changes from other components
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (Array.isArray(detail)) setWatchlist(detail);
    };
    window.addEventListener('watchlist-changed', handler);
    return () => window.removeEventListener('watchlist-changed', handler);
  }, []);

  return (
    <aside className="app-sidebar">
      <div className="sidebar-brand">
        <div className="sidebar-brand-icon">
          <TrendingUp size={20} />
        </div>
        <div>
          <div className="sidebar-brand-text">TradeAI</div>
          <div className="sidebar-brand-sub">Indian Markets</div>
        </div>
      </div>

      <nav className="sidebar-nav">
        <div className="sidebar-section-title">Navigation</div>
        {navItems.map(item => {
          const Icon = item.icon;
          const isActive = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
          return (
            <Link key={item.href} href={item.href} className={`sidebar-link ${isActive ? 'active' : ''}`}>
              <Icon size={18} />
              <span>{item.label}</span>
            </Link>
          );
        })}

        <div className="sidebar-section-title" style={{ marginTop: 24 }}>
          Watchlist {watchlist.length > 0 && <span style={{ opacity: 0.5 }}>({watchlist.length})</span>}
        </div>
        {watchlist.length === 0 ? (
          <div style={{ padding: '8px 12px', fontSize: 11, color: 'var(--color-text-dim)' }}>
            Add stocks from the dashboard
          </div>
        ) : (
          watchlist.map(symbol => (
            <Link
              key={symbol}
              href={`/stock/${symbol}`}
              className={`sidebar-link ${pathname === `/stock/${symbol}` ? 'active' : ''}`}
            >
              <LineChart size={16} />
              <span>{symbol}</span>
            </Link>
          ))
        )}
      </nav>

      <div style={{ padding: '16px 12px', borderTop: '1px solid var(--border-color)' }}>
        <div style={{ fontSize: 10, color: 'var(--color-text-dim)', textAlign: 'center' }}>
          v2.0.0 · NSE/BSE · Live Data
        </div>
      </div>
    </aside>
  );
}
