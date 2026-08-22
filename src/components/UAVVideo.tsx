import React from 'react';
import { useApp } from '../state/AppContext';

const UAVVideo: React.FC = () => {
  const { state, setVideoMode } = useApp();
  const [isPlaying, setIsPlaying] = React.useState(true);
  const [isFullscreen, setIsFullscreen] = React.useState(false);
  const [zoom, setZoom] = React.useState(1);
  const [offsetX, setOffsetX] = React.useState(0);
  const [offsetY, setOffsetY] = React.useState(0);
  const [isDragging, setIsDragging] = React.useState(false);
  const [dragStart, setDragStart] = React.useState({ x: 0, y: 0 });
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const animationRef = React.useRef<ReturnType<typeof setInterval> | null>(null);
  const latestPacket = state.telemetry[state.telemetry.length - 1];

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

  const drawFrame = React.useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.scale(zoom, zoom);
    ctx.translate(-canvas.width / 2 + offsetX / zoom, -canvas.height / 2 + offsetY / zoom);

    // Draw simulated flood area
    ctx.fillStyle = state.videoMode === 'THERMAL' ? '#8B0000' : '#4A90D9';
    ctx.globalAlpha = 0.4;
    ctx.fillRect(150, 100, 200, 180);
    ctx.globalAlpha = 1;

    // Draw zone grid
    ctx.strokeStyle = '#555';
    ctx.lineWidth = 1 / zoom;
    for (let i = 1; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo((canvas.width / 3) * i, 0);
      ctx.lineTo((canvas.width / 3) * i, canvas.height);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, (canvas.height / 3) * i);
      ctx.lineTo(canvas.width, (canvas.height / 3) * i);
      ctx.stroke();
    }

    // Draw people
    state.people.forEach(person => {
      const color = person.priority === 'HIGH' ? '#EF4444' : person.priority === 'MEDIUM' ? '#F59E0B' : '#10B981';
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(person.position.x, person.position.y, 12 / zoom, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.fillStyle = 'white';
      ctx.font = `bold ${10 / zoom}px Arial`;
      ctx.fillText(person.id, person.position.x - 20 / zoom, person.position.y - 15 / zoom);
      
      ctx.strokeStyle = color;
      ctx.lineWidth = 2 / zoom;
      ctx.strokeRect(person.position.x - 15 / zoom, person.position.y - 25 / zoom, 30 / zoom, 50 / zoom);
    });

    // Draw UAV position
    ctx.fillStyle = '#3B82F6';
    ctx.beginPath();
    ctx.arc(state.uav.position.x, state.uav.position.y, 8 / zoom, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'white';
    ctx.font = `bold ${8 / zoom}px Arial`;
    ctx.fillText('UAV', state.uav.position.x - 12 / zoom, state.uav.position.y - 12 / zoom);

    ctx.restore();
  }, [state, zoom, offsetX, offsetY]);

  React.useEffect(() => {
    if (isPlaying) {
      drawFrame();
      animationRef.current = setInterval(drawFrame, 1000);
    }
    return () => {
      if (animationRef.current) {
        clearInterval(animationRef.current);
        animationRef.current = null;
      }
    };
  }, [isPlaying, drawFrame]);

  const togglePlayPause = () => {
    setIsPlaying(prev => !prev);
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
    
    // ESC key handler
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

  return (
    <div className="card">
      <div className="card-header">
        <span className="card-title">LIVE UAV FEED</span>
        <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
          <select 
            className="dropdown" 
            value={state.videoMode}
            onChange={(e) => setVideoMode(e.target.value as any)}
            style={{ fontSize: '11px' }}
          >
            <option value="RGB">RGB</option>
            <option value="ANALYZED">ANALYZED</option>
            <option value="THERMAL">THERMAL</option>
          </select>
          
          <button className="btn" onClick={zoomOut} title="Zoom Out" style={{ fontSize: '14px', minWidth: '32px', padding: '4px 8px' }}>−</button>
          <span style={{ fontSize: '10px', color: 'var(--text-secondary)', minWidth: '35px', textAlign: 'center' }}>
            {Math.round(zoom * 100)}%
          </span>
          <button className="btn" onClick={zoomIn} title="Zoom In" style={{ fontSize: '14px', minWidth: '32px', padding: '4px 8px' }}>+</button>
          <button className="btn" onClick={resetZoom} style={{ fontSize: '10px', padding: '4px 8px' }}>Reset</button>
          
          <button 
            className="btn" 
            onClick={togglePlayPause} 
            title={isPlaying ? 'Pause' : 'Play'}
            style={{ fontSize: '14px', minWidth: '32px', padding: '4px 8px' }}
          >
            {isPlaying ? '⏸' : '▶'}
          </button>
          
          <button 
            className="btn" 
            onClick={toggleFullscreen} 
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            style={{ fontSize: '14px', minWidth: '32px', padding: '4px 8px' }}
          >
            {isFullscreen ? '🗗' : '⛶'}
          </button>
        </div>
      </div>
      
      <div 
        ref={containerRef}
        style={{ 
          position: 'relative', 
          background: '#000', 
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
        
        {/* Fullscreen Exit Button - Always visible in fullscreen */}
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
        
        {/* Zoom hint */}
        <div style={{
          position: 'absolute',
          top: isFullscreen ? '16px' : '8px',
          right: isFullscreen ? '70px' : '8px',
          fontSize: '9px',
          color: '#aaa',
          background: 'rgba(0,0,0,0.6)',
          padding: '2px 6px',
          borderRadius: '3px',
        }}>
          Scroll to zoom • Drag to pan {isFullscreen && '• ESC to exit'}
        </div>
        
        {/* Overlay info */}
        <div style={{
          position: 'absolute',
          bottom: '8px',
          left: '8px',
          right: '8px',
          display: 'flex',
          gap: '12px',
          fontSize: '11px',
          color: 'white',
          background: 'rgba(0,0,0,0.7)',
          padding: '4px 8px',
          borderRadius: '4px',
          flexWrap: 'wrap',
        }}>
          <span>FPS: 28</span>
          <span>FRAME: {latestPacket?.frame || 0}</span>
          <span>PEOPLE: {state.people.length}</span>
          <span>RISK: {latestPacket?.risk?.level || 'LOW'}</span>
          <span>ZONE: {state.uav.currentZone}</span>
          {!isPlaying && <span style={{ color: '#F59E0B', fontWeight: 600 }}>PAUSED</span>}
        </div>
      </div>
      
      <div style={{ marginTop: '8px', fontSize: '11px', color: 'var(--text-secondary)' }}>
        {state.videoMode === 'THERMAL' && 'Thermal-like visualization (simulated from RGB footage)'}
      </div>
    </div>
  );
};

export default UAVVideo;