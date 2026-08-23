import React from 'react';

interface MetricCardProps {
  value: string | number;
  label: string;
  severity?: 'normal' | 'warning' | 'critical';
}

const MetricCard: React.FC<MetricCardProps> = ({ value, label, severity = 'normal' }) => {
  const colors = {
    normal: '#2C3E50',
    warning: '#F59E0B',
    critical: '#EF4444',
  };

  return (
    <div className="card" style={{ textAlign: 'center', padding: '16px 12px' }}>
      <div className="metric-value" style={{ color: colors[severity], fontSize: '24px' }}>
        {value}
      </div>
      <div className="metric-label" style={{ marginTop: '4px' }}>
        {label}
      </div>
    </div>
  );
};

export default MetricCard;