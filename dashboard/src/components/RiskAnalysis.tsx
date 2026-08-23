import React from 'react';
import { useApp } from '../state/AppContext';
import LineChart from './charts/LineChart';

const RiskAnalysis: React.FC = () => {
  const { state } = useApp();
  const latestPacket = state.telemetry[state.telemetry.length - 1];
  const riskLevel = latestPacket?.risk?.level || 'LOW';
  const riskScore = latestPacket?.risk?.score || 0;
  
  const trendData = state.riskHistory.map(h => ({ time: h.time, value: h.score }));

  const riskColor = riskLevel === 'CRITICAL' ? '#EF4444' : riskLevel === 'HIGH' ? '#F59E0B' : '#10B981';

  return (
    <div className="card" style={{ marginBottom: '16px' }}>
      <div className="card-header">
        <span className="card-title">RISK ANALYSIS</span>
        <span style={{ fontSize: '11px', color: '#6B7A8D' }}>CV-DERIVED RISK</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '24px', marginBottom: '16px' }}>
        <div>
          <div style={{ fontSize: '32px', fontWeight: 700, color: riskColor }}>{riskLevel}</div>
          <div style={{ fontSize: '12px', color: '#6B7A8D' }}>Current Risk Level</div>
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: '14px', fontWeight: 600, marginBottom: '4px' }}>Risk Score: {(riskScore * 100).toFixed(0)}%</div>
          <div style={{ background: '#E5E7EB', height: '8px', borderRadius: '4px', overflow: 'hidden' }}>
            <div style={{ 
              width: `${riskScore * 100}%`, 
              height: '100%', 
              background: riskColor,
              borderRadius: '4px',
              transition: 'width 0.5s',
            }} />
          </div>
        </div>
      </div>
      <div>
        <strong>Risk Factors:</strong>
        <ul style={{ marginTop: '8px', paddingLeft: '20px', fontSize: '13px', color: '#6B7A8D' }}>
          <li>High flood coverage</li>
          <li>Multiple people detected</li>
          <li>Obstacle detected</li>
          <li>High-priority person detected</li>
        </ul>
      </div>
      <LineChart data={trendData} title="Risk Score Over Time" color={riskColor} />
    </div>
  );
};

export default RiskAnalysis;