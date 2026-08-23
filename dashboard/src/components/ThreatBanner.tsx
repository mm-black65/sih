import React from 'react';
import { useApp } from '../state/AppContext';
import { playCriticalAlert, playHighAlert } from '../services/alertSound';

const ThreatBanner: React.FC = () => {
  const { state, activeScenario } = useApp();
  const [isVisible, setIsVisible] = React.useState(false);
  const [soundPlayed, setSoundPlayed] = React.useState(false);

  const scenarioInfo = {
    NOMINAL: { label: 'Nominal', color: '#10B981', icon: '✅', dangerLevel: 'SAFE' },
    ROOF_REScue: { label: 'Roof Rescue', color: '#F97316', icon: '🏠', dangerLevel: 'HIGH' },
    RISING_WATER: { label: 'Rising Water', color: '#EF4444', icon: '🌊', dangerLevel: 'CRITICAL' },
    DEBRIS_HAZARD: { label: 'Debris Hazard', color: '#F97316', icon: '🪵', dangerLevel: 'HIGH' },
    MULTI_CASUALTY: { label: 'Multi-Casualty', color: '#EF4444', icon: '🚨', dangerLevel: 'CRITICAL' },
  }[activeScenario] || { label: 'Nominal', color: '#10B981', icon: '✅', dangerLevel: 'SAFE' };

  React.useEffect(() => {
    if (activeScenario !== 'NOMINAL') {
      setIsVisible(true);
      
      if (!soundPlayed) {
        if (scenarioInfo.dangerLevel === 'CRITICAL') {
          playCriticalAlert();
          // Repeat alert sound
          setTimeout(() => playCriticalAlert(), 3000);
        } else if (scenarioInfo.dangerLevel === 'HIGH') {
          playHighAlert();
          setTimeout(() => playHighAlert(), 3000);
        }
        setSoundPlayed(true);
      }
    } else {
      setIsVisible(false);
      setSoundPlayed(false);
    }
  }, [activeScenario]);

  if (!isVisible || activeScenario === 'NOMINAL') {
    return null;
  }

  const isCritical = scenarioInfo.dangerLevel === 'CRITICAL';

  return (
    <div style={{
      background: isCritical ? '#DC2626' : '#F97316',
      color: 'white',
      padding: '16px 24px',
      borderRadius: '8px',
      marginBottom: '16px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: '16px',
      flexWrap: 'wrap',
      boxShadow: isCritical 
        ? '0 8px 30px rgba(220, 38, 38, 0.4)' 
        : '0 8px 30px rgba(249, 115, 22, 0.4)',
      animation: 'threatPulse 2s infinite',
      border: isCritical ? '3px solid #991B1B' : '3px solid #C2410C',
    }}>
      {/* Left: Icon + Label */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <span style={{ 
          fontSize: '48px',
          animation: 'iconShake 0.5s infinite',
        }}>
          {scenarioInfo.icon}
        </span>
        <div>
          <div style={{
            fontSize: '28px',
            fontWeight: 900,
            letterSpacing: '2px',
            textTransform: 'uppercase',
            lineHeight: 1,
          }}>
            {scenarioInfo.dangerLevel} THREAT
          </div>
          <div style={{
            fontSize: '16px',
            fontWeight: 600,
            marginTop: '4px',
            opacity: 0.95,
          }}>
            {scenarioInfo.label} scenario active
          </div>
        </div>
      </div>

      {/* Right: Alert Info */}
      <div style={{
        background: 'rgba(0,0,0,0.25)',
        padding: '12px 20px',
        borderRadius: '6px',
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
      }}>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '12px', opacity: 0.85 }}>
            PERSONS AT RISK
          </div>
          <div style={{ fontSize: '24px', fontWeight: 800 }}>
            {state.people.filter(p => p.priority === 'HIGH').length}
          </div>
        </div>
        <div style={{
          width: '2px',
          height: '40px',
          background: 'rgba(255,255,255,0.3)',
        }} />
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '12px', opacity: 0.85 }}>
            FLOOD COVERAGE
          </div>
          <div style={{ fontSize: '24px', fontWeight: 800 }}>
            {state.flood.coverage.toFixed(1)}%
          </div>
        </div>
      </div>

      {/* Animations */}
      <style>{`
        @keyframes threatPulse {
          0%, 100% { 
            box-shadow: ${isCritical ? '0 8px 30px rgba(220, 38, 38, 0.4)' : '0 8px 30px rgba(249, 115, 22, 0.4)'};
          }
          50% { 
            box-shadow: ${isCritical ? '0 8px 50px rgba(220, 38, 38, 0.7)' : '0 8px 50px rgba(249, 115, 22, 0.7)'};
          }
        }
        @keyframes iconShake {
          0%, 100% { transform: rotate(0deg); }
          25% { transform: rotate(-10deg); }
          75% { transform: rotate(10deg); }
        }
      `}</style>
    </div>
  );
};

export default ThreatBanner;