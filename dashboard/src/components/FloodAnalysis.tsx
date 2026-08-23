import React from 'react';
import { useApp } from '../state/AppContext';
import DonutChart from './charts/DonutChart';
import LineChart from './charts/LineChart';

const FloodAnalysis: React.FC = () => {
  const { state } = useApp();
  
  const floodData = [
    { name: 'Flooded', value: Math.round(state.flood.coverage), color: '#4A90D9' },
    { name: 'Non-flooded', value: Math.round(100 - state.flood.coverage), color: '#E5E7EB' },
  ];

  const trendData = state.flood.history.map(h => ({ time: h.time, value: h.coverage }));

  return (
    <div className="card" style={{ marginBottom: '16px' }}>
      <div className="card-header">
        <span className="card-title">FLOOD ANALYSIS</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '200px 1fr', gap: '16px' }}>
        <DonutChart data={floodData} title="Image-Area Flood Coverage" />
        <div>
          <div style={{ marginBottom: '8px' }}>
            <strong>Flood Severity:</strong> <span style={{ color: '#F59E0B' }}>{state.flood.severity}</span>
          </div>
          <div style={{ marginBottom: '8px' }}>
            <strong>Affected Zones:</strong> {state.flood.affectedZones.join(', ')}
          </div>
          <LineChart data={trendData} title="Flood Coverage Trend" color="#4A90D9" />
        </div>
      </div>
    </div>
  );
};

export default FloodAnalysis;