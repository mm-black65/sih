import React from 'react';
import { useApp } from '../state/AppContext';

const UAVStatus: React.FC = () => {
  const { state } = useApp();
  const { uav } = state;

  return (
    <div className="card" style={{ marginBottom: '16px' }}>
      <div className="card-header">
        <span className="card-title">UAV STATUS</span>
        <span className={`status-indicator status-${uav.status === 'ONLINE' ? 'connected' : 'offline'}`} />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '13px' }}>
        <div><strong>ID:</strong> {uav.id}</div>
        <div><strong>Status:</strong> {uav.status}</div>
        <div><strong>Battery:</strong> {uav.battery !== null ? `${uav.battery}%` : 'N/A'}</div>
        <div><strong>Signal:</strong> {uav.signal}</div>
        <div><strong>GPS:</strong> {uav.gps ? 'AVAILABLE' : 'N/A'}</div>
        <div><strong>Mission:</strong> {uav.mission}</div>
        <div><strong>Zone:</strong> {uav.currentZone}</div>
        <div><strong>Altitude:</strong> {uav.altitude ?? 'N/A'}</div>
        <div><strong>Speed:</strong> {uav.speed ?? 'N/A'}</div>
        <div><strong>Heading:</strong> {uav.heading ?? 'N/A'}</div>
      </div>
    </div>
  );
};

export default UAVStatus;