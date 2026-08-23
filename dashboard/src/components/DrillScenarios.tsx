import React from 'react';
import { DrillScenarioType } from '../types';

interface DrillScenariosProps {
  activeScenario: DrillScenarioType;
  onScenarioChange: (scenario: DrillScenarioType) => void;
}

const DrillScenarios: React.FC<DrillScenariosProps> = ({ activeScenario, onScenarioChange }) => {
  const [isOpen, setIsOpen] = React.useState(false);
  const dropdownRef = React.useRef<HTMLDivElement>(null);

  const scenarios = [
    { id: 'NOMINAL' as const, label: 'Reset to Nominal', description: 'Clear conditions, low flood', dangerLevel: 'LOW', icon: '✅' },
    { id: 'ROOF_REScue' as const, label: 'Roof Rescue', description: 'Persons stranded on rooftops', dangerLevel: 'HIGH', icon: '🏠' },
    { id: 'RISING_WATER' as const, label: 'Rising Water', description: 'Rapid water level increase', dangerLevel: 'CRITICAL', icon: '🌊' },
    { id: 'DEBRIS_HAZARD' as const, label: 'Flood Debris Hazard', description: 'Heavy debris blocking routes', dangerLevel: 'HIGH', icon: '🪵' },
    { id: 'MULTI_CASUALTY' as const, label: 'Multi-Casualty', description: 'Multiple high priority persons', dangerLevel: 'CRITICAL', icon: '🚨' },
  ];

  const dangerColors = {
    LOW: '#10B981',
    MEDIUM: '#F59E0B',
    HIGH: '#F97316',
    CRITICAL: '#EF4444',
  };

  const activeScenarioData = scenarios.find(s => s.id === activeScenario);

  // Close dropdown when clicking outside
  React.useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div ref={dropdownRef} style={{ position: 'relative', display: 'inline-block' }}>
      <button
        className="btn"
        onClick={() => setIsOpen(!isOpen)}
        style={{ 
          fontSize: '11px', 
          display: 'flex', 
          alignItems: 'center', 
          gap: '6px',
          background: activeScenario !== 'NOMINAL' ? 'var(--hover-bg)' : undefined,
          border: activeScenario !== 'NOMINAL' ? '1px solid var(--accent-blue)' : undefined,
        }}
      >
        <span style={{ fontSize: '14px' }}>
          {activeScenarioData?.icon || '🎯'}
        </span>
        Drill Scenarios
        <span style={{ fontSize: '10px' }}>{isOpen ? '▲' : '▼'}</span>
      </button>

      {isOpen && (
        <div style={{
          position: 'fixed',
          top: 'auto',
          right: '16px',
          marginTop: '4px',
          background: 'var(--bg-white)',
          border: '1px solid var(--border-color)',
          borderRadius: '8px',
          boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
          zIndex: 5000,
          minWidth: '280px',
          padding: '8px',
          maxHeight: '400px',
          overflowY: 'auto',
        }}>
          {scenarios.map(scenario => (
            <button
              key={scenario.id}
              onClick={() => {
                onScenarioChange(scenario.id);
                setIsOpen(false);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                width: '100%',
                padding: '10px 12px',
                background: activeScenario === scenario.id ? 'var(--hover-bg)' : 'transparent',
                border: activeScenario === scenario.id ? '1px solid var(--accent-blue)' : '1px solid transparent',
                borderRadius: '6px',
                cursor: 'pointer',
                marginBottom: '4px',
                textAlign: 'left',
                transition: 'all 0.2s',
              }}
            >
              <span style={{ fontSize: '18px' }}>{scenario.icon}</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {scenario.label}
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                  {scenario.description}
                </div>
              </div>
              <span style={{
                padding: '2px 8px',
                background: dangerColors[scenario.dangerLevel],
                color: 'white',
                borderRadius: '4px',
                fontSize: '9px',
                fontWeight: 700,
                letterSpacing: '0.5px',
              }}>
                {scenario.dangerLevel}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default DrillScenarios;