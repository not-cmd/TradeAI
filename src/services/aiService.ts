import { HfInference } from '@huggingface/inference';

const hf = new HfInference(process.env.HF_TOKEN || '');

const FINBERT_MODEL = 'ProsusAI/finbert';

interface SentimentResult {
  label: 'positive' | 'negative' | 'neutral';
  score: number;
}

// ---------- Analyze Sentiment ----------
export async function analyzeSentiment(texts: string[]): Promise<SentimentResult[]> {
  if (!process.env.HF_TOKEN || texts.length === 0) {
    return texts.map(() => ({ label: 'neutral' as const, score: 0.5 }));
  }

  try {
    const results: SentimentResult[] = [];
    // Process one at a time to avoid rate limits
    for (const text of texts.slice(0, 8)) {
      try {
        const result = await hf.textClassification({
          model: FINBERT_MODEL,
          inputs: text.slice(0, 512), // FinBERT max length
        });

        if (result && result.length > 0) {
          // Find the top label
          const sorted = [...result].sort((a, b) => b.score - a.score);
          results.push({
            label: sorted[0].label as SentimentResult['label'],
            score: sorted[0].score,
          });
        } else {
          results.push({ label: 'neutral', score: 0.5 });
        }
      } catch {
        results.push({ label: 'neutral', score: 0.5 });
      }
    }
    return results;
  } catch (e) {
    console.error('FinBERT sentiment analysis failed:', e);
    return texts.map(() => ({ label: 'neutral' as const, score: 0.5 }));
  }
}

// ---------- Generate Stock Advice ----------
export interface StockAdvice {
  overallSentiment: 'BULLISH' | 'BEARISH' | 'NEUTRAL';
  sentimentScore: number;
  summary: string;
  keyPoints: string[];
  newsAnalysis: {
    headline: string;
    sentiment: SentimentResult['label'];
    confidence: number;
  }[];
  recommendation: string;
}

export async function generateStockAdvice(
  symbol: string,
  indicators: {
    rsi: number; macd: number; sma20: number; sma50: number;
    price: number; volatility: number; changePercent: number;
  },
  newsHeadlines: { title: string; publisher: string }[]
): Promise<StockAdvice> {
  // Analyze news sentiment via FinBERT
  const headlines = newsHeadlines.map(n => n.title);
  const sentiments = await analyzeSentiment(headlines);

  // Compute overall sentiment
  const sentimentScores = sentiments.map(s =>
    s.label === 'positive' ? s.score : s.label === 'negative' ? -s.score : 0
  );
  const avgSentimentScore = sentimentScores.length > 0
    ? sentimentScores.reduce((s, v) => s + v, 0) / sentimentScores.length
    : 0;

  const positiveCount = sentiments.filter(s => s.label === 'positive').length;
  const negativeCount = sentiments.filter(s => s.label === 'negative').length;

  // Technical analysis points
  const keyPoints: string[] = [];

  if (indicators.rsi < 30)
    keyPoints.push(`RSI at ${indicators.rsi.toFixed(1)} indicates oversold conditions — potential bounce opportunity`);
  else if (indicators.rsi > 70)
    keyPoints.push(`RSI at ${indicators.rsi.toFixed(1)} indicates overbought conditions — consider taking profits`);
  else
    keyPoints.push(`RSI at ${indicators.rsi.toFixed(1)} is in neutral territory`);

  if (indicators.macd > 0)
    keyPoints.push(`MACD histogram is positive (${indicators.macd.toFixed(2)}) — bullish momentum`);
  else
    keyPoints.push(`MACD histogram is negative (${indicators.macd.toFixed(2)}) — bearish momentum`);

  if (indicators.price > indicators.sma20 && indicators.price > indicators.sma50)
    keyPoints.push('Price is above both SMA 20 and SMA 50 — strong uptrend');
  else if (indicators.price < indicators.sma20 && indicators.price < indicators.sma50)
    keyPoints.push('Price is below both SMA 20 and SMA 50 — downtrend signal');

  if (indicators.volatility > 35)
    keyPoints.push(`High volatility (${indicators.volatility.toFixed(1)}%) — exercise caution with position sizing`);

  if (positiveCount > negativeCount)
    keyPoints.push(`News sentiment is predominantly positive (${positiveCount}/${sentiments.length} headlines)`);
  else if (negativeCount > positiveCount)
    keyPoints.push(`News sentiment is predominantly negative (${negativeCount}/${sentiments.length} headlines)`);

  // Overall sentiment determination
  let overallSentiment: StockAdvice['overallSentiment'] = 'NEUTRAL';
  let combinedScore = 0;

  // Weight: 60% technicals, 40% news
  const techScore = (
    (indicators.rsi < 30 ? 1 : indicators.rsi > 70 ? -1 : 0) +
    (indicators.macd > 0 ? 1 : -1) +
    (indicators.price > indicators.sma50 ? 1 : -1)
  ) / 3;

  combinedScore = techScore * 0.6 + avgSentimentScore * 0.4;

  if (combinedScore > 0.2) overallSentiment = 'BULLISH';
  else if (combinedScore < -0.2) overallSentiment = 'BEARISH';

  // Generate recommendation
  let recommendation: string;
  if (overallSentiment === 'BULLISH') {
    if (indicators.rsi < 30) recommendation = `${symbol} shows strong buying opportunity with oversold RSI and positive news sentiment. Consider accumulating on dips with a stop-loss at the SMA 50 level (₹${indicators.sma50.toFixed(2)}).`;
    else recommendation = `${symbol} has bullish momentum with favorable news sentiment. Trail stop-loss at SMA 20 (₹${indicators.sma20.toFixed(2)}) for intraday trades.`;
  } else if (overallSentiment === 'BEARISH') {
    if (indicators.rsi > 70) recommendation = `${symbol} is overbought with weakening sentiment. Consider booking profits or tightening stop-loss. Avoid fresh longs until RSI resets below 60.`;
    else recommendation = `${symbol} faces headwinds from negative news and bearish technicals. Short-term traders may consider hedging or reducing positions.`;
  } else {
    recommendation = `${symbol} is in a consolidation phase. Wait for a clear directional breakout above ₹${indicators.sma20.toFixed(2)} (SMA 20) or breakdown below ₹${indicators.sma50.toFixed(2)} (SMA 50) before taking positions.`;
  }

  const summary = overallSentiment === 'BULLISH'
    ? `Overall outlook is bullish for ${symbol} with ${positiveCount} positive signals from ${sentiments.length} analyzed news items and supportive technical indicators.`
    : overallSentiment === 'BEARISH'
      ? `Caution advised for ${symbol} — ${negativeCount} negative signals from ${sentiments.length} news items combined with bearish technical setup.`
      : `Mixed signals for ${symbol} — news sentiment is balanced and technicals suggest consolidation. Wait for clearer direction.`;

  return {
    overallSentiment,
    sentimentScore: +(combinedScore * 100).toFixed(0),
    summary,
    keyPoints,
    newsAnalysis: headlines.map((h, i) => ({
      headline: h,
      sentiment: sentiments[i]?.label || 'neutral',
      confidence: +((sentiments[i]?.score || 0.5) * 100).toFixed(0),
    })),
    recommendation,
  };
}
