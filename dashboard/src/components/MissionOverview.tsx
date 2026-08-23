import React from 'react';
import { useApp } from '../state/AppContext';
import MetricCard from './MetricCard';

const MissionOverview: React.FC = () => {
  const { state } = useApp();
  const latestPacket = state.telemetry[state.telemetry.length - 1];
  const highPriority = state.people.filter(p => p.priority === 'HIGH').length;
  const riskLevel = latestPacket?.risk?.level || 'LOW';

  return (
    <div className="grid grid-6" style={{ marginBottom: '16px' }}>
      <MetricCard value={state.people.length} label="PEOPLE DETECTED" />
      <MetricCard value={highPriority} label="HIGH PRIORITY" severity={highPriority > 0 ? 'warning' : 'normal'} />
      <MetricCard value={`${state.flood.coverage.toFixed(1)}%`} label="FLOOD COVERAGE" severity="normal" />
      <MetricCard value={riskLevel} label="RISK LEVEL" severity={riskLevel === 'HIGH' || riskLevel === 'CRITICAL' ? 'critical' : riskLevel === 'MEDIUM' ? 'warning' : 'normal'} />
      <MetricCard value={state.objectCounts.boats} label="BOATS" />
      <MetricCard value={state.objectCounts.obstacles} label="OBSTACLES" />
    </div>
  );
};

export default MissionOverview;