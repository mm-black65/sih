import React from 'react';

interface BarChartProps {
  data: Array<{ name: string; value: number; color?: string }>;
  title?: string;
  height?: number;
}

const BarChart: React.FC<BarChartProps> = ({ data, title, height = 180 }) => {
  const maxValue = Math.max(...data.map(d => d.value), 1);
  const width = 350;
  const padding = 30;
  const chartHeight = height - padding * 2;
  const barWidth = (width - padding * 2) / data.length * 0.7;

  return (
    <div>
      {title && <div style={{ fontSize: '12px', fontWeight: 600, marginBottom: '8px' }}>{title}</div>}
      <svg width={width} height={height} style={{ maxWidth: '100%' }}>
        {data.map((d, i) => {
          const barHeight = (d.value / maxValue) * chartHeight;
          const x = padding + i * ((width - padding * 2) / data.length) + barWidth * 0.15;
          const y = padding + chartHeight - barHeight;
          
          return (
            <g key={i}>
              <rect
                x={x}
                y={y}
                width={barWidth}
                height={barHeight}
                fill={d.color || '#3B82F6'}
                rx="3"
              />
              <text
                x={x + barWidth / 2}
                y={padding + chartHeight + 15}
                textAnchor="middle"
                fontSize="10"
                fill="#6B7A8D"
              >
                {d.name}
              </text>
              <text
                x={x + barWidth / 2}
                y={y - 5}
                textAnchor="middle"
                fontSize="10"
                fontWeight="bold"
                fill="#2C3E50"
              >
                {d.value}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

export default BarChart;