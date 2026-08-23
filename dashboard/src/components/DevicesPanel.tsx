import React from 'react';
import ConnectDevice from './ConnectDevice';

const DevicesPanel: React.FC = () => {
  const [devices, setDevices] = React.useState([
    { id: 'UAV-001', type: 'UAV', status: 'CONNECTED', battery: 82, signal: 'GOOD', zone: 'B2' },
    { id: 'ASV-001', type: 'ASV', status: 'CONNECTED', battery: null, signal: 'GOOD', zone: 'N/A' },
    { id: 'ESP32-001', type: 'ESP32', status: 'CONNECTED', battery: null, signal: 'GOOD', zone: 'N/A' },
  ]);

  return (
    <div className="card" style={{ marginBottom: '16px' }}>
      <div className="card-header">
        <span className="card-title">CONNECTED DEVICES</span>
        <ConnectDevice />
      </div>
      
      {devices.map(device => (
        <div key={device.id} style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          padding: '12px 0',
          borderBottom: '1px solid var(--border-color)',
        }}>
          <div style={{
            width: '40px',
            height: '40px',
            borderRadius: '8px',
            background: 'var(--hover-bg)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '20px',
          }}>
            {device.type === 'UAV' ? '🛸' : device.type === 'ASV' ? '🚤' : '🔌'}
          </div>
          
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
              {device.id}
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
              {device.type} • Zone: {device.zone}
            </div>
          </div>
          
          <div style={{ textAlign: 'right' }}>
            <div style={{
              fontSize: '11px',
              fontWeight: 600,
              color: device.status === 'CONNECTED' ? '#10B981' : '#EF4444',
            }}>
              {device.status}
            </div>
            {device.battery !== null && (
              <div style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>
                🔋 {device.battery}%
              </div>
            )}
            <div style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>
              📶 {device.signal}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default DevicesPanel;