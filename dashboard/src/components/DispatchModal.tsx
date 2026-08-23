import React from 'react';
import { playDispatchSuccess } from '../services/alertSound';

interface DispatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetType: 'PERSON' | 'ZONE';
  targetId: string;
  targetZone?: string;
}

const DispatchModal: React.FC<DispatchModalProps> = ({ isOpen, onClose, targetType, targetId, targetZone }) => {
  const [selectedVehicle, setSelectedVehicle] = React.useState<'UAV' | 'ASV' | 'BOTH'>('UAV');
  const [dispatchStatus, setDispatchStatus] = React.useState<'idle' | 'dispatching' | 'dispatched'>('idle');

  if (!isOpen) return null;

  const handleDispatch = () => {
    setDispatchStatus('dispatching');
    setTimeout(() => {
      setDispatchStatus('dispatched');
      playDispatchSuccess();
    }, 1500);
  };

  const handleClose = () => {
    setDispatchStatus('idle');
    onClose();
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0,0,0,0.5)',
      zIndex: 3000,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    }}>
      <div style={{
        background: 'var(--bg-white)',
        border: '1px solid var(--border-color)',
        borderRadius: '12px',
        padding: '24px',
        width: '90%',
        maxWidth: '420px',
        boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h3 style={{ margin: 0, fontSize: '16px', color: 'var(--text-primary)' }}>
            Dispatch Vehicle
          </h3>
          <button
            onClick={handleClose}
            style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: 'var(--text-secondary)' }}
          >
            ✕
          </button>
        </div>

        {dispatchStatus === 'dispatched' ? (
          <div style={{ textAlign: 'center', padding: '20px' }}>
            <div style={{ fontSize: '48px', marginBottom: '12px' }}>✅</div>
            <div style={{ fontSize: '16px', fontWeight: 700, color: '#10B981', marginBottom: '8px' }}>
              DISPATCHED
            </div>
            <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
              {selectedVehicle === 'BOTH' ? 'UAV and ASV' : selectedVehicle} dispatched to {targetType === 'PERSON' ? `Person ${targetId}` : `Zone ${targetId}`}
              {targetZone ? ` (${targetZone})` : ''}
            </div>
            <button className="btn btn-primary" onClick={handleClose}>
              Close
            </button>
          </div>
        ) : (
          <>
            {/* Target Info */}
            <div style={{
              padding: '12px',
              background: 'var(--hover-bg)',
              borderRadius: '6px',
              marginBottom: '16px',
            }}>
              <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                DISPATCH TARGET
              </div>
              <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>
                {targetType === 'PERSON' ? `Person ${targetId}` : `Zone ${targetId}`}
                {targetZone && <span style={{ color: 'var(--text-secondary)', fontWeight: 400 }}> — {targetZone}</span>}
              </div>
            </div>

            {/* Vehicle Selection */}
            <div style={{ marginBottom: '16px' }}>
              <label style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'block', marginBottom: '8px' }}>
                SELECT VEHICLE
              </label>
              <div style={{ display: 'flex', gap: '8px' }}>
                {(['UAV', 'ASV', 'BOTH'] as const).map(v => (
                  <button
                    key={v}
                    onClick={() => setSelectedVehicle(v)}
                    style={{
                      flex: 1,
                      padding: '10px',
                      border: selectedVehicle === v ? '2px solid var(--accent-blue)' : '1px solid var(--border-color)',
                      borderRadius: '6px',
                      background: selectedVehicle === v ? 'var(--hover-bg)' : 'transparent',
                      cursor: 'pointer',
                      fontSize: '13px',
                      fontWeight: selectedVehicle === v ? 700 : 400,
                      color: selectedVehicle === v ? 'var(--accent-blue)' : 'var(--text-primary)',
                      transition: 'all 0.2s',
                    }}
                  >
                    {v === 'UAV' ? '🛸 UAV' : v === 'ASV' ? '🚤 ASV' : '🛸+🚤 BOTH'}
                  </button>
                ))}
              </div>
            </div>

            {/* Action Buttons */}
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
              <button className="btn" onClick={handleClose}>
                Cancel
              </button>
              <button 
                className="btn btn-primary" 
                onClick={handleDispatch}
                disabled={dispatchStatus === 'dispatching'}
                style={{
                  background: '#3B82F6',
                  color: 'white',
                  borderColor: '#3B82F6',
                  minWidth: '120px',
                }}
              >
                {dispatchStatus === 'dispatching' ? '⏳ Dispatching...' : '🚀 Dispatch'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default DispatchModal;