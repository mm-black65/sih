import React from 'react';
import { useApp } from '../state/AppContext';

const TacticalMap: React.FC = () => {
  const { state, selectPerson, selectZone } = useApp();
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = React.useState(1);
  const [offsetX, setOffsetX] = React.useState(0);
  const [offsetY, setOffsetY] = React.useState(0);
  const [isDragging, setIsDragging] = React.useState(false);
  const [dragStart, setDragStart] = React.useState({ x: 0, y: 0 });
  const [isFullscreen, setIsFullscreen] = React.useState(false);
  const [showGrid, setShowGrid] = React.useState(true);
  const [showLabels, setShowLabels] = React.useState(true);

  const zoomIn = () => setZoom(z => Math.min(3, z + 0.25));
  const zoomOut = () => setZoom(z => Math.max(0.5, z - 0.25));
  const resetZoom = () => { 
    setZoom(1); 
    setOffsetX(0); 
    setOffsetY(0); 
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX - offsetX, y: e.clientY - offsetY });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setOffsetX(e.clientX - dragStart.x);
    setOffsetY(e.clientY - dragStart.y);
  };

  const handleMouseUp = () => setIsDragging(false);

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    e.deltaY < 0 ? zoomIn() : zoomOut();
  };

  const toggleFullscreen = () => {
    const container = containerRef.current;
    if (!container) return;
    
    if (!isFullscreen) {
      container.requestFullscreen?.()?.catch(err => console.error('Fullscreen failed:', err));
    } else {
      document.exitFullscreen?.()?.catch(err => console.error('Exit fullscreen failed:', err));
    }
  };

  React.useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const drawMap = () => {
      const w = canvas.width;
      const h = canvas.height;
      
      ctx.clearRect(0, 0, w, h);
      
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.scale(zoom, zoom);
      ctx.translate(-w / 2 + offsetX / zoom, -h / 2 + offsetY / zoom);
      
      // Background - tactical style
      const gradient = ctx.createRadialGradient(w/2, h/2, 0, w/2, h/2, w/2);
      gradient.addColorStop(0, '#1a2a3a');
      gradient.addColorStop(1, '#0d1a2a');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, w, h);
      
      // Grid
      if (showGrid) {
        ctx.strokeStyle = 'rgba(50, 120, 200, 0.15)';
        ctx.lineWidth = 1 / zoom;
        const gridSize = 40;
        for (let x = 0; x <= w; x += gridSize) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, h);
          ctx.stroke();
        }
        for (let y = 0; y <= h; y += gridSize) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
          ctx.stroke();
        }
      }

      // Zone overlays with tactical colors
      const zones = [
        { x: 100, y: 80, w: 180, h: 140, label: 'ALPHA', color: 'rgba(0, 200, 255, 0.12)' },
        { x: 300, y: 80, w: 180, h: 140, label: 'BRAVO', color: 'rgba(255, 200, 0, 0.12)' },
        { x: 200, y: 240, w: 180, h: 140, label: 'CHARLIE', color: 'rgba(255, 50, 50, 0.12)' },
      ];

      zones.forEach(zone => {
        ctx.fillStyle = zone.color;
        ctx.fillRect(zone.x, zone.y, zone.w, zone.h);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.lineWidth = 1 / zoom;
        ctx.setLineDash([5 / zoom, 5 / zoom]);
        ctx.strokeRect(zone.x, zone.y, zone.w, zone.h);
        ctx.setLineDash([]);

        if (showLabels) {
          ctx.fillStyle = 'rgba(100, 200, 255, 0.6)';
          ctx.font = `bold ${14 / zoom}px monospace`;
          ctx.fillText(zone.label, zone.x + 10 / zoom, zone.y + 20 / zoom);
        }
      });

      // Flight path
      if (state.uav.flightPath.length > 1) {
        ctx.strokeStyle = '#00CCFF';
        ctx.lineWidth = 2 / zoom;
        ctx.setLineDash([6 / zoom, 4 / zoom]);
        ctx.shadowColor = '#00CCFF';
        ctx.shadowBlur = 10 / zoom;
        ctx.beginPath();
        state.uav.flightPath.forEach((p, i) => {
          if (i === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        });
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.setLineDash([]);
      }

      // People with enhanced visuals
      state.people.forEach(person => {
        const colors = {
          HIGH: { fill: '#FF3344', glow: 'rgba(255, 51, 68, 0.4)' },
          MEDIUM: { fill: '#FFAA00', glow: 'rgba(255, 170, 0, 0.4)' },
          LOW: { fill: '#00FF88', glow: 'rgba(0, 255, 136, 0.4)' }
        };
        const color = colors[person.priority] || colors.LOW;
        const isSelected = state.selectedPersonId === person.id;
        const radius = isSelected ? 12 : 8;
        
        // Glow
        const gradient = ctx.createRadialGradient(
          person.position.x, person.position.y, 0,
          person.position.x, person.position.y, radius * 2.5 / zoom
        );
        gradient.addColorStop(0, color.glow);
        gradient.addColorStop(1, 'transparent');
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(person.position.x, person.position.y, radius * 2.5 / zoom, 0, Math.PI * 2);
        ctx.fill();

        // Person dot
        ctx.fillStyle = color.fill;
        ctx.shadowColor = color.fill;
        ctx.shadowBlur = 15 / zoom;
        ctx.beginPath();
        ctx.arc(person.position.x, person.position.y, radius / zoom, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Selection ring
        if (isSelected) {
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 2 / zoom;
          ctx.setLineDash([4 / zoom, 4 / zoom]);
          ctx.beginPath();
          ctx.arc(person.position.x, person.position.y, 18 / zoom, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          
          // ID label
          ctx.fillStyle = '#FFFFFF';
          ctx.font = `bold ${10 / zoom}px monospace`;
          ctx.fillText(person.id, person.position.x + 18 / zoom, person.position.y + 4 / zoom);
        }
      });

      // UAV with HUD style
      const uavPos = state.uav.position;
      ctx.shadowColor = '#00CCFF';
      ctx.shadowBlur = 20 / zoom;
      ctx.fillStyle = '#00CCFF';
      ctx.beginPath();
      ctx.arc(uavPos.x, uavPos.y, 10 / zoom, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      
      // UAV crosshair
      ctx.strokeStyle = 'rgba(0, 204, 255, 0.5)';
      ctx.lineWidth = 1 / zoom;
      const cr = 16 / zoom;
      ctx.beginPath();
      ctx.moveTo(uavPos.x - cr, uavPos.y);
      ctx.lineTo(uavPos.x + cr, uavPos.y);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(uavPos.x, uavPos.y - cr);
      ctx.lineTo(uavPos.x, uavPos.y + cr);
      ctx.stroke();
      
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `bold ${8 / zoom}px monospace`;
      ctx.fillText('UAV-1', uavPos.x - 16 / zoom, uavPos.y - 18 / zoom);

      // ASV
      ctx.shadowColor = '#00FF88';
      ctx.shadowBlur = 15 / zoom;
      ctx.fillStyle = '#00FF88';
      ctx.beginPath();
      ctx.arc(state.asv.position.x, state.asv.position.y, 8 / zoom, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `bold ${7 / zoom}px monospace`;
      ctx.fillText('ASV-1', state.asv.position.x - 14 / zoom, state.asv.position.y - 14 / zoom);

      ctx.restore();

      // HUD overlay - compass rose (always visible)
      ctx.fillStyle = 'rgba(0, 20, 40, 0.7)';
      ctx.fillRect(10, 10, 120, 80);
      ctx.strokeStyle = 'rgba(0, 200, 255, 0.3)';
      ctx.lineWidth = 1;
      ctx.strokeRect(10, 10, 120, 80);
      
      ctx.fillStyle = '#00CCFF';
      ctx.font = '10px monospace';
      ctx.fillText('▴ NORTH', 20, 30);
      ctx.fillStyle = '#88AACC';
      ctx.fillText('GRID: 32°N 45°E', 20, 50);
      ctx.fillText('SCALE: 1:25,000', 20, 70);
    };

    drawMap();
    const interval = setInterval(drawMap, 1000);
    return () => clearInterval(interval);
  }, [state, zoom, offsetX, offsetY, showGrid, showLabels]);

  return (
    <div className="card" style={{ background: 'linear-gradient(180deg, #0a1628 0%, #0d1f3c 100%)', border: '1px solid rgba(0, 200, 255, 0.2)' }}>
      <div className="card-header" style={{ borderBottom: '1px solid rgba(0, 200, 255, 0.15)' }}>
        <span className="card-title" style={{ color: '#00CCFF', fontFamily: 'monospace' }}>
          ◉ TACTICAL MAP
        </span>
        <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
          <button className="btn" onClick={zoomOut} style={{ minWidth: '28px', padding: '2px 6px', background: 'rgba(0,200,255,0.1)', color: '#00CCFF' }}>−</button>
          <span style={{ fontSize: '10px', color: '#88AACC', minWidth: '35px', textAlign: 'center' }}>
            {Math.round(zoom * 100)}%
          </span>
          <button className="btn" onClick={zoomIn} style={{ minWidth: '28px', padding: '2px 6px', background: 'rgba(0,200,255,0.1)', color: '#00CCFF' }}>+</button>
          <button className="btn" onClick={resetZoom} style={{ fontSize: '9px', padding: '2px 6px', background: 'rgba(0,200,255,0.1)', color: '#00CCFF' }}>⟲</button>
          <button 
            className="btn" 
            onClick={toggleFullscreen} 
            style={{ fontSize: '12px', minWidth: '28px', padding: '2px 6px', background: 'rgba(0,200,255,0.1)', color: '#00CCFF' }}
          >
            {isFullscreen ? '⛶' : '⛶'}
          </button>
        </div>
      </div>
      
      <div 
        ref={containerRef}
        style={{ 
          position: 'relative', 
          borderRadius: '4px', 
          overflow: 'hidden',
          ...(isFullscreen ? { 
            position: 'fixed', 
            top: 0, 
            left: 0, 
            width: '100vw', 
            height: '100vh', 
            zIndex: 9999,
            borderRadius: 0,
            background: '#0a1628',
          } : {})
        }}
      >
        <canvas 
          ref={canvasRef} 
          width={800} 
          height={500}
          style={{ 
            width: '100%', 
            height: isFullscreen ? '100vh' : 'auto', 
            display: 'block', 
            cursor: isDragging ? 'grabbing' : 'grab',
          }}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onWheel={handleWheel}
        />
        
        {isFullscreen && (
          <button
            onClick={toggleFullscreen}
            style={{
              position: 'absolute',
              top: '16px',
              right: '16px',
              background: 'rgba(255,0,0,0.8)',
              color: 'white',
              border: 'none',
              borderRadius: '50%',
              width: '36px',
              height: '36px',
              fontSize: '18px',
              cursor: 'pointer',
              zIndex: 10000,
            }}
          >
            ✕
          </button>
        )}
        
        <div style={{
          position: 'absolute',
          bottom: '8px',
          right: '8px',
          fontSize: '9px',
          color: 'rgba(136, 170, 204, 0.6)',
          fontFamily: 'monospace',
          background: 'rgba(0,0,0,0.6)',
          padding: '2px 8px',
          borderRadius: '2px',
          border: '1px solid rgba(0,200,255,0.1)',
        }}>
          <span style={{ color: '#00FF88' }}>●</span> ASV <span style={{ color: '#00CCFF', marginLeft: '8px' }}>●</span> UAV <span style={{ color: '#FF3344', marginLeft: '8px' }}>●</span> HIGH RISK
        </div>
      </div>
    </div>
  );
};

export default TacticalMap;