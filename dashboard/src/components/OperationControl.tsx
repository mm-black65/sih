import React from 'react';
import { playWarningAlert, playCriticalAlert } from '../services/alertSound';

const OperationControl: React.FC = () => {
  const [missionPaused, setMissionPaused] = React.useState(false);
  const [rthActive, setRthActive] = React.useState(false);
  const [emergencyStop, setEmergencyStop] = React.useState(false);
  const [showConfirmEmergency, setShowConfirmEmergency] = React.useState(false);
  const [showConfirmRTH, setShowConfirmRTH] = React.useState(false);

  const handlePauseMission = () => {
    setMissionPaused(!missionPaused);
    if (!missionPaused) {
      playWarningAlert();
    }
  };

  const handleRTH = () => {
    setShowConfirmRTH(true);
  };

  const confirmRTH = () => {
    setRthActive(true);
    setShowConfirmRTH(false);
    playWarningAlert();
    // Simulate RTH completion after 5 seconds
    setTimeout(() => {
      setRthActive(false);
    }, 5000);
  };

  const handleEmergencyStop = () => {
    setShowConfirmEmergency(true);
  };

  const confirmEmergencyStop = () => {
    setEmergencyStop(true);
    setMissionPaused(true);
    setShowConfirmEmergency(false);
    playCriticalAlert();
  };

  const resetEmergencyStop = () => {
    setEmergencyStop(false);
    setMissionPaused(false);
  };

  return (
    <div className="card" style={{ marginBottom: '16px' }}>
      <div className="card-header">
        <span className="card-title">OPERATION CONTROL</span>
        <span style={{
          padding: '3px 8px',
          background: '#DBEAFE',
          color: '#1E40AF',
          borderRadius: '4px',
          fontSize: '10px',
          fontWeight: 600,
        }}>
          SIMULATED BRIDGE
        </span>
      </div>

      <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '12px' }}>
        Operator Safety: Commands interface directly with the autonomous UAV & ASV vehicle fleet.
      </div>

      {/* Mission Controls */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '16px' }}>
        {/* Pause Mission */}
        <button
          onClick={handlePauseMission}
          style={{
            width: '100%',
            padding: '12px 16px',
            background: missionPaused ? '#10B981' : '#F59E0B',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            fontSize: '14px',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            transition: 'all 0.3s',
            letterSpacing: '0.5px',
          }}
        >
          {missionPaused ? '▶ RESUME MISSION' : '⏸ PAUSE MISSION'}
        </button>

        {/* Return Drone (RTH) */}
        <button
          onClick={handleRTH}
          disabled={rthActive}
          style={{
            width: '100%',
            padding: '12px 16px',
            background: rthActive ? '#6B7A8D' : '#3B82F6',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            fontSize: '14px',
            fontWeight: 700,
            cursor: rthActive ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            transition: 'all 0.3s',
            letterSpacing: '0.5px',
            opacity: rthActive ? 0.7 : 1,
          }}
        >
          {rthActive ? '🔄 RETURNING...' : '🏠 RETURN DRONE (RTH)'}
        </button>

        {/* Emergency Stop */}
        <button
          onClick={handleEmergencyStop}
          disabled={emergencyStop}
          style={{
            width: '100%',
            padding: '12px 16px',
            background: emergencyStop ? '#7F1D1D' : '#EF4444',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            fontSize: '14px',
            fontWeight: 700,
            cursor: emergencyStop ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            transition: 'all 0.3s',
            letterSpacing: '0.5px',
            boxShadow: emergencyStop ? 'none' : '0 4px 12px rgba(239,68,68,0.3)',
          }}
        >
          {emergencyStop ? '⚠️ EMERGENCY STOP ACTIVE' : '🛑 EMERGENCY STOP'}
        </button>

        {/* Reset after emergency stop */}
        {emergencyStop && (
          <button
            onClick={resetEmergencyStop}
            style={{
              width: '100%',
              padding: '10px',
              background: 'var(--bg-white)',
              color: '#EF4444',
              border: '2px solid #EF4444',
              borderRadius: '8px',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'all 0.3s',
            }}
          >
            RESET EMERGENCY STOP
          </button>
        )}
      </div>

      {/* Status Indicators */}
      <div style={{
        padding: '12px',
        background: 'var(--hover-bg)',
        borderRadius: '6px',
        fontSize: '12px',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
          <span style={{ color: 'var(--text-secondary)' }}>Mission Status:</span>
          <span style={{ 
            fontWeight: 600,
            color: emergencyStop ? '#EF4444' : missionPaused ? '#F59E0B' : '#10B981',
          }}>
            {emergencyStop ? 'EMERGENCY STOP' : missionPaused ? 'PAUSED' : 'ACTIVE'}
          </span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ color: 'var(--text-secondary)' }}>RTH Status:</span>
          <span style={{ 
            fontWeight: 600,
            color: rthActive ? '#3B82F6' : 'var(--text-secondary)',
          }}>
            {rthActive ? 'IN PROGRESS' : 'STANDBY'}
          </span>
        </div>
      </div>

      {/* RTH Confirmation Modal */}
      {showConfirmRTH && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          zIndex: 3000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <div style={{
            background: 'var(--bg-white)',
            borderRadius: '12px',
            padding: '24px',
            width: '90%',
            maxWidth: '400px',
          }}>
            <h3 style={{ margin: '0 0 12px 0', fontSize: '16px' }}>Confirm Return to Home</h3>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
              This will command the UAV to return to its home position. Continue?
            </p>
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
              <button className="btn" onClick={() => setShowConfirmRTH(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={confirmRTH}>Confirm RTH</button>
            </div>
          </div>
        </div>
      )}

      {/* Emergency Stop Confirmation Modal */}
      {showConfirmEmergency && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          zIndex: 3000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <div style={{
            background: 'var(--bg-white)',
            borderRadius: '12px',
            padding: '24px',
            width: '90%',
            maxWidth: '400px',
            border: '3px solid #EF4444',
          }}>
            <h3 style={{ margin: '0 0 12px 0', fontSize: '16px', color: '#EF4444' }}>
              ⚠️ Confirm Emergency Stop
            </h3>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
              This will immediately stop all UAV and ASV operations. This action requires manual reset.
            </p>
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
              <button className="btn" onClick={() => setShowConfirmEmergency(false)}>Cancel</button>
              <button 
                className="btn btn-danger" 
                onClick={confirmEmergencyStop}
                style={{ background: '#EF4444', color: 'white', borderColor: '#EF4444' }}
              >
                STOP ALL
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OperationControl;