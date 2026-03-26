import { NextResponse } from 'next/server';
import { fetchQuote, fetchHistory, computeIndicatorsFromCandles, fetchNewsHeadlines } from '@/services/stockApi';
import { generateStockAdvice } from '@/services/aiService';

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

    const { indicators } = computeIndicatorsFromCandles(candles);

    const advice = await generateStockAdvice(
      sym,
      {
        rsi: indicators.rsi,
        macd: indicators.macd.histogram,
        sma20: indicators.sma20,
        sma50: indicators.sma50,
        price: quote.price,
        volatility: indicators.volatility,
        changePercent: quote.changePercent,
      },
      news.map(n => ({ title: n.title, publisher: n.publisher }))
    );

    return NextResponse.json({ advice, timestamp: new Date().toISOString() });
  } catch (e) {
    console.error(`Failed to generate AI advice for ${sym}:`, e);
    return NextResponse.json({ error: 'Failed to generate AI advice' }, { status: 500 });
  }
}
