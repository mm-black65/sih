import React from 'react';
import { useApp } from '../state/AppContext';

const MiniMap: React.FC = () => {
  const { state } = useApp();
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const drawMiniMap = () => {
      const w = canvas.width;
      const h = canvas.height;
      
      ctx.clearRect(0, 0, w, h);
      
      // Background
      ctx.fillStyle = '#0d1a2a';
      ctx.fillRect(0, 0, w, h);
      
      // Border with glow
      ctx.shadowColor = 'rgba(0, 200, 255, 0.3)';
      ctx.shadowBlur = 10;
      ctx.strokeStyle = 'rgba(0, 200, 255, 0.2)';
      ctx.lineWidth = 1;
      ctx.strokeRect(0, 0, w, h);
      ctx.shadowBlur = 0;

      // Grid (simplified)
      ctx.strokeStyle = 'rgba(50, 120, 200, 0.08)';
      ctx.lineWidth = 0.5;
      for (let i = 0; i < w; i += 30) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, h);
        ctx.stroke();
      }
      for (let i = 0; i < h; i += 30) {
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(w, i);
        ctx.stroke();
      }

      // Zones (simplified)
      const zones = [
        { x: 20, y: 15, w: 80, h: 60, label: 'A', color: 'rgba(0, 200, 255, 0.08)' },
        { x: 110, y: 15, w: 80, h: 60, label: 'B', color: 'rgba(255, 200, 0, 0.08)' },
        { x: 65, y: 85, w: 80, h: 60, label: 'C', color: 'rgba(255, 50, 50, 0.08)' },
      ];

      zones.forEach(zone => {
        ctx.fillStyle = zone.color;
        ctx.fillRect(zone.x, zone.y, zone.w, zone.h);
        ctx.strokeStyle = 'rgba(255,255,255,0.05)';
        ctx.lineWidth = 0.5;
        ctx.strokeRect(zone.x, zone.y, zone.w, zone.h);
        ctx.fillStyle = 'rgba(100, 200, 255, 0.3)';
        ctx.font = '6px monospace';
        ctx.fillText(zone.label, zone.x + 4, zone.y + 10);
      });

      // Scale down positions for mini map
      const scale = 0.15;
      const offsetX = 40;
      const offsetY = 30;

      // People
      state.people.forEach(person => {
        const colors = {
          HIGH: '#FF3344',
          MEDIUM: '#FFAA00',
          LOW: '#00FF88'
        };
        const color = colors[person.priority] || colors.LOW;
        ctx.fillStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = 5;
        ctx.beginPath();
        ctx.arc(
          person.position.x * scale + offsetX, 
          person.position.y * scale + offsetY, 
          2.5, 0, Math.PI * 2
        );
        ctx.fill();
        ctx.shadowBlur = 0;
      });

      // UAV
      ctx.fillStyle = '#00CCFF';
      ctx.shadowColor = '#00CCFF';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(
        state.uav.position.x * scale + offsetX,
        state.uav.position.y * scale + offsetY,
        4, 0, Math.PI * 2
      );
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(0, 204, 255, 0.5)';
      ctx.font = '5px monospace';
      ctx.fillText('UAV', 
        state.uav.position.x * scale + offsetX - 8,
        state.uav.position.y * scale + offsetY - 6
      );

      // ASV
      ctx.fillStyle = '#00FF88';
      ctx.shadowColor = '#00FF88';
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.arc(
        state.asv.position.x * scale + offsetX,
        state.asv.position.y * scale + offsetY,
        3, 0, Math.PI * 2
      );
      ctx.fill();
      ctx.shadowBlur = 0;

      // Legend
      ctx.fillStyle = 'rgba(0, 10, 20, 0.8)';
      ctx.fillRect(4, h - 28, 115, 24);
      ctx.strokeStyle = 'rgba(0, 200, 255, 0.1)';
      ctx.lineWidth = 0.5;
      ctx.strokeRect(4, h - 28, 115, 24);
      
      ctx.fillStyle = '#00FF88';
      ctx.font = '5px monospace';
      ctx.fillText('● ASV', 8, h - 12);
      ctx.fillStyle = '#00CCFF';
      ctx.fillText('● UAV', 48, h - 12);
      ctx.fillStyle = '#FF3344';
      ctx.fillText('● HIGH', 88, h - 12);
    };

    drawMiniMap();
    const interval = setInterval(drawMiniMap, 1500);
    return () => clearInterval(interval);
  }, [state]);

  return (
    <div style={{
      background: 'linear-gradient(180deg, #0a1628 0%, #0d1f3c 100%)',
      border: '1px solid rgba(0, 200, 255, 0.15)',
      borderRadius: '6px',
      overflow: 'hidden',
      boxShadow: '0 0 30px rgba(0, 200, 255, 0.05)',
    }}>
      <div style={{
        padding: '6px 12px',
        borderBottom: '1px solid rgba(0, 200, 255, 0.1)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}>
        <span style={{ 
          color: '#00CCFF', 
          fontSize: '10px', 
          fontFamily: 'monospace',
          letterSpacing: '1px',
        }}>
          ◉ MINI MAP
        </span>
        <span style={{ 
          color: 'rgba(136, 170, 204, 0.5)', 
          fontSize: '7px', 
          fontFamily: 'monospace',
        }}>
          {state.people.length} TRACKED
        </span>
      </div>
      <canvas 
        ref={canvasRef} 
        width={200} 
        height={150}
        style={{ 
          width: '100%', 
          height: 'auto', 
          display: 'block',
        }}
      />
    </div>
  );
};

export default MiniMap;