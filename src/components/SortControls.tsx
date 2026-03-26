'use client';

import { ArrowUpDown } from 'lucide-react';

export type SortOption = 'projected' | 'price' | 'change' | 'volume' | 'signal';
export type SortDirection = 'asc' | 'desc';

interface Props {
  sortBy: SortOption;
  sortDir: SortDirection;
  onSortChange: (sort: SortOption) => void;
}

const options: { value: SortOption; label: string }[] = [
  { value: 'projected', label: 'Projected Returns' },
  { value: 'change', label: 'Change %' },
  { value: 'price', label: 'Price' },
  { value: 'volume', label: 'Volume' },
  { value: 'signal', label: 'Signal' },
];

export default function SortControls({ sortBy, sortDir, onSortChange }: Props) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
      <ArrowUpDown size={14} style={{ color: 'var(--color-text-dim)' }} />
      <span style={{ fontSize: 12, color: 'var(--color-text-muted)', fontWeight: 600 }}>Sort by:</span>
      {options.map(opt => (
        <button
          key={opt.value}
          className={`chart-btn ${sortBy === opt.value ? 'active' : ''}`}
          onClick={() => onSortChange(opt.value)}
          style={{ fontSize: 11, padding: '4px 10px' }}
        >
          {opt.label}
          {sortBy === opt.value && (
            <span style={{ marginLeft: 4, fontSize: 9 }}>{sortDir === 'desc' ? '↓' : '↑'}</span>
          )}
        </button>
      ))}
    </div>
  );
}
