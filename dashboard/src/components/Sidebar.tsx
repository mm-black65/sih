import React from 'react';
import { useApp, NavigationSection } from '../state/AppContext';
import MiniMap from './MiniMap';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const { currentSection, setCurrentSection } = useApp();

  const menuItems: Array<{ id: NavigationSection; label: string; icon: string; description: string }> = [
    { id: 'dashboard', label: 'Dashboard', icon: '📊', description: 'Main overview' },
    { id: 'mission', label: 'Mission Control', icon: '🎯', description: 'UAV/ASV controls' },
    { id: 'analytics', label: 'Analytics', icon: '📈', description: 'Charts and trends' },
    { id: 'alerts', label: 'Alerts', icon: '🔔', description: 'Alert center' },
    { id: 'telemetry', label: 'Telemetry', icon: '📡', description: 'Raw data packets' },
    { id: 'settings', label: 'Settings', icon: '⚙️', description: 'System configuration' },
    { id: 'logs', label: 'System Logs', icon: '📋', description: 'Activity history' },
    { id: 'devices', label: 'Devices', icon: '🔌', description: 'Connected hardware' },
    { id: 'ai-analysis', label: 'AI Analysis', icon: '🤖', description: 'AI-powered insights' },
  ];

  const handleNavigate = (section: NavigationSection) => {
    setCurrentSection(section);
    onClose();
  };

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
        left: isOpen ? 0 : '-300px',
        width: '280px',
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
<div style={{ padding: '8px', borderBottom: '1px solid var(--border-color)' }}>
  <MiniMap />
</div>
        {/* Menu Items */}
        <nav style={{ flex: 1, overflowY: 'auto', padding: '8px' }}>
          
          {menuItems.map(item => (
            <button
              key={item.id}
              onClick={() => handleNavigate(item.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                width: '100%',
                padding: '10px 12px',
                background: currentSection === item.id ? 'var(--hover-bg)' : 'transparent',
                border: currentSection === item.id ? '1px solid var(--accent-blue)' : '1px solid transparent',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '13px',
                color: currentSection === item.id ? 'var(--accent-blue)' : 'var(--text-primary)',
                fontWeight: currentSection === item.id ? 600 : 400,
                marginBottom: '2px',
                transition: 'all 0.2s',
                textAlign: 'left',
              }}
              onMouseEnter={(e) => {
                if (currentSection !== item.id) {
                  (e.target as HTMLButtonElement).style.background = 'var(--hover-bg)';
                }
              }}
              onMouseLeave={(e) => {
                if (currentSection !== item.id) {
                  (e.target as HTMLButtonElement).style.background = 'transparent';
                }
              }}
            >
              <span style={{ fontSize: '18px', width: '24px', textAlign: 'center' }}>{item.icon}</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: '13px', fontWeight: currentSection === item.id ? 600 : 500 }}>
                  {item.label}
                </div>
                <div style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>
                  {item.description}
                </div>
              </div>
              {currentSection === item.id && (
                <span style={{ 
                  width: '6px', 
                  height: '6px', 
                  background: 'var(--accent-blue)', 
                  borderRadius: '50%',
                }} />
              )}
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
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
            <span>Version:</span>
            <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>1.0.0</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Status:</span>
            <span style={{ color: '#10B981', fontWeight: 600 }}>● Operational</span>
          </div>
        </div>
      </div>
    </>
  );
};

export default Sidebar;