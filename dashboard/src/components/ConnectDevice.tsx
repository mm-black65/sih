import React from 'react';

const ConnectDevice: React.FC = () => {
  const [isOpen, setIsOpen] = React.useState(false);
  const [deviceType, setDeviceType] = React.useState('UAV');
  const [connectionStatus, setConnectionStatus] = React.useState<'disconnected' | 'connecting' | 'connected'>('disconnected');

  const handleConnect = () => {
    setConnectionStatus('connecting');
    setTimeout(() => {
      setConnectionStatus('connected');
    }, 2000);
  };

  const handleDisconnect = () => {
    setConnectionStatus('disconnected');
  };

  return (
    <>
      <button
        className="btn"
        onClick={() => setIsOpen(true)}
        style={{ fontSize: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}
      >
        <span style={{
          width: '8px',
          height: '8px',
          borderRadius: '50%',
          background: connectionStatus === 'connected' ? '#10B981' : '#6B7A8D',
          display: 'inline-block',
        }} />
        Connect Device
      </button>

      {isOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          zIndex: 2000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <div style={{
            background: 'var(--bg-white)',
            border: '1px solid var(--border-color)',
            borderRadius: '12px',
            padding: '24px',
            width: '90%',
            maxWidth: '480px',
            boxShadow: '0 10px 30px rgba(0,0,0,0.2)',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ margin: 0, fontSize: '18px', color: 'var(--text-primary)' }}>
                Connect Device
              </h3>
              <button
                onClick={() => setIsOpen(false)}
                style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: 'var(--text-secondary)' }}
              >
                ✕
              </button>
            </div>

            {/* Device Type Selector */}
            <div style={{ marginBottom: '20px' }}>
              <label style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'block', marginBottom: '8px' }}>
                DEVICE TYPE
              </label>
              <div style={{ display: 'flex', gap: '8px' }}>
                {['UAV', 'ASV', 'ESP32'].map(type => (
                  <button
                    key={type}
                    onClick={() => setDeviceType(type)}
                    style={{
                      padding: '8px 16px',
                      border: deviceType === type ? '2px solid var(--accent-blue)' : '1px solid var(--border-color)',
                      borderRadius: '6px',
                      background: deviceType === type ? 'var(--hover-bg)' : 'transparent',
                      cursor: 'pointer',
                      fontSize: '13px',
                      color: deviceType === type ? 'var(--accent-blue)' : 'var(--text-primary)',
                      fontWeight: deviceType === type ? 600 : 400,
                      transition: 'all 0.2s',
                    }}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            {/* Connection Method */}
            <div style={{ marginBottom: '20px' }}>
              <label style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'block', marginBottom: '8px' }}>
                CONNECTION METHOD
              </label>
              <select className="dropdown" style={{ width: '100%', padding: '10px' }}>
                <option>MQTT</option>
                <option>WebSocket</option>
                <option>Serial (USB)</option>
                <option>LoRa (via ESP32)</option>
              </select>
            </div>

            {/* Device Address */}
            <div style={{ marginBottom: '20px' }}>
              <label style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'block', marginBottom: '8px' }}>
                DEVICE ADDRESS / IP
              </label>
              <input
                type="text"
                placeholder="e.g., 192.168.1.100 or COM3"
                style={{
                  width: '100%',
                  padding: '10px',
                  border: '1px solid var(--border-color)',
                  borderRadius: '6px',
                  fontSize: '13px',
                  background: 'var(--bg-white)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            {/* Status Display */}
            <div style={{ marginBottom: '20px', padding: '12px', background: 'var(--hover-bg)', borderRadius: '6px' }}>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                STATUS
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{
                  width: '10px',
                  height: '10px',
                  borderRadius: '50%',
                  background: connectionStatus === 'connected' ? '#10B981' : connectionStatus === 'connecting' ? '#F59E0B' : '#6B7A8D',
                  display: 'inline-block',
                }} />
                <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {connectionStatus === 'connected' ? 'CONNECTED' : connectionStatus === 'connecting' ? 'CONNECTING...' : 'DISCONNECTED'}
                </span>
              </div>
            </div>

            {/* Action Buttons */}
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button className="btn" onClick={() => setIsOpen(false)}>
                Cancel
              </button>
              {connectionStatus === 'connected' ? (
                <button className="btn btn-danger" onClick={handleDisconnect}>
                  Disconnect
                </button>
              ) : (
                <button className="btn btn-primary" onClick={handleConnect} disabled={connectionStatus === 'connecting'}>
                  {connectionStatus === 'connecting' ? 'Connecting...' : 'Connect'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ConnectDevice;