import { getTopStocks } from '@/data/mockStocks';
import { getPortfolioPositions } from '@/data/mockInsights';
import { computeFullRiskMetrics } from '@/utils/riskCalculations';
import { formatINR, formatPercent, getRiskStatusColor } from '@/utils/format';
import { ShieldAlert, AlertTriangle, TrendingDown, PieChart, Activity, Zap } from 'lucide-react';

export default function RiskPage() {
  const positions = getPortfolioPositions();
  const stocks = getTopStocks();

  const totalValue = positions.reduce((sum, p) => sum + p.currentPrice * p.quantity, 0);
  const totalInvested = positions.reduce((sum, p) => sum + p.avgPrice * p.quantity, 0);
  const totalPnL = totalValue - totalInvested;
  const totalPnLPercent = (totalPnL / totalInvested) * 100;

  // Compute aggregate prices for risk
  const allPrices: number[] = [];
  positions.forEach(p => {
    const stock = stocks.find(s => s.symbol === p.symbol);
    if (stock) allPrices.push(...stock.sparklineData);
  });
  const riskMetrics = computeFullRiskMetrics(allPrices.length > 0 ? allPrices : [100, 101, 99], totalValue);

  const alerts = [
    { title: 'High Volatility Alert — ADANIENT', desc: 'Volatility exceeds 40%, consider reducing exposure', severity: 'high', time: '2m ago' },
    { title: 'Position Concentration Warning', desc: 'RELIANCE accounts for >25% of portfolio value', severity: 'medium', time: '15m ago' },
    { title: 'Stop-Loss Triggered — TATAMOTORS', desc: 'Price dropped below ₹625 stop-loss level', severity: 'high', time: '1h ago' },
    { title: 'FII Selling Alert — Banking Sector', desc: 'Unusual FII outflows detected in banking stocks', severity: 'medium', time: '2h ago' },
    { title: 'Margin Utilization Warning', desc: 'Portfolio margin utilization at 78%, approaching limit', severity: 'high', time: '3h ago' },
    { title: 'Correlation Spike Detected', desc: 'IT sector stocks showing >0.9 correlation, diversification risk', severity: 'medium', time: '4h ago' },
  ];

  return (
    <>
      <div className="page-title"><ShieldAlert size={24} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 10, color: 'var(--color-accent)' }} />Risk Management Dashboard</div>
      <div className="page-subtitle">Portfolio risk overview, real-time alerts, and stress test results</div>

      {/* Portfolio Overview */}
      <div className="metrics-grid" style={{ marginBottom: 24 }}>
        <div className="metric-card">
          <div className="metric-label">Portfolio Value</div>
          <div className="metric-value">{formatINR(totalValue, true)}</div>
          <div className={`metric-sub ${totalPnL >= 0 ? 'text-success' : 'text-danger'}`}>{formatPercent(totalPnLPercent)} overall</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Total P&L</div>
          <div className={`metric-value ${totalPnL >= 0 ? 'text-success' : 'text-danger'}`}>{formatINR(totalPnL, true)}</div>
          <div className="metric-sub">Unrealized</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">VaR (95%)</div>
          <div className="metric-value text-danger">-{riskMetrics.var95.toFixed(2)}%</div>
          <div className="metric-sub">Max daily loss: {formatINR(totalValue * riskMetrics.var95 / 100, true)}</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">CVaR</div>
          <div className="metric-value text-danger">-{riskMetrics.cvar.toFixed(2)}%</div>
          <div className="metric-sub">Expected shortfall</div>
        </div>
      </div>

      <div className="dashboard-grid" style={{ marginBottom: 24 }}>
        {/* Risk Metrics Detail */}
        <div className="card">
          <div className="card-header">
            <div className="card-title"><Activity size={16} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 8 }} />Risk Metrics</div>
          </div>
          <div className="metrics-grid">
            <div className="metric-card">
              <div className="metric-label">VaR (99%)</div>
              <div className="metric-value text-danger">-{riskMetrics.var99.toFixed(2)}%</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Sharpe Ratio</div>
              <div className={`metric-value ${riskMetrics.sharpeRatio > 1 ? 'text-success' : riskMetrics.sharpeRatio > 0 ? 'text-warning' : 'text-danger'}`}>{riskMetrics.sharpeRatio.toFixed(2)}</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Beta</div>
              <div className="metric-value">{riskMetrics.beta.toFixed(2)}</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Max Drawdown</div>
              <div className="metric-value text-danger">-{riskMetrics.maxDrawdown.toFixed(2)}%</div>
            </div>
          </div>

          {/* Stress Test */}
          <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid var(--border-color)' }}>
            <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>
              <Zap size={14} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 6 }} />
              Stress Test Results
            </div>
            <div className="risk-agent">
              <div className="risk-agent-dot" style={{ background: getRiskStatusColor(riskMetrics.stressTestResult.severity === 'LOW' ? 'OK' : riskMetrics.stressTestResult.severity === 'MEDIUM' ? 'WARNING' : 'ALERT') }} />
              <div>
                <div className="risk-agent-name">{riskMetrics.stressTestResult.scenario}</div>
                <div className="risk-agent-msg">
                  Impact: {riskMetrics.stressTestResult.impactPercent.toFixed(1)}% · Estimated Loss: {formatINR(Math.abs(riskMetrics.stressTestResult.portfolioLoss), true)}
                </div>
                <div className="risk-agent-time">Severity: <span style={{ fontWeight: 700, color: getRiskStatusColor(riskMetrics.stressTestResult.severity === 'LOW' ? 'OK' : riskMetrics.stressTestResult.severity === 'MEDIUM' ? 'WARNING' : 'ALERT') }}>{riskMetrics.stressTestResult.severity}</span></div>
              </div>
            </div>
          </div>
        </div>

        {/* Real-time Alerts */}
        <div className="card">
          <div className="card-header">
            <div className="card-title"><AlertTriangle size={16} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 8 }} />Real-Time Alerts</div>
            <span className="badge negative">{alerts.filter(a => a.severity === 'high').length} Critical</span>
          </div>
          <div style={{ maxHeight: 400, overflowY: 'auto' }}>
            {alerts.map((alert, i) => (
              <div key={i} className="alert-item">
                <div className={`alert-severity ${alert.severity}`} />
                <div>
                  <div className="alert-title">{alert.title}</div>
                  <div className="alert-desc">{alert.desc}</div>
                  <div className="alert-time">{alert.time}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Portfolio Positions */}
      <div className="card">
        <div className="card-header">
          <div className="card-title"><PieChart size={16} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 8 }} />Portfolio Positions</div>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                {['Stock', 'Qty', 'Avg Price', 'Current', 'P&L', 'P&L %', 'Allocation'].map(h => (
                  <th key={h} style={{ textAlign: h === 'Stock' ? 'left' : 'right', padding: '10px 12px', color: 'var(--color-text-muted)', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {positions.map(pos => (
                <tr key={pos.symbol} style={{ borderBottom: '1px solid var(--border-color)' }}>
                  <td style={{ padding: '10px 12px', fontWeight: 700 }}>{pos.symbol}</td>
                  <td style={{ padding: '10px 12px', textAlign: 'right', fontFamily: 'var(--font-mono)' }}>{pos.quantity}</td>
                  <td style={{ padding: '10px 12px', textAlign: 'right', fontFamily: 'var(--font-mono)' }}>{formatINR(pos.avgPrice)}</td>
                  <td style={{ padding: '10px 12px', textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{formatINR(pos.currentPrice)}</td>
                  <td style={{ padding: '10px 12px', textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 600, color: pos.pnl >= 0 ? 'var(--color-success)' : 'var(--color-danger)' }}>{formatINR(pos.pnl, true)}</td>
                  <td style={{ padding: '10px 12px', textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 600, color: pos.pnlPercent >= 0 ? 'var(--color-success)' : 'var(--color-danger)' }}>{formatPercent(pos.pnlPercent)}</td>
                  <td style={{ padding: '10px 12px', textAlign: 'right' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'flex-end' }}>
                      <div style={{ width: 60, height: 4, background: 'var(--bg-tertiary)', borderRadius: 2, overflow: 'hidden' }}>
                        <div style={{ width: `${pos.allocation}%`, height: '100%', background: 'var(--color-accent)', borderRadius: 2 }} />
                      </div>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>{pos.allocation.toFixed(1)}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
