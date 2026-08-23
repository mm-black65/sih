import React from 'react';
import { useApp } from '../state/AppContext';
import DispatchModal from './DispatchModal';
import AutoDispatchPopup from './AutoDispatchPopup';
import { playCriticalAlert, playHighAlert, playWarningAlert, playInfoAlert } from '../services/alertSound';

const AlertCenter: React.FC = () => {
  const { state, acknowledgeAlert } = useApp();
  const [filter, setFilter] = React.useState('All');
  const [dispatchTarget, setDispatchTarget] = React.useState<{ type: 'PERSON' | 'ZONE'; id: string; zone?: string } | null>(null);
  const [playedAlerts, setPlayedAlerts] = React.useState<Set<string>>(new Set());
  const [autoPopupAlert, setAutoPopupAlert] = React.useState<any | null>(null);
  
  const filteredAlerts = state.alerts.filter(a => {
    if (filter === 'All') return true;
    if (filter === 'Critical' && a.severity === 'CRITICAL') return true;
    if (filter === 'Warning' && (a.severity === 'WARNING' || a.severity === 'HIGH')) return true;
    if (filter === 'Info' && a.severity === 'INFO') return true;
    return false;
  });

  // Play sounds for new alerts and show auto popup for CRITICAL/HIGH
  React.useEffect(() => {
    const unplayedAlerts = state.alerts.filter(a => !playedAlerts.has(a.id) && !a.acknowledged);
    
    if (unplayedAlerts.length > 0) {
      unplayedAlerts.forEach(alert => {
        switch (alert.severity) {
          case 'CRITICAL':
            playCriticalAlert();
            // Show auto dispatch popup
            setAutoPopupAlert(alert);
            break;
          case 'HIGH':
            playHighAlert();
            // Show auto dispatch popup for HIGH too
            setAutoPopupAlert(alert);
            break;
          case 'WARNING':
            playWarningAlert();
            break;
          case 'INFO':
            playInfoAlert();
            break;
        }
      });
      
      setPlayedAlerts(prev => {
        const newSet = new Set(prev);
        unplayedAlerts.forEach(a => newSet.add(a.id));
        return newSet;
      });
    }
  }, [state.alerts, playedAlerts]);

  const handleDispatch = (alert: any) => {
    setDispatchTarget({
      type: alert.relatedPersonId ? 'PERSON' : 'ZONE',
      id: alert.relatedPersonId || alert.relatedZone || 'UNKNOWN',
      zone: alert.relatedZone,
    });
  };

  const handleAutoPopupClose = () => {
    setAutoPopupAlert(null);
  };

  const handleAutoPopupDispatch = () => {
    // Acknowledge the alert when dispatched
    if (autoPopupAlert) {
      acknowledgeAlert(autoPopupAlert.id);
    }
  };

  return (
    <div className="card" style={{ marginBottom: '16px' }}>
      <div className="card-header">
        <span className="card-title">ALERT CENTER</span>
        <select className="dropdown" value={filter} onChange={e => setFilter(e.target.value)}>
          <option>All</option>
          <option>Critical</option>
          <option>Warning</option>
          <option>Info</option>
        </select>
      </div>
      
      {filteredAlerts.filter(a => !a.acknowledged).map(alert => (
        <div key={alert.id} className={`alert-item alert-${alert.severity.toLowerCase()}`}>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 600, fontSize: '12px', color: alert.severity === 'CRITICAL' ? '#EF4444' : alert.severity === 'WARNING' || alert.severity === 'HIGH' ? '#F59E0B' : '#3B82F6' }}>
              {alert.severity}
            </div>
            <div style={{ fontSize: '13px' }}>{alert.message}</div>
            <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{alert.time}</div>
          </div>
          <div style={{ display: 'flex', gap: '4px', flexDirection: 'column' }}>
            <button 
              className="btn btn-primary" 
              style={{ fontSize: '10px', padding: '4px 8px', background: '#3B82F6', color: 'white', borderColor: '#3B82F6' }}
              onClick={() => handleDispatch(alert)}
            >
              Dispatch
            </button>
            <button 
              className="btn" 
              style={{ fontSize: '10px', padding: '4px 8px' }}
              onClick={() => acknowledgeAlert(alert.id)}
            >
              ACK
            </button>
          </div>
        </div>
      ))}
      
      {filteredAlerts.filter(a => !a.acknowledged).length === 0 && (
        <div style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '16px' }}>
          No active alerts
        </div>
      )}

      {/* Manual Dispatch Modal */}
      {dispatchTarget && (
        <DispatchModal
          isOpen={!!dispatchTarget}
          onClose={() => setDispatchTarget(null)}
          targetType={dispatchTarget.type}
          targetId={dispatchTarget.id}
          targetZone={dispatchTarget.zone}
        />
      )}

      {/* Auto Dispatch Popup for CRITICAL/HIGH alerts */}
      {autoPopupAlert && !autoPopupAlert.acknowledged && (
        <AutoDispatchPopup
          alert={autoPopupAlert}
          onClose={handleAutoPopupClose}
          onDispatch={handleAutoPopupDispatch}
        />
      )}
    </div>
  );
};

export default AlertCenter;