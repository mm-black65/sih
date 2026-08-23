import React from 'react';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const [activeSection, setActiveSection] = React.useState('dashboard');

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: '📊' },
    { id: 'mission', label: 'Mission Control', icon: '🎯' },
    { id: 'analytics', label: 'Analytics', icon: '📈' },
    { id: 'alerts', label: 'Alerts', icon: '🔔' },
    { id: 'telemetry', label: 'Telemetry', icon: '📡' },
    { id: 'settings', label: 'Settings', icon: '⚙️' },
    { id: 'logs', label: 'System Logs', icon: '📋' },
    { id: 'devices', label: 'Devices', icon: '🔌' },
  ];

  return (
    <>
      {/* Overlay */}
      {isOpen && (
        <div
          onClick={onClose}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,0.3)',
            zIndex: 999,
          }}
        />
      )}
      
      {/* Sidebar */}
      <div style={{
        position: 'fixed',
        top: 0,
        left: isOpen ? 0 : '-280px',
        width: '260px',
        height: '100vh',
        background: 'var(--bg-white)',
        borderRight: '1px solid var(--border-color)',
        zIndex: 1000,
        transition: 'left 0.3s ease',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: isOpen ? '2px 0 8px rgba(0,0,0,0.1)' : 'none',
      }}>
        {/* Sidebar Header */}
        <div style={{
          padding: '16px',
          borderBottom: '1px solid var(--border-color)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}>
          <div>
            <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>
              GROUND STATION
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
              UAV-ASV S&R System
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              fontSize: '20px',
              cursor: 'pointer',
              color: 'var(--text-secondary)',
              padding: '4px',
            }}
          >
            ✕
          </button>
        </div>

        {/* Menu Items */}
        <nav style={{ flex: 1, overflowY: 'auto', padding: '8px' }}>
          {menuItems.map(item => (
            <button
              key={item.id}
              onClick={() => setActiveSection(item.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                width: '100%',
                padding: '10px 12px',
                background: activeSection === item.id ? 'var(--hover-bg)' : 'transparent',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '13px',
                color: activeSection === item.id ? 'var(--accent-blue)' : 'var(--text-primary)',
                fontWeight: activeSection === item.id ? 600 : 400,
                marginBottom: '2px',
                transition: 'all 0.2s',
                textAlign: 'left',
              }}
              onMouseEnter={(e) => {
                if (activeSection !== item.id) {
                  (e.target as HTMLButtonElement).style.background = 'var(--hover-bg)';
                }
              }}
              onMouseLeave={(e) => {
                if (activeSection !== item.id) {
                  (e.target as HTMLButtonElement).style.background = 'transparent';
                }
              }}
            >
              <span style={{ fontSize: '16px' }}>{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        {/* Sidebar Footer */}
        <div style={{
          padding: '12px',
          borderTop: '1px solid var(--border-color)',
          fontSize: '11px',
          color: 'var(--text-secondary)',
        }}>
          <div>Version: 1.0.0</div>
          <div>Status: <span style={{ color: '#10B981' }}>● Operational</span></div>
        </div>
      </div>
    </>
  );
};

export default Sidebar;