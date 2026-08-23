import React from 'react';
import { useApp } from '../state/AppContext';

const HUDMap: React.FC = () => {
  const { state } = useApp();
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const drawHUD = () => {
      const w = canvas.width;
      const h = canvas.height;
      
      ctx.clearRect(0, 0, w, h);
      
      // Dark background with subtle gradient
      const gradient = ctx.createRadialGradient(w/2, h/2, 0, w/2, h/2, w/2);
      gradient.addColorStop(0, '#0a2030');
      gradient.addColorStop(1, '#050d18');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, w, h);

      // Radar rings
      const centerX = w / 2;
      const centerY = h / 2 + 10;
      const maxRadius = Math.min(w, h) / 2 - 20;

      ctx.strokeStyle = 'rgba(0, 200, 255, 0.08)';
      ctx.lineWidth = 0.5;
      for (let r = maxRadius * 0.25; r <= maxRadius; r += maxRadius * 0.25) {
        ctx.beginPath();
        ctx.arc(centerX, centerY, r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Crosshair
      ctx.strokeStyle = 'rgba(0, 200, 255, 0.06)';
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(centerX - maxRadius, centerY);
      ctx.lineTo(centerX + maxRadius, centerY);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(centerX, centerY - maxRadius);
      ctx.lineTo(centerX, centerY + maxRadius);
      ctx.stroke();

      // Angle markers
      const angles = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];
      angles.forEach(deg => {
        const rad = (deg - 90) * Math.PI / 180;
        const r1 = maxRadius - 8;
        const r2 = maxRadius - 14;
        ctx.strokeStyle = 'rgba(0, 200, 255, 0.1)';
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.moveTo(centerX + Math.cos(rad) * r1, centerY + Math.sin(rad) * r1);
        ctx.lineTo(centerX + Math.cos(rad) * r2, centerY + Math.sin(rad) * r2);
        ctx.stroke();
        
        if (deg % 30 === 0) {
          ctx.fillStyle = 'rgba(0, 200, 255, 0.2)';
          ctx.font = '6px monospace';
          ctx.fillText(`${deg}°`, 
            centerX + Math.cos(rad) * (maxRadius + 4) - 6,
            centerY + Math.sin(rad) * (maxRadius + 4) + 2
          );
        }
      });

      // Direction indicator
      ctx.fillStyle = 'rgba(0, 200, 255, 0.3)';
      ctx.font = '8px monospace';
      ctx.fillText('N', centerX - 3, centerY - maxRadius + 10);
      ctx.fillText('S', centerX - 3, centerY + maxRadius - 2);
      ctx.fillText('E', centerX + maxRadius - 10, centerY + 3);
      ctx.fillText('W', centerX - maxRadius + 2, centerY + 3);

      // Scale down positions for radar display
      const scale = 0.35;
      const radarScale = maxRadius * 0.85;

      // People on radar
      state.people.slice(0, 15).forEach(person => {
        const dx = (person.position.x - state.uav.position.x) * scale;
        const dy = (person.position.y - state.uav.position.y) * scale;
        const dist = Math.sqrt(dx*dx + dy*dy);
        
        if (dist < radarScale) {
          const colors = {
            HIGH: '#FF3344',
            MEDIUM: '#FFAA00',
            LOW: '#00FF88'
          };
          const color = colors[person.priority] || colors.LOW;
          
          ctx.fillStyle = color;
          ctx.shadowColor = color;
          ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.arc(centerX + dx, centerY + dy, 2.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;

          // Blinking effect for high priority
          if (person.priority === 'HIGH' && Math.floor(Date.now() / 500) % 2 === 0) {
            ctx.strokeStyle = 'rgba(255, 51, 68, 0.3)';
            ctx.lineWidth = 0.5;
            ctx.beginPath();
            ctx.arc(centerX + dx, centerY + dy, 6, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      });

      // UAV position (center)
      ctx.fillStyle = '#00CCFF';
      ctx.shadowColor = '#00CCFF';
      ctx.shadowBlur = 15;
      ctx.beginPath();
      ctx.arc(centerX, centerY, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // UAV crosshair
      ctx.strokeStyle = 'rgba(0, 204, 255, 0.3)';
      ctx.lineWidth = 0.5;
      const cr = 6;
      ctx.beginPath();
      ctx.moveTo(centerX - cr, centerY);
      ctx.lineTo(centerX + cr, centerY);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(centerX, centerY - cr);
      ctx.lineTo(centerX, centerY + cr);
      ctx.stroke();

      // Detection range ring
      ctx.strokeStyle = 'rgba(0, 204, 255, 0.05)';
      ctx.lineWidth = 0.5;
      ctx.setLineDash([3, 6]);
      ctx.beginPath();
      ctx.arc(centerX, centerY, radarScale * 0.6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Scan line (animated)
      const scanAngle = (Date.now() / 8000) % (Math.PI * 2);
      ctx.strokeStyle = 'rgba(0, 204, 255, 0.03)';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(centerX, centerY, radarScale * 0.95, scanAngle - 0.3, scanAngle);
      ctx.stroke();

      // HUD info overlay
      ctx.fillStyle = 'rgba(0, 10, 20, 0.7)';
      ctx.fillRect(8, 8, 130, 60);
      ctx.strokeStyle = 'rgba(0, 200, 255, 0.08)';
      ctx.lineWidth = 0.5;
      ctx.strokeRect(8, 8, 130, 60);

      ctx.fillStyle = '#00CCFF';
      ctx.font = '7px monospace';
      ctx.fillText('RADAR MODE: ACTIVE', 14, 22);
      ctx.fillStyle = '#88AACC';
      ctx.fillText(`RANGE: ${Math.round(radarScale / scale)}m`, 14, 36);
      ctx.fillText(`TRACKING: ${state.people.length} TARGETS`, 14, 50);
      
      // Status indicator
      ctx.fillStyle = '#00FF88';
      ctx.font = '6px monospace';
      ctx.fillText('● ONLINE', 14, 64);

      // Bottom status
      ctx.fillStyle = 'rgba(0, 10, 20, 0.7)';
      ctx.fillRect(8, h - 20, 130, 14);
      
      const latest = state.telemetry[state.telemetry.length - 1];
      ctx.fillStyle = '#88AACC';
      ctx.font = '6px monospace';
      ctx.fillText(`FRM:${latest?.frame || 0} | Z:${state.uav.currentZone} | ALT:${Math.round(state.uav.altitude || 0)}m`, 14, h - 10);
    };

    drawHUD();
    const interval = setInterval(drawHUD, 200);
    return () => clearInterval(interval);
  }, [state]);

  return (
    <div style={{
      background: 'linear-gradient(180deg, #050d18 0%, #0a2030 100%)',
      border: '1px solid rgba(0, 200, 255, 0.12)',
      borderRadius: '6px',
      overflow: 'hidden',
      boxShadow: 'inset 0 0 60px rgba(0, 200, 255, 0.02), 0 0 30px rgba(0, 200, 255, 0.05)',
    }}>
      <div style={{
        padding: '4px 12px',
        borderBottom: '1px solid rgba(0, 200, 255, 0.06)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}>
        <span style={{ 
          color: '#00CCFF', 
          fontSize: '9px', 
          fontFamily: 'monospace',
          letterSpacing: '1px',
          opacity: 0.6,
        }}>
          ◉ RADAR VIEW
        </span>
        <span style={{ 
          color: '#00FF88', 
          fontSize: '6px', 
          fontFamily: 'monospace',
        }}>
          ● ACTIVE
        </span>
      </div>
      <canvas 
        ref={canvasRef} 
        width={320} 
        height={240}
        style={{ 
          width: '100%', 
          height: 'auto', 
          display: 'block',
        }}
      />
    </div>
  );
};

export default HUDMap;