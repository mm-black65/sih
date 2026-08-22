import React from 'react';
import { useApp } from '../state/AppContext';

const MissionHistory: React.FC = () => {
  const { state } = useApp();
  const [expanded, setExpanded] = React.useState(false);

  return (
    <div className="card" style={{ marginBottom: '16px' }}>
      <div className="card-header" onClick={() => setExpanded(!expanded)} style={{ cursor: 'pointer' }}>
        <span className="card-title">MISSION HISTORY</span>
        <span style={{ fontSize: '12px' }}>{expanded ? '▼' : '▶'}</span>
      </div>
      {expanded && (
        <table className="table">
          <thead>
            <tr>
              <th>Mission</th>
              <th>Date</th>
              <th>Duration</th>
              <th>People</th>
              <th>Max Risk</th>
              <th>Max Flood</th>
            </tr>
          </thead>
          <tbody>
            {state.missions.map(mission => (
              <tr key={mission.id}>
                <td><strong>{mission.id}</strong></td>
                <td>{mission.date}</td>
                <td>{mission.duration}</td>
                <td>{mission.peopleDetected}</td>
                <td>{mission.maxRisk}</td>
                <td>{mission.maxFlood}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default MissionHistory;