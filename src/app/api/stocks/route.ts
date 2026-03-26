import { NextResponse } from 'next/server';
import { fetchBulkQuotes, fetchHistory, computeIndicatorsFromCandles, computeProjections, TOP_SYMBOLS } from '@/services/stockApi';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const quotes = await fetchBulkQuotes(TOP_SYMBOLS);

    // Enrich each quote with indicators and projections
    const enriched = await Promise.all(
      quotes.filter(Boolean).map(async (quote) => {
        if (!quote) return null;
        try {
          const candles = await fetchHistory(quote.symbol, '6mo');
          if (candles.length < 20) {
            return {
              ...quote,
              signal: 'HOLD',
              projectedEarnings: { oneHour: 0, oneDay: 0, timeframe: 'intraday', confidence: 50 },
              sparklineData: candles.slice(-20).map(c => c.close),
            };
          }
          const { signal } = computeIndicatorsFromCandles(candles);
          const projections = computeProjections(candles);
          return {
            ...quote,
            signal,
            projectedEarnings: { ...projections, timeframe: 'intraday' },
            sparklineData: candles.slice(-20).map(c => c.close),
          };
        } catch {
          return {
            ...quote,
            signal: 'HOLD',
            projectedEarnings: { oneHour: 0, oneDay: 0, timeframe: 'intraday', confidence: 50 },
            sparklineData: [],
          };
        }
      })
    );

    return NextResponse.json({
      stocks: enriched.filter(Boolean),
      timestamp: new Date().toISOString(),
    });
  } catch (e) {
    console.error('Failed to fetch stocks:', e);
    return NextResponse.json({ error: 'Failed to fetch stock data' }, { status: 500 });
  }
}
