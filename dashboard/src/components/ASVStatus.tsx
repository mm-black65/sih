import React from 'react';
import { useApp } from '../state/AppContext';

const ASVStatus: React.FC = () => {
  const { state } = useApp();
  const { asv } = state;

  return (
    <div className="card" style={{ marginBottom: '16px' }}>
      <div className="card-header">
        <span className="card-title">ASV STATUS</span>
        <span className={`status-indicator status-${asv.status === 'ONLINE' ? 'connected' : 'offline'}`} />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '13px' }}>
        <div><strong>ID:</strong> {asv.id}</div>
        <div><strong>Status:</strong> {asv.status}</div>
        <div><strong>Battery:</strong> {asv.battery ?? 'N/A'}</div>
        <div><strong>Signal:</strong> {asv.signal}</div>
        <div><strong>GPS:</strong> {asv.gps ? 'AVAILABLE' : 'N/A'}</div>
        <div><strong>Mission:</strong> {asv.mission}</div>
        <div><strong>Zone:</strong> {asv.currentZone}</div>
        <div><strong>Mode:</strong> {asv.mode}</div>
      </div>
    </div>
  );
};

export default ASVStatus;