import React from 'react';
import { useApp } from '../state/AppContext';
import DonutChart from './charts/DonutChart';

const PersonAnalysis: React.FC = () => {
  const { state, selectPerson } = useApp();
  const [priorityFilter, setPriorityFilter] = React.useState('All');
  const [movementFilter, setMovementFilter] = React.useState('All');
  
  const filteredPeople = state.people.filter(p => {
    if (priorityFilter !== 'All' && p.priority !== priorityFilter) return false;
    if (movementFilter !== 'All' && p.movement !== movementFilter) return false;
    return true;
  });

  const priorityData = [
    { name: 'HIGH', value: state.people.filter(p => p.priority === 'HIGH').length, color: '#EF4444' },
    { name: 'MEDIUM', value: state.people.filter(p => p.priority === 'MEDIUM').length, color: '#F59E0B' },
    { name: 'LOW', value: state.people.filter(p => p.priority === 'LOW').length, color: '#10B981' },
  ];

  return (
    <div className="card" style={{ marginBottom: '16px' }}>
      <div className="card-header">
        <span className="card-title">PEOPLE ANALYSIS</span>
        <div style={{ display: 'flex', gap: '8px' }}>
          <select className="dropdown" value={priorityFilter} onChange={e => setPriorityFilter(e.target.value)}>
            <option>All</option>
            <option>HIGH</option>
            <option>MEDIUM</option>
            <option>LOW</option>
          </select>
          <select className="dropdown" value={movementFilter} onChange={e => setMovementFilter(e.target.value)}>
            <option>All</option>
            <option>MOVING</option>
            <option>STATIONARY</option>
            <option>UNKNOWN</option>
          </select>
        </div>
      </div>
      
      <div style={{ display: 'grid', gridTemplateColumns: '200px 1fr', gap: '16px' }}>
        <div>
          <DonutChart data={priorityData} title="Priority Distribution" />
        </div>
        <table className="table">
          <thead>
            <tr>
              <th>ID</th>
              <th>ZONE</th>
              <th>MOVEMENT</th>
              <th>PRIORITY</th>
              <th>LAST SEEN</th>
            </tr>
          </thead>
          <tbody>
            {filteredPeople.map(person => (
              <tr 
                key={person.id} 
                onClick={() => selectPerson(person.id)}
                style={{ 
                  background: state.selectedPersonId === person.id ? '#EFF6FF' : undefined,
                  cursor: 'pointer'
                }}
              >
                <td><strong>{person.id}</strong></td>
                <td>{person.zone}</td>
                <td>{person.movement}</td>
                <td>
                  <span style={{
                    color: person.priority === 'HIGH' ? '#EF4444' : person.priority === 'MEDIUM' ? '#F59E0B' : '#10B981',
                    fontWeight: 600,
                  }}>
                    {person.priority}
                  </span>
                </td>
                <td>{person.lastSeen}s ago</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default PersonAnalysis;