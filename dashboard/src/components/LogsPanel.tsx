import React from 'react';

const LogsPanel: React.FC = () => {
  const [filter, setFilter] = React.useState('All');
  const [logs, setLogs] = React.useState([
    { time: '10:30:00', level: 'INFO', source: 'SYSTEM', message: 'Dashboard initialized' },
    { time: '10:30:05', level: 'INFO', source: 'UAV', message: 'UAV-001 connected' },
    { time: '10:30:10', level: 'INFO', source: 'ASV', message: 'ASV-001 connected' },
    { time: '10:31:15', level: 'WARNING', source: 'COMM', message: 'Packet latency increased to 250ms' },
    { time: '10:32:00', level: 'INFO', source: 'CV', message: 'Person P-001 detected in A1' },
    { time: '10:32:14', level: 'CRITICAL', source: 'CV', message: 'Person P-007 high priority in B2' },
    { time: '10:32:20', level: 'WARNING', source: 'FLOOD', message: 'Flood coverage increased to 67%' },
    { time: '10:32:25', level: 'INFO', source: 'COMM', message: 'Telemetry packet sent' },
  ]);

  const levelColors: Record<string, string> = {
    INFO: '#3B82F6',
    WARNING: '#F59E0B',
    CRITICAL: '#EF4444',
    ERROR: '#DC2626',
  };

  const filteredLogs = filter === 'All' ? logs : logs.filter(l => l.level === filter);

  return (
    <div className="card" style={{ marginBottom: '16px' }}>
      <div className="card-header">
        <span className="card-title">SYSTEM LOGS</span>
        <select className="dropdown" value={filter} onChange={e => setFilter(e.target.value)}>
          <option>All</option>
          <option>INFO</option>
          <option>WARNING</option>
          <option>CRITICAL</option>
          <option>ERROR</option>
        </select>
      </div>
      
      <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
        {filteredLogs.map((log, index) => (
          <div key={index} style={{
            display: 'flex',
            gap: '10px',
            padding: '8px 0',
            borderBottom: '1px solid var(--border-color)',
            fontSize: '11px',
          }}>
            <span style={{ color: 'var(--text-secondary)', minWidth: '70px' }}>{log.time}</span>
            <span style={{
              color: levelColors[log.level] || '#3B82F6',
              fontWeight: 700,
              minWidth: '60px',
            }}>
              {log.level}
            </span>
            <span style={{ color: 'var(--text-secondary)', minWidth: '60px' }}>{log.source}</span>
            <span style={{ color: 'var(--text-primary)' }}>{log.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default LogsPanel;