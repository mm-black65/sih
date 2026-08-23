import React from 'react';
import { useApp } from '../state/AppContext';
import ConnectDevice from './ConnectDevice';
import DrillScenarios from './DrillScenarios';

interface HeaderProps {
  onMenuClick: () => void;
}

const Header: React.FC<HeaderProps> = ({ onMenuClick }) => {
  const { state, theme, setTheme, activeScenario, setScenario } = useApp();
  const [currentTime, setCurrentTime] = React.useState(new Date());
  const [isHardwareMode, setIsHardwareMode] = React.useState(false);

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

  // Get active scenario info for badge
  const scenarioInfo = {
    NOMINAL: { label: 'Nominal', color: '#10B981', icon: '✅' },
    ROOF_REScue: { label: 'Roof Rescue', color: '#F97316', icon: '🏠' },
    RISING_WATER: { label: 'Rising Water', color: '#EF4444', icon: '🌊' },
    DEBRIS_HAZARD: { label: 'Debris Hazard', color: '#F97316', icon: '🪵' },
    MULTI_CASUALTY: { label: 'Multi-Casualty', color: '#EF4444', icon: '🚨' },
  }[activeScenario] || { label: 'Nominal', color: '#10B981', icon: '✅' };

  return (
    <header style={{
      background: 'var(--bg-white)',
      border: '1px solid var(--border-color)',
      borderRadius: '8px',
      marginBottom: '16px',
      overflow: 'hidden',
      boxShadow: 'var(--shadow-sm)',
    }}>
      {/* ===== TOP BAR ===== */}
      <div style={{
        padding: '10px 16px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '8px',
      }}>
        {/* Left: Menu + Title */}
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
              transition: 'all 0.2s',
            }}
            onMouseEnter={(e) => {
              (e.target as HTMLButtonElement).style.background = 'var(--hover-bg)';
            }}
            onMouseLeave={(e) => {
              (e.target as HTMLButtonElement).style.background = 'var(--bg-white)';
            }}
            title="Menu"
          >
            ☰
          </button>
          
          <div>
            <h1 style={{ 
              fontSize: '16px', 
              fontWeight: 700, 
              margin: 0, 
              color: 'var(--text-primary)',
              letterSpacing: '0.2px',
            }}>
              Incident Status Dashboard
            </h1>
            <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '1px' }}>
              UAV–ASV S&R
            </div>
          </div>
        </div>
        
        {/* Right: Time + Theme Toggle */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <span style={{ 
            fontSize: '12px', 
            color: 'var(--text-secondary)',
            fontVariantNumeric: 'tabular-nums',
          }}>
            {currentTime.toLocaleString()}
          </span>
          
          <button 
            className="theme-toggle" 
            onClick={toggleTheme}
            title="Toggle theme"
          >
            {theme === 'light' ? '🌙' : '☀️'} {theme === 'light' ? 'Cosmic' : 'Light'}
          </button>
        </div>
      </div>
      
      {/* ===== BOTTOM BAR - STATUS INFO ===== */}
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
        {/* Left: Status badges */}
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
          {/* EOC Level */}
          <span style={{
            padding: '3px 10px',
            background: '#FEF3C7',
            color: '#92400E',
            borderRadius: '4px',
            fontSize: '10px',
            fontWeight: 700,
            letterSpacing: '0.5px',
            whiteSpace: 'nowrap',
          }}>
            EOC LEVEL 1
          </span>
          
          {/* Sector */}
          <span style={{ 
            fontSize: '11px', 
            color: 'var(--text-secondary)',
            whiteSpace: 'nowrap',
          }}>
            Sector A1–C3 Grid Zone
          </span>
          
          {/* Separator */}
          <span style={{ color: 'var(--border-color)', fontSize: '11px' }}>•</span>
          
          {/* Mission Type */}
          <span style={{ 
            fontSize: '11px', 
            color: 'var(--text-secondary)',
            whiteSpace: 'nowrap',
          }}>
            Autonomous UAV Flight & Lifebuoy ASV
          </span>
          
          {/* Active Scenario Badge */}
          {activeScenario !== 'NOMINAL' && (
            <span style={{
              padding: '3px 10px',
              background: scenarioInfo.color + '20',
              color: scenarioInfo.color,
              borderRadius: '4px',
              fontSize: '10px',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              border: `1px solid ${scenarioInfo.color}40`,
              whiteSpace: 'nowrap',
            }}>
              {scenarioInfo.icon} {scenarioInfo.label}
            </span>
          )}
        </div>
        
        {/* Right: Controls */}
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
          {/* Drill Scenarios */}
          <DrillScenarios 
            activeScenario={activeScenario} 
            onScenarioChange={setScenario} 
          />
          
          {/* Simulated/Hardware Toggle */}
          <div style={{ 
            display: 'flex', 
            border: '1px solid var(--border-color)', 
            borderRadius: '4px', 
            overflow: 'hidden',
          }}>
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
                transition: 'all 0.2s',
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
                transition: 'all 0.2s',
              }}
            >
              Hardware
            </button>
          </div>
          
          {/* Connect Device */}
          <ConnectDevice />
        </div>
      </div>
      
      {/* ===== ACTIVE SCENARIO WARNING BAR (only when scenario active) ===== */}
      {activeScenario !== 'NOMINAL' && (
        <div style={{
          padding: '6px 16px',
          background: scenarioInfo.color + '15',
          borderTop: `1px solid ${scenarioInfo.color}40`,
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          fontSize: '11px',
          color: scenarioInfo.color,
          fontWeight: 500,
        }}>
          <span style={{ fontSize: '14px' }}>{scenarioInfo.icon}</span>
          <span>
            <strong>{scenarioInfo.label}</strong> scenario active — 
            alerts and telemetry reflect simulated conditions
          </span>
        </div>
      )}
    </header>
  );
};

export default Header;
