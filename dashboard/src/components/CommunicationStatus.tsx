import React from 'react';
import { useApp } from '../state/AppContext';

const CommunicationStatus: React.FC = () => {
  const { state } = useApp();
  const { communication } = state;

  const StatusRow: React.FC<{ label: string; status: string }> = ({ label, status }) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', fontSize: '13px' }}>
      <span>{label}</span>
      <span style={{ 
        color: status === 'CONNECTED' ? '#10B981' : status === 'STALE' ? '#F59E0B' : '#EF4444',
        fontWeight: 600,
      }}>
        {status}
      </span>
    </div>
  );

  return (
    <div className="card" style={{ marginBottom: '16px' }}>
      <div className="card-header">
        <span className="card-title">COMMUNICATION STATUS</span>
      </div>
      <StatusRow label="UAV → Ground" status={communication.uavToGround} />
      <StatusRow label="Ground → ESP32" status={communication.groundToESP32} />
      <StatusRow label="ESP32 → ASV" status={communication.esp32ToASV} />
      <StatusRow label="Telemetry" status={communication.telemetryLive ? 'LIVE' : 'PAUSED'} />
      <div style={{ marginTop: '8px', paddingTop: '8px', borderTop: '1px solid #E5E7EB', fontSize: '12px', color: '#6B7A8D' }}>
        <div>Last Packet: {communication.lastPacketTime}s ago</div>
        <div>Packets Received: {communication.packetsReceived}</div>
        <div>Packets Lost: {communication.packetsLost}</div>
      </div>
    </div>
  );
};

export default CommunicationStatus;