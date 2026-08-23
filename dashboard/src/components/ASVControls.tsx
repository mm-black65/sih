import React from 'react';

const ASVControls: React.FC = () => {
  const [throttle, setThrottle] = React.useState(0);
  const [steering, setSteering] = React.useState(0);
  const [mode, setMode] = React.useState<'AUTO' | 'MANUAL'>('STANDBY');

  const handleModeChange = (newMode: 'AUTO' | 'MANUAL') => {
    setMode(newMode);
    if (newMode === 'AUTO') {
      setThrottle(0);
      setSteering(0);
    }
  };

  return (
    <div className="card" style={{ marginBottom: '16px' }}>
      <div className="card-header">
        <span className="card-title">ASV MANUAL CONTROLS</span>
        <div style={{ display: 'flex', gap: '4px' }}>
          <button
            onClick={() => handleModeChange('STANDBY')}
            style={{
              padding: '4px 10px',
              fontSize: '10px',
              fontWeight: 600,
              cursor: 'pointer',
              border: mode === 'STANDBY' ? '1px solid #6B7A8D' : '1px solid var(--border-color)',
              borderRadius: '4px',
              background: mode === 'STANDBY' ? '#F3F4F6' : 'transparent',
              color: mode === 'STANDBY' ? '#374151' : 'var(--text-secondary)',
            }}
          >
            STANDBY
          </button>
          <button
            onClick={() => handleModeChange('AUTO')}
            style={{
              padding: '4px 10px',
              fontSize: '10px',
              fontWeight: 600,
              cursor: 'pointer',
              border: mode === 'AUTO' ? '1px solid #3B82F6' : '1px solid var(--border-color)',
              borderRadius: '4px',
              background: mode === 'AUTO' ? '#DBEAFE' : 'transparent',
              color: mode === 'AUTO' ? '#1E40AF' : 'var(--text-secondary)',
            }}
          >
            AUTO
          </button>
          <button
            onClick={() => handleModeChange('MANUAL')}
            style={{
              padding: '4px 10px',
              fontSize: '10px',
              fontWeight: 600,
              cursor: 'pointer',
              border: mode === 'MANUAL' ? '1px solid #F59E0B' : '1px solid var(--border-color)',
              borderRadius: '4px',
              background: mode === 'MANUAL' ? '#FEF3C7' : 'transparent',
              color: mode === 'MANUAL' ? '#92400E' : 'var(--text-secondary)',
            }}
          >
            MANUAL
          </button>
        </div>
      </div>

      {mode === 'MANUAL' ? (
        <>
          <div style={{ marginBottom: '12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
              <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Throttle</span>
              <span style={{ fontSize: '11px', fontWeight: 600 }}>{throttle}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={throttle}
              onChange={e => setThrottle(parseInt(e.target.value))}
              style={{ width: '100%', accentColor: '#10B981' }}
            />
          </div>

          <div style={{ marginBottom: '12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
              <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Steering</span>
              <span style={{ fontSize: '11px', fontWeight: 600 }}>
                {steering < 0 ? '◀' : steering > 0 ? '▶' : '●'} {steering}
              </span>
            </div>
            <input
              type="range"
              min={-100}
              max={100}
              value={steering}
              onChange={e => setSteering(parseInt(e.target.value))}
              style={{ width: '100%', accentColor: '#10B981' }}
            />
          </div>

          {/* Quick steering buttons */}
          <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
            <button
              className="btn"
              style={{ padding: '8px 20px', fontSize: '18px' }}
              onClick={() => setSteering(s => Math.max(-100, s - 25))}
            >
              ◀
            </button>
            <button
              className="btn"
              style={{ padding: '8px 20px', fontSize: '14px' }}
              onClick={() => setSteering(0)}
            >
              ●
            </button>
            <button
              className="btn"
              style={{ padding: '8px 20px', fontSize: '18px' }}
              onClick={() => setSteering(s => Math.min(100, s + 25))}
            >
              ▶
            </button>
          </div>
        </>
      ) : (
        <div style={{ 
          padding: '20px', 
          textAlign: 'center', 
          color: 'var(--text-secondary)',
          fontSize: '13px',
        }}>
          {mode === 'AUTO' ? '🚤 ASV in autonomous mode' : '🚤 ASV in standby'}
        </div>
      )}
    </div>
  );
};

export default ASVControls;