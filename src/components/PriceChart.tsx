'use client';

import { useRef, useEffect, useState } from 'react';
import { CandleData } from '@/types/stock';
import { createChart, IChartApi, CandlestickSeries, HistogramSeries, LineSeries, AreaSeries } from 'lightweight-charts';

interface PriceChartProps {
  candles: CandleData[];
  sma20Data?: { time: string; value: number }[];
  sma50Data?: { time: string; value: number }[];
  projectionData?: { time: string; value: number }[];
  height?: number;
}

export default function PriceChart({ candles, sma20Data, sma50Data, projectionData, height = 420 }: PriceChartProps) {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const [timeframe, setTimeframe] = useState('6M');

  useEffect(() => {
    if (!chartContainerRef.current) return;

    const chart = createChart(chartContainerRef.current, {
      width: chartContainerRef.current.clientWidth,
      height,
      layout: {
        background: { color: 'transparent' },
        textColor: '#94a3b8',
        fontFamily: "'Inter', sans-serif",
        fontSize: 11,
      },
      grid: {
        vertLines: { color: 'rgba(148, 163, 184, 0.05)' },
        horzLines: { color: 'rgba(148, 163, 184, 0.05)' },
      },
      crosshair: {
        mode: 0,
        vertLine: { color: 'rgba(6, 182, 212, 0.3)', width: 1, style: 2, labelBackgroundColor: '#06b6d4' },
        horzLine: { color: 'rgba(6, 182, 212, 0.3)', width: 1, style: 2, labelBackgroundColor: '#06b6d4' },
      },
      rightPriceScale: { borderColor: 'rgba(148, 163, 184, 0.1)' },
      timeScale: {
        borderColor: 'rgba(148, 163, 184, 0.1)',
        timeVisible: false,
      },
    });

    chartRef.current = chart;

    // Candlestick series
    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: '#10b981',
      downColor: '#ef4444',
      borderUpColor: '#10b981',
      borderDownColor: '#ef4444',
      wickUpColor: '#10b981',
      wickDownColor: '#ef4444',
    });

    // Filter candles by timeframe
    let filtered = candles;
    const now = new Date();
    if (timeframe === '1M') {
      const cutoff = new Date(now); cutoff.setMonth(cutoff.getMonth() - 1);
      filtered = candles.filter(c => new Date(c.time) >= cutoff);
    } else if (timeframe === '3M') {
      const cutoff = new Date(now); cutoff.setMonth(cutoff.getMonth() - 3);
      filtered = candles.filter(c => new Date(c.time) >= cutoff);
    }

    candleSeries.setData(filtered.map(c => ({
      time: c.time,
      open: c.open,
      high: c.high,
      low: c.low,
      close: c.close,
    })));

    // Volume
    const volumeSeries = chart.addSeries(HistogramSeries, {
      priceFormat: { type: 'volume' },
      priceScaleId: '',
    });

    volumeSeries.priceScale().applyOptions({
      scaleMargins: { top: 0.85, bottom: 0 },
    });

    volumeSeries.setData(filtered.map(c => ({
      time: c.time,
      value: c.volume,
      color: c.close >= c.open ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)',
    })));

    // SMA lines
    if (sma20Data && sma20Data.length > 0) {
      const sma20Series = chart.addSeries(LineSeries, {
        color: '#06b6d4',
        lineWidth: 1,
        priceLineVisible: false,
        lastValueVisible: false,
      });
      const filteredSma = sma20Data.filter(d => filtered.some(c => c.time === d.time));
      if (filteredSma.length > 0) sma20Series.setData(filteredSma);
    }

    if (sma50Data && sma50Data.length > 0) {
      const sma50Series = chart.addSeries(LineSeries, {
        color: '#8b5cf6',
        lineWidth: 1,
        priceLineVisible: false,
        lastValueVisible: false,
      });
      const filteredSma = sma50Data.filter(d => filtered.some(c => c.time === d.time));
      if (filteredSma.length > 0) sma50Series.setData(filteredSma);
    }

    // Projection area
    if (projectionData && projectionData.length > 0) {
      const projSeries = chart.addSeries(AreaSeries, {
        topColor: 'rgba(6, 182, 212, 0.15)',
        bottomColor: 'rgba(6, 182, 212, 0.02)',
        lineColor: 'rgba(6, 182, 212, 0.5)',
        lineWidth: 2,
        lineStyle: 2,
        priceLineVisible: false,
        lastValueVisible: false,
      });
      projSeries.setData(projectionData);
    }

    chart.timeScale().fitContent();

    const handleResize = () => {
      if (chartContainerRef.current) {
        chart.applyOptions({ width: chartContainerRef.current.clientWidth });
      }
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      chart.remove();
    };
  }, [candles, sma20Data, sma50Data, projectionData, height, timeframe]);

  return (
    <div className="chart-container">
      <div className="chart-header">
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', fontSize: 12, color: 'var(--color-text-secondary)' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <span style={{ width: 12, height: 2, background: '#06b6d4', display: 'inline-block', borderRadius: 1 }} />
            SMA 20
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <span style={{ width: 12, height: 2, background: '#8b5cf6', display: 'inline-block', borderRadius: 1 }} />
            SMA 50
          </span>
        </div>
        <div className="chart-controls">
          {['1M', '3M', '6M'].map(tf => (
            <button
              key={tf}
              className={`chart-btn ${timeframe === tf ? 'active' : ''}`}
              onClick={() => setTimeframe(tf)}
            >
              {tf}
            </button>
          ))}
        </div>
      </div>
      <div ref={chartContainerRef} style={{ width: '100%' }} />
    </div>
  );
}
