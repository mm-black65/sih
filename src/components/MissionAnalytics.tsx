import React from 'react';
import { useApp } from '../state/AppContext';
import LineChart from './charts/LineChart';
import DonutChart from './charts/DonutChart';
import BarChart from './charts/BarChart';

const MissionAnalytics: React.FC = () => {
  const { state } = useApp();
  const [timeRange, setTimeRange] = React.useState('Mission');

  const peopleTrend = state.peopleHistory.map(h => ({ time: h.time, value: h.count }));
  const riskTrend = state.riskHistory.map(h => ({ time: h.time, value: h.score }));
  const floodTrend = state.flood.history.map(h => ({ time: h.time, value: h.coverage }));

  return (
    <div className="card" style={{ marginBottom: '16px' }}>
      <div className="card-header">
        <span className="card-title">MISSION ANALYTICS</span>
        <select className="dropdown" value={timeRange} onChange={e => setTimeRange(e.target.value)}>
          <option>5 min</option>
          <option>15 min</option>
          <option>30 min</option>
          <option>1 hour</option>
          <option>Mission</option>
        </select>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
        <div>
          <LineChart data={peopleTrend} title="People Detected Over Time" color="#10B981" />
        </div>
        <div>
          <LineChart data={floodTrend} title="Flood Coverage Over Time" color="#4A90D9" />
        </div>
        <div>
          <LineChart data={riskTrend} title="Risk Score Over Time" color="#F59E0B" />
        </div>
        <div>
          <DonutChart 
            data={[
              { name: 'HIGH', value: state.people.filter(p => p.priority === 'HIGH').length, color: '#EF4444' },
              { name: 'MEDIUM', value: state.people.filter(p => p.priority === 'MEDIUM').length, color: '#F59E0B' },
              { name: 'LOW', value: state.people.filter(p => p.priority === 'LOW').length, color: '#10B981' },
            ]} 
            title="Priority Distribution" 
          />
        </div>
        <div>
          <BarChart 
            data={[
              { name: 'People', value: state.objectCounts.people, color: '#10B981' },
              { name: 'Boats', value: state.objectCounts.boats, color: '#3B82F6' },
              { name: 'Vehicles', value: state.objectCounts.vehicles, color: '#8B5CF6' },
              { name: 'Obstacles', value: state.objectCounts.obstacles, color: '#F59E0B' },
            ]}
            title="Object Detection Counts"
          />
        </div>
      </div>
    </div>
  );
};

export default MissionAnalytics;