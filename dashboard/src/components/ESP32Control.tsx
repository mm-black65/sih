import React, { useState } from 'react';

interface DeviceInfo {
  macAddress: string;
  ipAddress: string;
  deviceType: 'UAV_DRONE' | 'ASV_BOAT';
  status: string;
}

const ESP32Control: React.FC = () => {
  const [uavMac, setUavMac] = useState('');
  const [uavIp, setUavIp] = useState('');
  const [asvMac, setAsvMac] = useState('');
  const [asvIp, setAsvIp] = useState('');
  
  const [uavStatus, setUavStatus] = useState('DISCONNECTED');
  const [asvStatus, setAsvStatus] = useState('DISCONNECTED');
  
  const [uavDeviceStatus, setUavDeviceStatus] = useState('UNKNOWN');
  const [asvDeviceStatus, setAsvDeviceStatus] = useState('UNKNOWN');

  // Connect UAV
  const connectUAV = async () => {
    if (!uavIp) { alert('Enter UAV IP address'); return; }
    try {
      const response = await fetch(`http://${uavIp}/status`);
      const data = await response.json();
      setUavStatus('CONNECTED');
      setUavDeviceStatus(data.status);
      setUavMac(data.mac || 'Unknown');
      console.log('UAV connected:', data);
    } catch (error) {
      setUavStatus('ERROR');
      console.error('UAV connection failed:', error);
    }
  };

  // Connect ASV
  const connectASV = async () => {
    if (!asvIp) { alert('Enter ASV IP address'); return; }
    try {
      const response = await fetch(`http://${asvIp}/status`);
      const data = await response.json();
      setAsvStatus('CONNECTED');
      setAsvDeviceStatus(data.status);
      setAsvMac(data.mac || 'Unknown');
      console.log('ASV connected:', data);
    } catch (error) {
      setAsvStatus('ERROR');
      console.error('ASV connection failed:', error);
    }
  };

  // UAV Start/Stop
  const startUAV = async () => {
    try {
      await fetch(`http://${uavIp}/start`);
      setUavDeviceStatus('ACTIVE');
    } catch (error) { console.error('UAV start failed:', error); }
  };

  const stopUAV = async () => {
    try {
      await fetch(`http://${uavIp}/stop`);
      setUavDeviceStatus('STOPPED');
    } catch (error) { console.error('UAV stop failed:', error); }
  };

  // ASV Start/Stop
  const startASV = async () => {
    try {
      await fetch(`http://${asvIp}/start`);
      setAsvDeviceStatus('RUNNING');
    } catch (error) { console.error('ASV start failed:', error); }
  };

  const stopASV = async () => {
    try {
      await fetch(`http://${asvIp}/stop`);
      setAsvDeviceStatus('STOPPED');
    } catch (error) { console.error('ASV stop failed:', error); }
  };

  return (
    <div className="card" style={{ marginBottom: '16px' }}>
      <div className="card-header">
        <span className="card-title">ESP32 DEVICE CONTROL</span>
      </div>

      {/* ===== UAV SECTION ===== */}
      <div style={{
        padding: '12px',
        background: 'rgba(59, 130, 246, 0.05)',
        borderRadius: '8px',
        marginBottom: '12px',
        border: '1px solid rgba(59, 130, 246, 0.2)',
      }}>
        <div style={{ fontSize: '12px', fontWeight: 700, color: '#3B82F6', marginBottom: '8px' }}>
          🛸 UAV DRONE
        </div>
        
        <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
          <div style={{ flex: 1 }}>
            <label style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>MAC ADDRESS</label>
            <input
              type="text"
              value={uavMac}
              onChange={e => setUavMac(e.target.value)}
              placeholder="AA:BB:CC:DD:EE:FF"
              style={{ width: '100%', padding: '6px 10px', fontSize: '11px', fontFamily: 'monospace', border: '1px solid var(--border-color)', borderRadius: '4px', background: 'var(--bg-white)', color: 'var(--text-primary)' }}
            />
          </div>
        </div>
        
        <div style={{ marginBottom: '8px' }}>
          <label style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>IP ADDRESS</label>
          <input
            type="text"
            value={uavIp}
            onChange={e => setUavIp(e.target.value)}
            placeholder="192.168.1.100"
            style={{ width: '100%', padding: '6px 10px', fontSize: '11px', fontFamily: 'monospace', border: '1px solid var(--border-color)', borderRadius: '4px', background: 'var(--bg-white)', color: 'var(--text-primary)' }}
          />
        </div>

        <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
          <button onClick={connectUAV} className="btn" style={{ flex: 1, fontSize: '11px', padding: '6px', background: '#3B82F6', color: 'white', borderColor: '#3B82F6' }}>
            🔗 Connect
          </button>
          <button onClick={startUAV} disabled={uavStatus !== 'CONNECTED'} style={{ flex: 1, fontSize: '11px', padding: '6px', background: uavStatus === 'CONNECTED' ? '#10B981' : '#6B7A8D40', color: 'white', border: 'none', borderRadius: '4px', cursor: uavStatus === 'CONNECTED' ? 'pointer' : 'not-allowed' }}>
            ▶ Start
          </button>
          <button onClick={stopUAV} disabled={uavStatus !== 'CONNECTED'} style={{ flex: 1, fontSize: '11px', padding: '6px', background: uavStatus === 'CONNECTED' ? '#EF4444' : '#6B7A8D40', color: 'white', border: 'none', borderRadius: '4px', cursor: uavStatus === 'CONNECTED' ? 'pointer' : 'not-allowed' }}>
            ⏹ Stop
          </button>
        </div>
        
        <div style={{ fontSize: '10px', color: 'var(--text-secondary)', marginTop: '6px' }}>
          Status: <strong style={{ color: uavDeviceStatus === 'ACTIVE' ? '#10B981' : uavDeviceStatus === 'STOPPED' ? '#EF4444' : '#6B7A8D' }}>{uavDeviceStatus}</strong>
          {' | '}MAC: <span style={{ fontFamily: 'monospace' }}>{uavMac || 'N/A'}</span>
        </div>
      </div>

      {/* ===== ASV SECTION ===== */}
      <div style={{
        padding: '12px',
        background: 'rgba(16, 185, 129, 0.05)',
        borderRadius: '8px',
        border: '1px solid rgba(16, 185, 129, 0.2)',
      }}>
        <div style={{ fontSize: '12px', fontWeight: 700, color: '#10B981', marginBottom: '8px' }}>
          🚤 ASV BOAT
        </div>
        
        <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
          <div style={{ flex: 1 }}>
            <label style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>MAC ADDRESS</label>
            <input
              type="text"
              value={asvMac}
              onChange={e => setAsvMac(e.target.value)}
              placeholder="AA:BB:CC:DD:EE:FF"
              style={{ width: '100%', padding: '6px 10px', fontSize: '11px', fontFamily: 'monospace', border: '1px solid var(--border-color)', borderRadius: '4px', background: 'var(--bg-white)', color: 'var(--text-primary)' }}
            />
          </div>
        </div>
        
        <div style={{ marginBottom: '8px' }}>
          <label style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>IP ADDRESS</label>
          <input
            type="text"
            value={asvIp}
            onChange={e => setAsvIp(e.target.value)}
            placeholder="192.168.1.101"
            style={{ width: '100%', padding: '6px 10px', fontSize: '11px', fontFamily: 'monospace', border: '1px solid var(--border-color)', borderRadius: '4px', background: 'var(--bg-white)', color: 'var(--text-primary)' }}
          />
        </div>

        <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
          <button onClick={connectASV} className="btn" style={{ flex: 1, fontSize: '11px', padding: '6px', background: '#10B981', color: 'white', borderColor: '#10B981' }}>
            🔗 Connect
          </button>
          <button onClick={startASV} disabled={asvStatus !== 'CONNECTED'} style={{ flex: 1, fontSize: '11px', padding: '6px', background: asvStatus === 'CONNECTED' ? '#10B981' : '#6B7A8D40', color: 'white', border: 'none', borderRadius: '4px', cursor: asvStatus === 'CONNECTED' ? 'pointer' : 'not-allowed' }}>
            ▶ Start
          </button>
          <button onClick={stopASV} disabled={asvStatus !== 'CONNECTED'} style={{ flex: 1, fontSize: '11px', padding: '6px', background: asvStatus === 'CONNECTED' ? '#EF4444' : '#6B7A8D40', color: 'white', border: 'none', borderRadius: '4px', cursor: asvStatus === 'CONNECTED' ? 'pointer' : 'not-allowed' }}>
            ⏹ Stop
          </button>
        </div>
        
        <div style={{ fontSize: '10px', color: 'var(--text-secondary)', marginTop: '6px' }}>
          Status: <strong style={{ color: asvDeviceStatus === 'RUNNING' ? '#10B981' : asvDeviceStatus === 'STOPPED' ? '#EF4444' : '#6B7A8D' }}>{asvDeviceStatus}</strong>
          {' | '}MAC: <span style={{ fontFamily: 'monospace' }}>{asvMac || 'N/A'}</span>
        </div>
      </div>
    </div>
  );
};

export default ESP32Control;