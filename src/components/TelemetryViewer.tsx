import React from 'react';
import { useApp } from '../state/AppContext';

const TelemetryViewer: React.FC = () => {
  const { state } = useApp();
  const [expanded, setExpanded] = React.useState(false);
  const latestPacket = state.telemetry[state.telemetry.length - 1];

  return (
    <div className="card" style={{ marginBottom: '16px' }}>
      <div className="card-header" onClick={() => setExpanded(!expanded)} style={{ cursor: 'pointer' }}>
        <span className="card-title">TELEMETRY</span>
        <span style={{ fontSize: '12px' }}>{expanded ? '▼' : '▶'}</span>
      </div>
      {expanded && latestPacket && (
        <pre style={{ 
          background: '#F9FAFB', 
          padding: '12px', 
          borderRadius: '4px',
          fontSize: '11px',
          overflowX: 'auto',
          maxHeight: '300px',
        }}>
          {JSON.stringify(latestPacket, null, 2)}
        </pre>
      )}
    </div>
  );
};

export default TelemetryViewer;