import React from 'react';
import { useApp } from '../state/AppContext';

const SettingsPanel: React.FC = () => {
  const { theme, setTheme } = useApp();
  const [settings, setSettings] = React.useState({
    videoRefreshRate: 30,
    alertSoundEnabled: true,
    autoDispatchEnabled: true,
    mapAutoCenter: true,
    telemetryLogging: true,
    defaultMissionId: 'UAV-001',
  });

  const updateSetting = (key: string, value: any) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  return (
    <div className="card" style={{ marginBottom: '16px' }}>
      <div className="card-header">
        <span className="card-title">SYSTEM SETTINGS</span>
      </div>
      
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {/* Theme */}
        <div>
          <label style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>
            DISPLAY THEME
          </label>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={() => setTheme('light')}
              style={{
                padding: '8px 16px',
                border: theme === 'light' ? '2px solid var(--accent-blue)' : '1px solid var(--border-color)',
                borderRadius: '6px',
                background: theme === 'light' ? 'var(--hover-bg)' : 'transparent',
                cursor: 'pointer',
                fontSize: '12px',
                color: theme === 'light' ? 'var(--accent-blue)' : 'var(--text-primary)',
                fontWeight: theme === 'light' ? 600 : 400,
              }}
            >
              ☀️ Light
            </button>
            <button
              onClick={() => setTheme('cosmic')}
              style={{
                padding: '8px 16px',
                border: theme === 'cosmic' ? '2px solid var(--accent-blue)' : '1px solid var(--border-color)',
                borderRadius: '6px',
                background: theme === 'cosmic' ? 'var(--hover-bg)' : 'transparent',
                cursor: 'pointer',
                fontSize: '12px',
                color: theme === 'cosmic' ? 'var(--accent-blue)' : 'var(--text-primary)',
                fontWeight: theme === 'cosmic' ? 600 : 400,
              }}
            >
              🌙 Cosmic
            </button>
          </div>
        </div>

        {/* Toggles */}
        {[
          { key: 'alertSoundEnabled', label: 'Alert Sounds', description: 'Play sounds for alerts' },
          { key: 'autoDispatchEnabled', label: 'Auto Dispatch Popup', description: 'Show dispatch popup for CRITICAL/HIGH alerts' },
          { key: 'mapAutoCenter', label: 'Auto-Center Map', description: 'Keep UAV centered on map' },
          { key: 'telemetryLogging', label: 'Telemetry Logging', description: 'Log all telemetry packets' },
        ].map(setting => (
          <div key={setting.key} style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '10px 0',
            borderBottom: '1px solid var(--border-color)',
          }}>
            <div>
              <div style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-primary)' }}>
                {setting.label}
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                {setting.description}
              </div>
            </div>
            <button
              onClick={() => updateSetting(setting.key, !settings[setting.key as keyof typeof settings])}
              style={{
                width: '40px',
                height: '22px',
                borderRadius: '11px',
                background: settings[setting.key as keyof typeof settings] ? '#10B981' : '#D1D5DB',
                border: 'none',
                cursor: 'pointer',
                position: 'relative',
                transition: 'background 0.3s',
              }}
            >
              <span style={{
                position: 'absolute',
                top: '2px',
                left: settings[setting.key as keyof typeof settings] ? '20px' : '2px',
                width: '18px',
                height: '18px',
                background: 'white',
                borderRadius: '50%',
                transition: 'left 0.3s',
                boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
              }} />
            </button>
          </div>
        ))}

        {/* Mission ID */}
        <div>
          <label style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>
            DEFAULT MISSION ID
          </label>
          <input
            type="text"
            value={settings.defaultMissionId}
            onChange={e => updateSetting('defaultMissionId', e.target.value)}
            style={{
              width: '100%',
              padding: '8px 12px',
              border: '1px solid var(--border-color)',
              borderRadius: '6px',
              fontSize: '13px',
              background: 'var(--bg-white)',
              color: 'var(--text-primary)',
            }}
          />
        </div>
      </div>
    </div>
  );
};

export default SettingsPanel;