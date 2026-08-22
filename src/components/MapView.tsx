import React from 'react';
import { useApp } from '../state/AppContext';

const MapView: React.FC = () => {
  const { state, selectPerson, selectZone } = useApp();
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = React.useState(1);
  const [offsetX, setOffsetX] = React.useState(0);
  const [offsetY, setOffsetY] = React.useState(0);
  const [isDragging, setIsDragging] = React.useState(false);
  const [dragStart, setDragStart] = React.useState({ x: 0, y: 0 });
  const [isFullscreen, setIsFullscreen] = React.useState(false);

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

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    if (e.deltaY < 0) {
      zoomIn();
    } else {
      zoomOut();
    }
  };

  const enterFullscreen = () => {
    const container = containerRef.current;
    if (!container) return;
    
    if (container.requestFullscreen) {
      container.requestFullscreen().catch(err => {
        console.error('Fullscreen failed:', err);
      });
    } else if ((container as any).webkitRequestFullscreen) {
      (container as any).webkitRequestFullscreen();
    }
    setIsFullscreen(true);
  };

  const exitFullscreen = () => {
    if (document.exitFullscreen) {
      document.exitFullscreen().catch(err => {
        console.error('Exit fullscreen failed:', err);
      });
    } else if ((document as any).webkitExitFullscreen) {
      (document as any).webkitExitFullscreen();
    }
    setIsFullscreen(false);
  };

  const toggleFullscreen = () => {
    if (isFullscreen) {
      exitFullscreen();
    } else {
      enterFullscreen();
    }
  };

  React.useEffect(() => {
    const handleFullscreenChange = () => {
      const isFs = !!document.fullscreenElement || !!(document as any).webkitFullscreenElement;
      setIsFullscreen(isFs);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen) {
        exitFullscreen();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isFullscreen]);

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
      
      ctx.fillStyle = '#E8F0E8';
      ctx.fillRect(0, 0, w, h);
      
      ctx.fillStyle = 'rgba(74, 144, 217, 0.35)';
      ctx.fillRect(150, 120, 250, 200);
      
      ctx.strokeStyle = '#C8C8C8';
      ctx.lineWidth = 1 / zoom;
      for (let i = 1; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo((w / 3) * i, 0);
        ctx.lineTo((w / 3) * i, h);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, (h / 3) * i);
        ctx.lineTo(w, (h / 3) * i);
        ctx.stroke();
      }
      
      ctx.fillStyle = '#888';
      ctx.font = `${10 / zoom}px Arial`;
      const zones = ['A1', 'A2', 'A3', 'B1', 'B2', 'B3', 'C1', 'C2', 'C3'];
      zones.forEach((z, i) => {
        const row = Math.floor(i / 3);
        const col = i % 3;
        ctx.fillText(z, col * (w / 3) + 8 / zoom, row * (h / 3) + 15 / zoom);
      });
      
      if (state.uav.flightPath.length > 1) {
        ctx.strokeStyle = '#3B82F6';
        ctx.lineWidth = 2 / zoom;
        ctx.setLineDash([4 / zoom, 4 / zoom]);
        ctx.beginPath();
        state.uav.flightPath.forEach((p, i) => {
          if (i === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        });
        ctx.stroke();
        ctx.setLineDash([]);
      }
      
      state.people.forEach(person => {
        const color = person.priority === 'HIGH' ? '#EF4444' : person.priority === 'MEDIUM' ? '#F59E0B' : '#10B981';
        const isSelected = state.selectedPersonId === person.id;
        
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(person.position.x, person.position.y, (isSelected ? 10 : 7) / zoom, 0, Math.PI * 2);
        ctx.fill();
        
        if (isSelected) {
          ctx.strokeStyle = '#2C3E50';
          ctx.lineWidth = 2 / zoom;
          ctx.beginPath();
          ctx.arc(person.position.x, person.position.y, 14 / zoom, 0, Math.PI * 2);
          ctx.stroke();
        }
      });
      
      ctx.fillStyle = '#3B82F6';
      ctx.beginPath();
      ctx.arc(state.uav.position.x, state.uav.position.y, 10 / zoom, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'white';
      ctx.font = `bold ${8 / zoom}px Arial`;
      ctx.fillText('UAV', state.uav.position.x - 12 / zoom, state.uav.position.y - 14 / zoom);
      
      ctx.fillStyle = '#10B981';
      ctx.beginPath();
      ctx.arc(state.asv.position.x, state.asv.position.y, 8 / zoom, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'white';
      ctx.font = `bold ${8 / zoom}px Arial`;
      ctx.fillText('ASV', state.asv.position.x - 12 / zoom, state.asv.position.y - 12 / zoom);
      
      ctx.restore();
    };

    drawMap();
    const interval = setInterval(drawMap, 1000);
    return () => clearInterval(interval);
  }, [state, zoom, offsetX, offsetY]);

  return (
    <div className="card">
      <div className="card-header">
        <span className="card-title">SITUATIONAL MAP</span>
        <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
          <button className="btn" onClick={zoomOut} title="Zoom Out" style={{ minWidth: '32px' }}>−</button>
          <span style={{ fontSize: '11px', color: 'var(--text-secondary)', minWidth: '40px', textAlign: 'center' }}>
            {Math.round(zoom * 100)}%
          </span>
          <button className="btn" onClick={zoomIn} title="Zoom In" style={{ minWidth: '32px' }}>+</button>
          <button className="btn" onClick={resetZoom} style={{ fontSize: '11px' }}>Reset</button>
          <button 
            className="btn" 
            onClick={toggleFullscreen} 
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            style={{ fontSize: '14px', minWidth: '32px', padding: '4px 8px' }}
          >
            {isFullscreen ? '🗗' : '⛶'}
          </button>
          <select className="dropdown" style={{ fontSize: '11px' }}>
            <option>Layers</option>
          </select>
        </div>
      </div>
      
      <div 
        ref={containerRef}
        style={{ 
          position: 'relative', 
          borderRadius: '6px', 
          overflow: 'hidden',
          ...(isFullscreen ? { 
            position: 'fixed', 
            top: 0, 
            left: 0, 
            width: '100vw', 
            height: '100vh', 
            zIndex: 9999,
            borderRadius: 0,
            background: 'var(--bg-white)',
          } : {})
        }}
      >
        <canvas 
          ref={canvasRef} 
          width={640} 
          height={360}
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
        
        {/* Fullscreen Exit Button */}
        {isFullscreen && (
          <button
            onClick={exitFullscreen}
            style={{
              position: 'absolute',
              top: '16px',
              right: '16px',
              background: 'rgba(0,0,0,0.75)',
              color: 'white',
              border: '2px solid rgba(255,255,255,0.5)',
              borderRadius: '50%',
              width: '44px',
              height: '44px',
              fontSize: '22px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 10000,
              transition: 'all 0.2s',
            }}
            onMouseEnter={(e) => {
              (e.target as HTMLButtonElement).style.background = 'rgba(239,68,68,0.9)';
            }}
            onMouseLeave={(e) => {
              (e.target as HTMLButtonElement).style.background = 'rgba(0,0,0,0.75)';
            }}
            title="Exit Fullscreen (ESC)"
          >
            ✕
          </button>
        )}
        
        {/* Zoom hint overlay */}
        <div style={{
          position: 'absolute',
          bottom: '8px',
          right: '8px',
          fontSize: '10px',
          color: '#888',
          background: 'rgba(255,255,255,0.8)',
          padding: '2px 6px',
          borderRadius: '3px',
        }}>
          Scroll to zoom • Drag to pan {isFullscreen && '• ESC to exit'}
        </div>
      </div>
      
      <div style={{ marginTop: '8px', display: 'flex', gap: '16px', fontSize: '11px', color: 'var(--text-secondary)' }}>
        <span>● UAV (Blue)</span>
        <span>● ASV (Green)</span>
        <span>● Person (Green/Amber/Red by priority)</span>
      </div>
    </div>
  );
};

export default MapView;