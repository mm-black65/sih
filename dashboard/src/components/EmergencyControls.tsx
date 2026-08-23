import React from 'react';

const EmergencyControls: React.FC = () => {
  return (
    <div className="card" style={{ marginBottom: '16px', border: '1px solid #FCA5A5' }}>
      <div className="card-header">
        <span className="card-title">EMERGENCY CONTROLS</span>
        <span style={{ fontSize: '10px', color: '#6B7A8D' }}>SIMULATION / DEMO</span>
      </div>
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        <button className="btn btn-warning">PAUSE MISSION</button>
        <button className="btn">RETURN UAV</button>
        <button className="btn btn-danger">EMERGENCY STOP</button>
      </div>
      <div style={{ fontSize: '10px', color: '#6B7A8D', marginTop: '8px' }}>
        UI placeholders - no real UAV control connected
      </div>
    </div>
  );
};

export default EmergencyControls;