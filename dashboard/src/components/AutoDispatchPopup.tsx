import React from 'react';
import DispatchModal from './DispatchModal';
import { playCriticalAlert, playHighAlert } from '../services/alertSound';

interface AutoDispatchPopupProps {
  alert: {
    id: string;
    severity: 'CRITICAL' | 'HIGH' | 'WARNING' | 'INFO';
    message: string;
    time: string;
    relatedPersonId?: string;
    relatedZone?: string;
  };
  onClose: () => void;
  onDispatch: () => void;
}

const AutoDispatchPopup: React.FC<AutoDispatchPopupProps> = ({ alert, onClose, onDispatch }) => {
  const [showDispatchModal, setShowDispatchModal] = React.useState(false);
  const [isMinimized, setIsMinimized] = React.useState(false);

  // Play sound when popup appears
  React.useEffect(() => {
    if (alert.severity === 'CRITICAL') {
      playCriticalAlert();
    } else if (alert.severity === 'HIGH') {
      playHighAlert();
    }
  }, [alert.severity]);

  const severityColors = {
    CRITICAL: { bg: '#FEF2F2', border: '#EF4444', text: '#DC2626', icon: '🚨' },
    HIGH: { bg: '#FFF7ED', border: '#F97316', text: '#EA580C', icon: '⚠️' },
    WARNING: { bg: '#FFFBEB', border: '#F59E0B', text: '#D97706', icon: '⚠️' },
    INFO: { bg: '#EFF6FF', border: '#3B82F6', text: '#2563EB', icon: 'ℹ️' },
  };

  const colors = severityColors[alert.severity];

  const targetLabel = alert.relatedPersonId 
    ? `Person ${alert.relatedPersonId}` 
    : alert.relatedZone 
      ? `Zone ${alert.relatedZone}` 
      : 'Affected Area';

  const handleDispatchClick = () => {
    setShowDispatchModal(true);
  };

  const handleDispatchComplete = () => {
    setShowDispatchModal(false);
    onDispatch();
    onClose();
  };

  if (isMinimized) {
    return (
      <div
        onClick={() => setIsMinimized(false)}
        style={{
          position: 'fixed',
          bottom: '16px',
          right: '16px',
          background: colors.bg,
          border: `2px solid ${colors.border}`,
          borderRadius: '12px',
          padding: '12px 16px',
          cursor: 'pointer',
          zIndex: 2500,
          boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
        }}
      >
        <span style={{ fontSize: '20px' }}>{colors.icon}</span>
        <span style={{ fontSize: '12px', fontWeight: 700, color: colors.text }}>
          {alert.severity} ALERT
        </span>
      </div>
    );
  }

  return (
    <>
      {/* Popup Overlay */}
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0,0,0,0.3)',
        zIndex: 2400,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        animation: 'fadeIn 0.3s',
      }}>
        <div style={{
          background: 'var(--bg-white)',
          border: `3px solid ${colors.border}`,
          borderRadius: '16px',
          padding: '24px',
          width: '90%',
          maxWidth: '480px',
          boxShadow: '0 20px 40px rgba(0,0,0,0.25)',
          animation: 'slideUp 0.3s',
        }}>
          {/* Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span style={{ fontSize: '36px' }}>{colors.icon}</span>
              <div>
                <div style={{
                  fontSize: '14px',
                  fontWeight: 700,
                  color: colors.text,
                  letterSpacing: '1px',
                }}>
                  {alert.severity} ALERT
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                  {alert.time}
                </div>
              </div>
            </div>
            <button
              onClick={() => setIsMinimized(true)}
              style={{
                background: 'none',
                border: 'none',
                fontSize: '16px',
                cursor: 'pointer',
                color: 'var(--text-secondary)',
                padding: '4px',
              }}
              title="Minimize"
            >
              —
            </button>
          </div>

          {/* Alert Message */}
          <div style={{
            padding: '16px',
            background: colors.bg,
            borderRadius: '8px',
            marginBottom: '16px',
          }}>
            <div style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px' }}>
              {alert.message}
            </div>
            <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
              Location: <strong style={{ color: colors.text }}>{targetLabel}</strong>
            </div>
          </div>

          {/* Affected Area Info */}
          {alert.relatedZone && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px',
              background: 'var(--hover-bg)',
              borderRadius: '6px',
              marginBottom: '16px',
            }}>
              <span style={{ fontSize: '18px' }}>📍</span>
              <span style={{ fontSize: '13px', color: 'var(--text-primary)' }}>
                Affected Zone: <strong>{alert.relatedZone}</strong>
              </span>
            </div>
          )}

          {/* Action Buttons */}
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
            <button
              className="btn"
              onClick={onClose}
              style={{ padding: '10px 20px' }}
            >
              Dismiss
            </button>
            <button
              className="btn btn-primary"
              onClick={handleDispatchClick}
              style={{
                background: '#3B82F6',
                color: 'white',
                borderColor: '#3B82F6',
                padding: '10px 24px',
                fontSize: '14px',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              🚀 Dispatch to {alert.relatedZone || 'Area'}
            </button>
          </div>
        </div>
      </div>

      {/* Dispatch Modal */}
      {showDispatchModal && (
        <DispatchModal
          isOpen={showDispatchModal}
          onClose={() => setShowDispatchModal(false)}
          targetType={alert.relatedPersonId ? 'PERSON' : 'ZONE'}
          targetId={alert.relatedPersonId || alert.relatedZone || 'UNKNOWN'}
          targetZone={alert.relatedZone}
        />
      )}

      {/* Animations */}
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slideUp {
          from { transform: translateY(20px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
      `}</style>
    </>
  );
};

export default AutoDispatchPopup;