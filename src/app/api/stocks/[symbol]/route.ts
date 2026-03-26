import { NextResponse } from 'next/server';
import { fetchQuote, fetchHistory, computeIndicatorsFromCandles, computeProjections, fetchNewsHeadlines } from '@/services/stockApi';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ symbol: string }> }
) {
  const { symbol } = await params;
  const sym = symbol.toUpperCase();

  try {
    const [quote, candles, news] = await Promise.all([
      fetchQuote(sym),
      fetchHistory(sym, '6mo'),
      fetchNewsHeadlines(sym),
    ]);

    if (!quote) {
      return NextResponse.json({ error: `Stock ${sym} not found` }, { status: 404 });
    }

    const { indicators, signal } = computeIndicatorsFromCandles(candles);
    const projections = computeProjections(candles);

    return NextResponse.json({
      quote: {
        ...quote,
        signal,
        projectedEarnings: { ...projections, timeframe: 'intraday' },
        sparklineData: candles.slice(-20).map(c => c.close),
      },
      candles,
      indicators,
      news,
      timestamp: new Date().toISOString(),
    });
  } catch (e) {
    console.error(`Failed to fetch stock ${sym}:`, e);
    return NextResponse.json({ error: 'Failed to fetch stock data' }, { status: 500 });
  }
}
