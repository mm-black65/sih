import React from 'react';

interface DonutChartProps {
  data: Array<{ name: string; value: number; color: string }>;
  title?: string;
}

const DonutChart: React.FC<DonutChartProps> = ({ data, title }) => {
  const total = data.reduce((sum, d) => sum + d.value, 0) || 1;
  const radius = 60;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div style={{ textAlign: 'center' }}>
      {title && <div style={{ fontSize: '12px', fontWeight: 600, marginBottom: '8px' }}>{title}</div>}
      <svg width="150" height="150" viewBox="0 0 150 150">
        <circle cx="75" cy="75" r={radius} fill="none" stroke="#E5E7EB" strokeWidth="20" />
        {data.map((d, i) => {
          const segmentLength = (d.value / total) * circumference;
          const dashOffset = -offset;
          offset += segmentLength;
          
          return (
            <circle
              key={i}
              cx="75"
              cy="75"
              r={radius}
              fill="none"
              stroke={d.color}
              strokeWidth="20"
              strokeDasharray={`${segmentLength} ${circumference - segmentLength}`}
              strokeDashoffset={dashOffset}
              transform="rotate(-90 75 75)"
            />
          );
        })}
        <text x="75" y="75" textAnchor="middle" dominantBaseline="middle" fontSize="14" fontWeight="bold" fill="#2C3E50">
          {total}
        </text>
        <text x="75" y="90" textAnchor="middle" fontSize="10" fill="#6B7A8D">Total</text>
      </svg>
      <div style={{ marginTop: '8px' }}>
        {data.map((d, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', marginBottom: '4px', justifyContent: 'center' }}>
            <span style={{ width: '10px', height: '10px', background: d.color, borderRadius: '2px', display: 'inline-block' }} />
            <span>{d.name}: {d.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default DonutChart;