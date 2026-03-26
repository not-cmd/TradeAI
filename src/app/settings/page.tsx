'use client';

import { useState } from 'react';
import { Settings, Bell, Eye, Palette, Sliders, Clock, Shield } from 'lucide-react';

export default function SettingsPage() {
  const [timeHorizon, setTimeHorizon] = useState('intraday');
  const [riskTolerance, setRiskTolerance] = useState(50);
  const [priceAlert, setPriceAlert] = useState(2);
  const [volumeAlert, setVolumeAlert] = useState(150);
  const [rsiOverbought, setRsiOverbought] = useState(70);
  const [rsiOversold, setRsiOversold] = useState(30);
  const [showTechnicals, setShowTechnicals] = useState(true);
  const [showRiskAgents, setShowRiskAgents] = useState(true);
  const [showAIInsights, setShowAIInsights] = useState(true);
  const [showSentiment, setShowSentiment] = useState(true);

  const Toggle = ({ active, onClick }: { active: boolean; onClick: () => void }) => (
    <button className={`toggle ${active ? 'active' : ''}`} onClick={onClick} />
  );

  return (
    <>
      <div className="page-title"><Settings size={24} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 10, color: 'var(--color-accent)' }} />Settings & Customization</div>
      <div className="page-subtitle">Configure your trading preferences, alert thresholds, and card visibility</div>

      <div style={{ maxWidth: 700 }}>
        {/* Time Horizon */}
        <div className="settings-section">
          <div className="settings-title"><Clock size={18} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 8 }} />Trading Time Horizon</div>
          <div className="settings-group">
            <div className="setting-item">
              <div>
                <div className="setting-label">Time Horizon</div>
                <div className="setting-desc">Set the default time frame for predictions and analysis</div>
              </div>
              <select className="custom-select" value={timeHorizon} onChange={e => setTimeHorizon(e.target.value)}>
                <option value="intraday">Intraday</option>
                <option value="swing">Swing (2-5 days)</option>
                <option value="positional">Positional (1-4 weeks)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Risk Tolerance */}
        <div className="settings-section">
          <div className="settings-title"><Shield size={18} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 8 }} />Risk Tolerance</div>
          <div className="settings-group">
            <div className="setting-item">
              <div style={{ flex: 1 }}>
                <div className="setting-label">Risk Level: <span style={{ color: riskTolerance < 33 ? 'var(--color-success)' : riskTolerance < 66 ? 'var(--color-warning)' : 'var(--color-danger)', fontWeight: 700 }}>
                  {riskTolerance < 33 ? 'Conservative' : riskTolerance < 66 ? 'Moderate' : 'Aggressive'}
                </span></div>
                <div className="setting-desc">Adjust how aggressive the AI recommendations should be</div>
                <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span style={{ fontSize: 11, color: 'var(--color-success)' }}>Safe</span>
                  <input type="range" className="range-slider" min={0} max={100} value={riskTolerance} onChange={e => setRiskTolerance(Number(e.target.value))} style={{ flex: 1 }} />
                  <span style={{ fontSize: 11, color: 'var(--color-danger)' }}>Risky</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Alert Thresholds */}
        <div className="settings-section">
          <div className="settings-title"><Bell size={18} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 8 }} />Alert Thresholds</div>
          <div className="settings-group">
            <div className="setting-item">
              <div>
                <div className="setting-label">Price Change Alert</div>
                <div className="setting-desc">Alert when price changes by more than this %</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input type="range" className="range-slider" min={0.5} max={10} step={0.5} value={priceAlert} onChange={e => setPriceAlert(Number(e.target.value))} />
                <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, minWidth: 40, textAlign: 'right' }}>{priceAlert}%</span>
              </div>
            </div>
            <div className="setting-item">
              <div>
                <div className="setting-label">Volume Spike Alert</div>
                <div className="setting-desc">Alert when volume exceeds this % of average</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input type="range" className="range-slider" min={100} max={500} step={25} value={volumeAlert} onChange={e => setVolumeAlert(Number(e.target.value))} />
                <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, minWidth: 48, textAlign: 'right' }}>{volumeAlert}%</span>
              </div>
            </div>
            <div className="setting-item">
              <div>
                <div className="setting-label">RSI Overbought Level</div>
                <div className="setting-desc">Trigger alert when RSI exceeds this value</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input type="range" className="range-slider" min={60} max={90} step={5} value={rsiOverbought} onChange={e => setRsiOverbought(Number(e.target.value))} />
                <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, minWidth: 32, textAlign: 'right' }}>{rsiOverbought}</span>
              </div>
            </div>
            <div className="setting-item">
              <div>
                <div className="setting-label">RSI Oversold Level</div>
                <div className="setting-desc">Trigger alert when RSI falls below this value</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input type="range" className="range-slider" min={10} max={40} step={5} value={rsiOversold} onChange={e => setRsiOversold(Number(e.target.value))} />
                <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, minWidth: 32, textAlign: 'right' }}>{rsiOversold}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Card Visibility */}
        <div className="settings-section">
          <div className="settings-title"><Eye size={18} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 8 }} />Card Visibility</div>
          <div className="settings-group">
            <div className="setting-item">
              <div><div className="setting-label">Technical Indicators</div><div className="setting-desc">Show RSI, MACD, Bollinger Bands on cards</div></div>
              <Toggle active={showTechnicals} onClick={() => setShowTechnicals(!showTechnicals)} />
            </div>
            <div className="setting-item">
              <div><div className="setting-label">Risk Agents</div><div className="setting-desc">Display risk agent status on stock detail pages</div></div>
              <Toggle active={showRiskAgents} onClick={() => setShowRiskAgents(!showRiskAgents)} />
            </div>
            <div className="setting-item">
              <div><div className="setting-label">AI Insights</div><div className="setting-desc">Show AI prediction and sentiment cards</div></div>
              <Toggle active={showAIInsights} onClick={() => setShowAIInsights(!showAIInsights)} />
            </div>
            <div className="setting-item">
              <div><div className="setting-label">Sentiment Analysis</div><div className="setting-desc">Display sector sentiment gauges</div></div>
              <Toggle active={showSentiment} onClick={() => setShowSentiment(!showSentiment)} />
            </div>
          </div>
        </div>

        {/* Info */}
        <div className="card" style={{ marginTop: 24, background: 'var(--color-info-bg)', borderColor: 'rgba(59, 130, 246, 0.2)' }}>
          <div style={{ fontSize: 13, color: 'var(--color-info)', fontWeight: 600 }}>
            ℹ️ Settings are stored locally in your browser. Changes take effect immediately.
          </div>
        </div>
      </div>
    </>
  );
}
