import React from 'react';

interface LineChartProps {
  data: Array<{ time: string; value: number }>;
  title?: string;
  color?: string;
  height?: number;
}

const LineChart: React.FC<LineChartProps> = ({ data, title, color = '#3B82F6', height = 150 }) => {
  const maxValue = Math.max(...data.map(d => d.value), 1);
  const minValue = 0;
  const width = 300;
  const padding = 30;
  const chartHeight = height - padding * 2;
  const chartWidth = width - padding * 2;

  const points = data.map((d, i) => {
    const x = padding + (i / (data.length - 1)) * chartWidth;
    const y = padding + chartHeight - ((d.value - minValue) / (maxValue - minValue)) * chartHeight;
    return { x, y, ...d };
  });

  const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ');

  return (
    <div>
      {title && <div style={{ fontSize: '12px', fontWeight: 600, marginBottom: '8px' }}>{title}</div>}
      <svg width={width} height={height} style={{ maxWidth: '100%' }}>
        {/* Grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
          const y = padding + chartHeight * ratio;
          return (
            <line key={ratio} x1={padding} y1={y} x2={width - padding} y2={y} stroke="#E5E7EB" strokeWidth="1" />
          );
        })}
        
        {/* Area fill */}
        <path d={`${pathD} L${points[points.length - 1].x},${padding + chartHeight} L${points[0].x},${padding + chartHeight} Z`} fill={`${color}20`} />
        
        {/* Line */}
        <path d={pathD} fill="none" stroke={color} strokeWidth="2" />
        
        {/* Points */}
        {points.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r="3" fill={color} />
        ))}
        
        {/* Labels */}
        {points.filter((_, i) => i % Math.ceil(points.length / 5) === 0 || i === points.length - 1).map((p, i) => (
          <text key={i} x={p.x} y={height - 5} textAnchor="middle" fontSize="9" fill="#6B7A8D">
            {p.time}
          </text>
        ))}
      </svg>
    </div>
  );
};

export default LineChart;