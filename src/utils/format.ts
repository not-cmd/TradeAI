/**
 * Formatting utilities for Indian stock market data
 */

export function formatINR(value: number, compact: boolean = false): string {
  if (compact) {
    if (Math.abs(value) >= 1e7) return `₹${(value / 1e7).toFixed(2)} Cr`;
    if (Math.abs(value) >= 1e5) return `₹${(value / 1e5).toFixed(2)} L`;
    if (Math.abs(value) >= 1e3) return `₹${(value / 1e3).toFixed(1)}K`;
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatNumber(value: number, decimals: number = 2): string {
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatVolume(volume: number): string {
  if (volume >= 1e7) return `${(volume / 1e7).toFixed(2)} Cr`;
  if (volume >= 1e5) return `${(volume / 1e5).toFixed(2)} L`;
  if (volume >= 1e3) return `${(volume / 1e3).toFixed(1)}K`;
  return volume.toString();
}

export function formatPercent(value: number, includeSign: boolean = true): string {
  const sign = includeSign && value > 0 ? '+' : '';
  return `${sign}${value.toFixed(2)}%`;
}

export function formatMarketCap(value: number): string {
  if (value >= 1e12) return `₹${(value / 1e12).toFixed(2)} T`;
  if (value >= 1e7) return `₹${(value / 1e7).toFixed(2)} Cr`;
  if (value >= 1e5) return `₹${(value / 1e5).toFixed(2)} L`;
  return formatINR(value);
}

export function formatTimeAgo(dateString: string): string {
  const now = new Date();
  const date = new Date(dateString);
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (seconds < 60) return `${seconds}s ago`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

export function isMarketOpen(): boolean {
  const now = new Date();
  const istOffset = 5.5 * 60;
  const utcMinutes = now.getUTCHours() * 60 + now.getUTCMinutes();
  const istMinutes = utcMinutes + istOffset;
  
  const day = now.getUTCDay();
  const adjustedDay = istMinutes >= 1440 ? (day + 1) % 7 : day;
  
  // Saturday = 6, Sunday = 0
  if (adjustedDay === 0 || adjustedDay === 6) return false;
  
  const istTime = istMinutes % 1440;
  const marketOpen = 9 * 60 + 15;   // 9:15 AM
  const marketClose = 15 * 60 + 30; // 3:30 PM
  
  return istTime >= marketOpen && istTime <= marketClose;
}

export function getMarketStatusText(): string {
  if (isMarketOpen()) return 'Market Open';
  
  const now = new Date();
  const istOffset = 5.5 * 60;
  const utcMinutes = now.getUTCHours() * 60 + now.getUTCMinutes();
  const istMinutes = (utcMinutes + istOffset) % 1440;
  
  const marketOpen = 9 * 60 + 15;
  
  if (istMinutes < marketOpen) {
    const diff = marketOpen - istMinutes;
    const hours = Math.floor(diff / 60);
    const mins = diff % 60;
    return `Opens in ${hours}h ${mins}m`;
  }
  
  return 'Market Closed';
}

export function getSignalColor(signal: string): string {
  switch (signal) {
    case 'STRONG_BUY': return 'var(--color-success)';
    case 'BUY': return 'var(--color-success-dim)';
    case 'HOLD': return 'var(--color-warning)';
    case 'SELL': return 'var(--color-danger-dim)';
    case 'STRONG_SELL': return 'var(--color-danger)';
    default: return 'var(--color-text-secondary)';
  }
}

export function getSignalLabel(signal: string): string {
  return signal.replace('_', ' ');
}

export function getRiskStatusColor(status: string): string {
  switch (status) {
    case 'OK': return 'var(--color-success)';
    case 'WARNING': return 'var(--color-warning)';
    case 'ALERT': return 'var(--color-danger)';
    case 'CRITICAL': return 'var(--color-danger)';
    default: return 'var(--color-text-secondary)';
  }
}
