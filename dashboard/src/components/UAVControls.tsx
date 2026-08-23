import React from 'react';

const UAVControls: React.FC = () => {
  const [throttle, setThrottle] = React.useState(0);
  const [yaw, setYaw] = React.useState(0);
  const [pitch, setPitch] = React.useState(0);
  const [roll, setRoll] = React.useState(0);
  const [mode, setMode] = React.useState<'AUTO' | 'MANUAL'>('AUTO');

  const handleModeChange = (newMode: 'AUTO' | 'MANUAL') => {
    setMode(newMode);
    if (newMode === 'AUTO') {
      setThrottle(0);
      setYaw(0);
      setPitch(0);
      setRoll(0);
    }
  };

  const ControlSlider: React.FC<{
    label: string;
    value: number;
    onChange: (v: number) => void;
    min?: number;
    max?: number;
    unit?: string;
  }> = ({ label, value, onChange, min = -100, max = 100, unit = '%' }) => (
    <div style={{ marginBottom: '12px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
        <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{label}</span>
        <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-primary)' }}>
          {value}{unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={e => onChange(parseInt(e.target.value))}
        disabled={mode === 'AUTO'}
        style={{
          width: '100%',
          accentColor: '#3B82F6',
        }}
      />
    </div>
  );

  return (
    <div className="card" style={{ marginBottom: '16px' }}>
      <div className="card-header">
        <span className="card-title">UAV MANUAL CONTROLS</span>
        <div style={{ display: 'flex', gap: '4px' }}>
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
          <ControlSlider label="Throttle (Up/Down)" value={throttle} onChange={setThrottle} />
          <ControlSlider label="Yaw (Rotate)" value={yaw} onChange={setYaw} />
          <ControlSlider label="Pitch (Forward/Back)" value={pitch} onChange={setPitch} />
          <ControlSlider label="Roll (Left/Right)" value={roll} onChange={setRoll} />
        </>
      ) : (
        <div style={{ 
          padding: '20px', 
          textAlign: 'center', 
          color: 'var(--text-secondary)',
          fontSize: '13px',
        }}>
          🛸 UAV in autonomous mode
        </div>
      )}
    </div>
  );
};

export default UAVControls;