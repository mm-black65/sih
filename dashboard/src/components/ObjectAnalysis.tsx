import React from 'react';
import { useApp } from '../state/AppContext';
import BarChart from './charts/BarChart';

const ObjectAnalysis: React.FC = () => {
  const { state } = useApp();
  const [objectFilter, setObjectFilter] = React.useState('All');
  
  const allData = [
    { name: 'People', value: state.objectCounts.people, color: '#10B981' },
    { name: 'Boats', value: state.objectCounts.boats, color: '#3B82F6' },
    { name: 'Vehicles', value: state.objectCounts.vehicles, color: '#8B5CF6' },
    { name: 'Obstacles', value: state.objectCounts.obstacles, color: '#F59E0B' },
  ];

  const filteredData = objectFilter === 'All' 
    ? allData 
    : allData.filter(d => d.name.toLowerCase() === objectFilter.toLowerCase());

  return (
    <div className="card" style={{ marginBottom: '16px' }}>
      <div className="card-header">
        <span className="card-title">OBJECT ANALYSIS</span>
        <select 
          className="dropdown" 
          value={objectFilter}
          onChange={e => setObjectFilter(e.target.value)}
        >
          <option value="All">All</option>
          <option value="People">People</option>
          <option value="Boats">Boats</option>
          <option value="Vehicles">Vehicles</option>
          <option value="Obstacles">Obstacles</option>
        </select>
      </div>
      <BarChart data={filteredData} />
      
      {objectFilter !== 'All' && (
        <div style={{ marginTop: '8px', fontSize: '12px', color: 'var(--text-secondary)' }}>
          Showing only: <strong>{objectFilter}</strong>
        </div>
      )}
    </div>
  );
};

export default ObjectAnalysis;