'use client';

import { useEffect, useState } from 'react';
import { Search, Clock } from 'lucide-react';
import { getIndexData } from '@/data/mockStocks';
import { isMarketOpen, getMarketStatusText, formatNumber, formatPercent } from '@/utils/format';

export default function Header() {
  const [time, setTime] = useState('');
  const [marketOpen, setMarketOpen] = useState(false);
  const [marketStatus, setMarketStatus] = useState('');

  useEffect(() => {
    const update = () => {
      const now = new Date();
      setTime(now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }));
      setMarketOpen(isMarketOpen());
      setMarketStatus(getMarketStatusText());
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, []);

  const indices = getIndexData();

  return (
    <header className="app-header">
      <div className="header-left">
        <div className={`market-status ${marketOpen ? 'open' : 'closed'}`}>
          <span className="market-status-dot" />
          {marketStatus}
        </div>
        <div className="header-search">
          <Search size={14} style={{ color: 'var(--color-text-dim)' }} />
          <input type="text" placeholder="Search stocks... (e.g., RELIANCE, TCS)" />
        </div>
      </div>
      <div className="header-right">
        <div className="header-indices">
          <div className="header-index">
            <span className="header-index-name">NIFTY 50</span>
            <span className={`header-index-value ${indices.nifty50.change >= 0 ? 'text-success' : 'text-danger'}`}>
              {formatNumber(indices.nifty50.value, 2)} {formatPercent(indices.nifty50.changePercent)}
            </span>
          </div>
          <div className="header-index">
            <span className="header-index-name">SENSEX</span>
            <span className={`header-index-value ${indices.sensex.change >= 0 ? 'text-success' : 'text-danger'}`}>
              {formatNumber(indices.sensex.value, 2)} {formatPercent(indices.sensex.changePercent)}
            </span>
          </div>
          <div className="header-index">
            <span className="header-index-name">BANK NIFTY</span>
            <span className={`header-index-value ${indices.niftyBank.change >= 0 ? 'text-success' : 'text-danger'}`}>
              {formatNumber(indices.niftyBank.value, 2)} {formatPercent(indices.niftyBank.changePercent)}
            </span>
          </div>
        </div>
        <div className="header-time">
          <Clock size={12} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 6 }} />
          {time} IST
        </div>
      </div>
    </header>
  );
}
