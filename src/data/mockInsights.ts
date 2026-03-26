import { AIInsight, MarketEvent, PortfolioPosition } from '@/types/stock';
import { getTopStocks } from './mockStocks';

export function getAIInsights(): AIInsight[] {
  const now = new Date().toISOString();
  return [
    { id: '1', type: 'prediction', title: 'NIFTY 50 Expected to Test 23,800 Resistance', description: 'Based on momentum indicators and FII buying patterns, NIFTY 50 is poised to test the key resistance level. A breakout above this could trigger a rally to 24,200.', impact: 'POSITIVE', confidence: 78, source: 'Technical Analysis Engine', timestamp: now, relatedStocks: ['RELIANCE', 'HDFCBANK', 'ICICIBANK'] },
    { id: '2', type: 'sentiment', title: 'Positive Sentiment in IT Sector After Q3 Results', description: 'FinBERT analysis of 500+ news articles shows strongly positive sentiment for Indian IT companies post Q3 earnings. TCS and Infosys showing above-consensus growth.', impact: 'POSITIVE', confidence: 85, source: 'NLP Sentiment Engine', timestamp: now, relatedStocks: ['TCS', 'INFY', 'WIPRO', 'HCLTECH'] },
    { id: '3', type: 'event', title: 'RBI Policy Meeting — Rate Decision Tomorrow', description: 'The RBI MPC meets tomorrow. Markets expect a 25 bps rate cut which could boost banking and real estate sectors.', impact: 'POSITIVE', confidence: 72, source: 'Event Extraction Engine', timestamp: now, relatedStocks: ['HDFCBANK', 'ICICIBANK', 'SBIN', 'KOTAKBANK', 'AXISBANK'] },
    { id: '4', type: 'technical', title: 'Golden Cross Detected in Bharti Airtel', description: '50-day SMA crossed above the 200-day SMA — a historically bullish signal. Last golden cross led to 18% rally over 3 months.', impact: 'POSITIVE', confidence: 68, source: 'Pattern Recognition System', timestamp: now, relatedStocks: ['BHARTIARTL'] },
    { id: '5', type: 'risk', title: 'Elevated FII Selling in Auto Sector', description: 'FIIs have been net sellers in the auto sector for 5 consecutive sessions totaling ₹2,800 Cr. Short-term pressure likely.', impact: 'NEGATIVE', confidence: 82, source: 'Institutional Flow Monitor', timestamp: now, relatedStocks: ['TATAMOTORS', 'MARUTI'] },
    { id: '6', type: 'prediction', title: 'Reliance to Benefit from Jio Revenue Growth', description: 'XGBoost model predicts 12% revenue growth for Jio Platforms in Q4, driven by 5G subscriber additions.', impact: 'POSITIVE', confidence: 74, source: 'ML Prediction Engine', timestamp: now, relatedStocks: ['RELIANCE'] },
    { id: '7', type: 'sentiment', title: 'Pharma Sector Facing US FDA Headwinds', description: 'Multiple FDA warning letters creating negative sentiment. Social media analysis shows 65% bearish sentiment.', impact: 'NEGATIVE', confidence: 71, source: 'NLP Sentiment Engine', timestamp: now, relatedStocks: ['SUNPHARMA'] },
    { id: '8', type: 'technical', title: 'RSI Divergence Spotted in HDFC Bank', description: 'Bearish RSI divergence — price making higher highs while RSI shows lower highs. Historically precedes 3-5% corrections.', impact: 'NEGATIVE', confidence: 65, source: 'Pattern Recognition System', timestamp: now, relatedStocks: ['HDFCBANK'] },
  ];
}

export function getMarketEvents(): MarketEvent[] {
  const now = new Date();
  return [
    { id: '1', title: 'RBI Monetary Policy Decision', description: 'Repo rate unchanged at 6.50%, stance changed to neutral', timestamp: new Date(now.getTime() - 2 * 3600000).toISOString(), impact: 'POSITIVE', sectors: ['Banking', 'Financial Services'] },
    { id: '2', title: 'Q3 GDP Growth at 8.4%', description: 'GDP growth exceeded expectations, boosting market confidence', timestamp: new Date(now.getTime() - 6 * 3600000).toISOString(), impact: 'POSITIVE', sectors: ['Infrastructure', 'Banking'] },
    { id: '3', title: 'Crude Oil Surges Above $85/barrel', description: 'Rising crude oil prices putting pressure on downstream companies', timestamp: new Date(now.getTime() - 12 * 3600000).toISOString(), impact: 'NEGATIVE', sectors: ['Oil & Gas', 'Automobile'] },
    { id: '4', title: 'IT Sector Deal Wins Exceed $10B in Q3', description: 'Record deal wins signaling strong future revenue visibility', timestamp: new Date(now.getTime() - 24 * 3600000).toISOString(), impact: 'POSITIVE', sectors: ['IT'] },
    { id: '5', title: 'SEBI Tightens Derivatives Rules', description: 'New margin requirements for F&O may reduce retail participation', timestamp: new Date(now.getTime() - 48 * 3600000).toISOString(), impact: 'NEGATIVE', sectors: ['Financial Services'] },
  ];
}

export function getPortfolioPositions(): PortfolioPosition[] {
  const stocks = getTopStocks();
  const positions = [
    { symbol: 'RELIANCE', qty: 50, avgPrice: 2420 },
    { symbol: 'TCS', qty: 25, avgPrice: 3750 },
    { symbol: 'HDFCBANK', qty: 100, avgPrice: 1600 },
    { symbol: 'INFY', qty: 75, avgPrice: 1780 },
    { symbol: 'BHARTIARTL', qty: 40, avgPrice: 1520 },
    { symbol: 'SBIN', qty: 200, avgPrice: 750 },
    { symbol: 'ITC', qty: 300, avgPrice: 410 },
    { symbol: 'TITAN', qty: 20, avgPrice: 3100 },
  ];
  const totalValue = positions.reduce((sum, pos) => {
    const q = stocks.find(s => s.symbol === pos.symbol);
    return sum + (q ? q.price * pos.qty : 0);
  }, 0);
  return positions.map(pos => {
    const q = stocks.find(s => s.symbol === pos.symbol);
    if (!q) return null;
    const cv = q.price * pos.qty, iv = pos.avgPrice * pos.qty, pnl = cv - iv;
    return { symbol: pos.symbol, name: q.name, quantity: pos.qty, avgPrice: pos.avgPrice, currentPrice: q.price, pnl, pnlPercent: (pnl / iv) * 100, allocation: (cv / totalValue) * 100 };
  }).filter(Boolean) as PortfolioPosition[];
}
