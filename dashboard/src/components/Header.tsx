import React from 'react';
import { useApp } from '../state/AppContext';
import ConnectDevice from './ConnectDevice';
import DrillScenarios from './DrillScenarios';
import ProfileModal from './ProfileModal';

interface HeaderProps {
  onMenuClick: () => void;
  userName?: string;
  onLogout?: () => void;
}

const Header: React.FC<HeaderProps> = ({ onMenuClick, userName, onLogout }) => {
  const { state, theme, setTheme, activeScenario, setScenario, userProfile } = useApp();
  const [currentTime, setCurrentTime] = React.useState(new Date());
  const [isHardwareMode, setIsHardwareMode] = React.useState(false);
  const [showProfile, setShowProfile] = React.useState(false);

  React.useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const toggleTheme = () => {
    setTheme(theme === 'light' ? 'cosmic' : 'light');
  };

  const toggleHardwareMode = () => {
    setIsHardwareMode(!isHardwareMode);
  };

  const scenarioInfo = {
    NOMINAL: { label: 'Nominal', color: '#10B981', icon: '✅', dangerLevel: 'SAFE' },
    ROOF_REScue: { label: 'Roof Rescue', color: '#F97316', icon: '🏠', dangerLevel: 'HIGH' },
    RISING_WATER: { label: 'Rising Water', color: '#EF4444', icon: '🌊', dangerLevel: 'CRITICAL' },
    DEBRIS_HAZARD: { label: 'Debris Hazard', color: '#F97316', icon: '🪵', dangerLevel: 'HIGH' },
    MULTI_CASUALTY: { label: 'Multi-Casualty', color: '#EF4444', icon: '🚨', dangerLevel: 'CRITICAL' },
  }[activeScenario] || { label: 'Nominal', color: '#10B981', icon: '✅', dangerLevel: 'SAFE' };

  const isCritical = scenarioInfo.dangerLevel === 'CRITICAL';
  const isHigh = scenarioInfo.dangerLevel === 'HIGH';

  return (
    <header style={{
      background: 'var(--bg-white)',
      border: '1px solid var(--border-color)',
      borderRadius: '8px',
      marginBottom: '16px',
      overflow: 'hidden',
      boxShadow: 'var(--shadow-sm)',
      borderTop: activeScenario !== 'NOMINAL' ? `4px solid ${scenarioInfo.color}` : undefined,
    }}>
      {/* Top Bar */}
      <div style={{
        padding: '10px 16px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '8px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button 
            onClick={onMenuClick}
            style={{
              background: 'var(--bg-white)',
              border: '1px solid var(--border-color)',
              borderRadius: '6px',
              fontSize: '18px',
              cursor: 'pointer',
              padding: '6px 10px',
              color: 'var(--text-primary)',
            }}
            title="Menu"
          >
            ☰
          </button>
          
          <div>
            <h1 style={{ fontSize: '16px', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
              Incident Status Dashboard
            </h1>
            <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '1px' }}>
              UAV–ASV S&R
            </div>
          </div>
        </div>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          {/* THREAT INDICATOR */}
          {activeScenario !== 'NOMINAL' && (
            <div style={{
              background: isCritical ? '#DC2626' : isHigh ? '#F97316' : '#10B981',
              color: 'white',
              padding: '8px 16px',
              borderRadius: '6px',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              boxShadow: isCritical 
                ? '0 4px 15px rgba(220, 38, 38, 0.5)' 
                : '0 4px 15px rgba(249, 115, 22, 0.5)',
            }}>
              <span style={{ fontSize: '24px' }}>{scenarioInfo.icon}</span>
              <div>
                <div style={{ fontSize: '18px', fontWeight: 900, letterSpacing: '1px', lineHeight: 1 }}>
                  {scenarioInfo.dangerLevel}
                </div>
                <div style={{ fontSize: '10px', opacity: 0.9, marginTop: '2px' }}>
                  {scenarioInfo.label}
                </div>
              </div>
            </div>
          )}
          
          {/* TIMESTAMP */}
          <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
            {currentTime.toLocaleString()}
          </span>
          
          {/* USER PROFILE BUTTON */}
          {userProfile && (
            <button
              onClick={() => setShowProfile(true)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '6px 10px',
                background: 'var(--hover-bg)',
                borderRadius: '8px',
                cursor: 'pointer',
                border: '1px solid var(--border-color)',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => {
                (e.target as HTMLButtonElement).style.background = 'var(--border-color)';
              }}
              onMouseLeave={(e) => {
                (e.target as HTMLButtonElement).style.background = 'var(--hover-bg)';
              }}
              title="View Profile"
            >
              <span style={{
                width: '28px',
                height: '28px',
                borderRadius: '50%',
                background: userProfile.avatarColor,
                color: 'white',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '12px',
                fontWeight: 700,
                flexShrink: 0,
              }}>
                {userProfile.name.charAt(0)}
              </span>
              <div style={{ textAlign: 'left' }}>
                <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {userProfile.name}
                </div>
                <div style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>
                  {userProfile.role}
                </div>
              </div>
            </button>
          )}
          
          {/* LOGOUT BUTTON */}
          {onLogout && (
            <button
              onClick={onLogout}
              style={{
                background: 'var(--bg-white)',
                border: '1px solid var(--border-color)',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '16px',
                padding: '6px 10px',
                color: 'var(--text-secondary)',
              }}
              title="Sign Out"
            >
              🚪
            </button>
          )}
          
          {/* THEME TOGGLE */}
          <button className="theme-toggle" onClick={toggleTheme}>
            {theme === 'light' ? '🌙' : '☀️'} {theme === 'light' ? 'Cosmic' : 'Light'}
          </button>
        </div>
      </div>
      
      {/* Bottom Bar */}
      <div style={{
        padding: '8px 16px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '8px',
        background: 'var(--hover-bg)',
        borderTop: '1px solid var(--border-color)',
      }}>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
          <span style={{
            padding: '3px 10px',
            background: '#FEF3C7',
            color: '#92400E',
            borderRadius: '4px',
            fontSize: '10px',
            fontWeight: 700,
            letterSpacing: '0.5px',
          }}>
            EOC LEVEL 1
          </span>
          
          <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
            Sector A1–C3 Grid Zone
          </span>
          
          <span style={{ color: 'var(--border-color)', fontSize: '11px' }}>•</span>
          
          <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
            Autonomous UAV Flight & Lifebuoy ASV
          </span>
        </div>
        
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
          <DrillScenarios activeScenario={activeScenario} onScenarioChange={setScenario} />
          
          <div style={{ display: 'flex', border: '1px solid var(--border-color)', borderRadius: '4px', overflow: 'hidden' }}>
            <button
              onClick={() => setIsHardwareMode(false)}
              style={{
                padding: '4px 10px',
                fontSize: '10px',
                fontWeight: 600,
                cursor: 'pointer',
                border: 'none',
                background: !isHardwareMode ? 'var(--accent-blue)' : 'transparent',
                color: !isHardwareMode ? 'white' : 'var(--text-secondary)',
              }}
            >
              Simulated
            </button>
            <button
              onClick={() => setIsHardwareMode(true)}
              style={{
                padding: '4px 10px',
                fontSize: '10px',
                fontWeight: 600,
                cursor: 'pointer',
                border: 'none',
                background: isHardwareMode ? 'var(--accent-blue)' : 'transparent',
                color: isHardwareMode ? 'white' : 'var(--text-secondary)',
              }}
            >
              Hardware
            </button>
          </div>
          
          <ConnectDevice />
        </div>
      </div>

      {/* Profile Modal */}
      {showProfile && <ProfileModal onClose={() => setShowProfile(false)} />}
    </header>
  );
};

export default Header;