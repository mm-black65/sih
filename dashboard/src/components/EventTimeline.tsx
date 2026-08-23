import React from 'react';
import { useApp } from '../state/AppContext';

const EventTimeline: React.FC = () => {
  const { state } = useApp();
  const [filter, setFilter] = React.useState('All');
  
  const events = [
    { time: '10:32:14', type: 'People', message: 'Person P-007 detected', severity: 'INFO' },
    { time: '10:32:18', type: 'Flood', message: 'Flood region detected in B2', severity: 'WARNING' },
    { time: '10:32:23', type: 'People', message: 'P-007 classified as high priority', severity: 'CRITICAL' },
    { time: '10:32:29', type: 'Obstacle', message: 'Obstacle detected in C3', severity: 'WARNING' },
    { time: '10:32:34', type: 'Risk', message: 'Risk changed MEDIUM → HIGH', severity: 'WARNING' },
    { time: '10:32:41', type: 'Communication', message: 'ASV communication connected', severity: 'INFO' },
  ];

  const filteredEvents = filter === 'All' ? events : events.filter(e => e.type === filter);

  return (
    <div className="card" style={{ marginBottom: '16px' }}>
      <div className="card-header">
        <span className="card-title">EVENT TIMELINE</span>
        <select className="dropdown" value={filter} onChange={e => setFilter(e.target.value)}>
          <option>All</option>
          <option>People</option>
          <option>Flood</option>
          <option>Risk</option>
          <option>Communication</option>
        </select>
      </div>
      <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
        {filteredEvents.map((event, i) => (
          <div key={i} style={{ 
            display: 'flex', 
            gap: '12px', 
            padding: '8px 0',
            borderBottom: '1px solid #F0F0F0',
            fontSize: '12px',
          }}>
            <span style={{ color: '#6B7A8D', minWidth: '70px' }}>{event.time}</span>
            <span style={{ 
              color: event.severity === 'CRITICAL' ? '#EF4444' : event.severity === 'WARNING' ? '#F59E0B' : '#3B82F6',
              minWidth: '30px',
            }}>
              ●
            </span>
            <span>{event.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default EventTimeline;