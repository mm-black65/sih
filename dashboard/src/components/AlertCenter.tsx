import React from 'react';
import { useApp } from '../state/AppContext';

const AlertCenter: React.FC = () => {
  const { state, acknowledgeAlert } = useApp();
  const [filter, setFilter] = React.useState('All');
  
  const filteredAlerts = state.alerts.filter(a => {
    if (filter === 'All') return true;
    if (filter === 'Critical' && a.severity === 'CRITICAL') return true;
    if (filter === 'Warning' && (a.severity === 'WARNING' || a.severity === 'HIGH')) return true;
    if (filter === 'Info' && a.severity === 'INFO') return true;
    return false;
  });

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
            <div style={{ fontWeight: 600, fontSize: '12px', color: alert.severity === 'CRITICAL' ? '#EF4444' : alert.severity === 'WARNING' ? '#F59E0B' : '#3B82F6' }}>
              {alert.severity}
            </div>
            <div style={{ fontSize: '13px' }}>{alert.message}</div>
            <div style={{ fontSize: '11px', color: '#6B7A8D' }}>{alert.time}</div>
          </div>
          <button 
            className="btn" 
            style={{ fontSize: '11px', padding: '4px 8px' }}
            onClick={() => acknowledgeAlert(alert.id)}
          >
            ACK
          </button>
        </div>
      ))}
      
      {filteredAlerts.filter(a => !a.acknowledged).length === 0 && (
        <div style={{ textAlign: 'center', color: '#6B7A8D', padding: '16px' }}>
          No active alerts
        </div>
      )}
    </div>
  );
};

export default AlertCenter;