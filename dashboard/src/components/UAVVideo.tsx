import React, { useRef, useEffect, useState } from 'react';
import {
  Play, Pause, Maximize2, Volume2, VolumeX, Camera, Layers,
  Flame, Crosshair, Radio, Moon, ArrowUpRight
} from 'lucide-react';
import { MissionTelemetryPacket } from '../types/telemetry';
import { soundEffects } from '../services/soundEffects';

interface UAVVideoProps {
  packet: MissionTelemetryPacket;
  selectedPersonId?: string;
  onSelectPerson: (personId: string) => void;
  onSwapView?: () => void;
  rawVideoSrc?: string;
  analyzedVideoSrc?: string;
  thermalVideoSrc?: string;
}

export type VideoSensorMode = 'ANALYZED' | 'RAW' | 'THERMAL' | 'NVG';

export const UAVVideo: React.FC<UAVVideoProps> = ({
  packet,
  selectedPersonId,
  onSelectPerson,
  onSwapView,
  rawVideoSrc = 'http://localhost:8000/api/raw-videos/drone.mp4',
  analyzedVideoSrc = 'http://localhost:8000/api/videos/drone_analyzed.mp4',
  thermalVideoSrc = 'http://localhost:8000/api/videos/drone_thermal.mp4',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  
  const [isPlaying, setIsPlaying] = useState(true);
  const [viewMode, setViewMode] = useState<VideoSensorMode>('ANALYZED');
  const [isMuted, setIsMuted] = useState(true);
  const [fps, setFps] = useState(30);
  const [frameNumber, setFrameNumber] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [crosshairActive, setCrosshairActive] = useState(true);
  const [showSegmentation, setShowSegmentation] = useState(true);
  const [showRadar, setShowRadar] = useState(true);
  const [videoSrc, setVideoSrc] = useState(analyzedVideoSrc);

  // Update video source when mode changes
  useEffect(() => {
    switch (viewMode) {
      case 'THERMAL':
        setVideoSrc(thermalVideoSrc);
        break;
      case 'RAW':
        setVideoSrc(rawVideoSrc);
        break;
      case 'ANALYZED':
      case 'NVG':
      default:
        setVideoSrc(analyzedVideoSrc);
        break;
    }
    setFrameNumber(0);
  }, [viewMode, rawVideoSrc, analyzedVideoSrc, thermalVideoSrc]);

  // Video play/pause sync
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    
    if (isPlaying) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, [isPlaying, videoSrc]);

  // Sync frame number with video time
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    
    const handleTimeUpdate = () => {
      const currentFrame = Math.floor(video.currentTime * 30);
      setFrameNumber(currentFrame);
    };
    
    video.addEventListener('timeupdate', handleTimeUpdate);
    return () => video.removeEventListener('timeupdate', handleTimeUpdate);
  }, [videoSrc]);

  // HUD animation loop
  useEffect(() => {
    let animId: number;
    let lastTime = performance.now();
    let frameCount = 0;

    const render = (time: number) => {
      frameCount++;
      if (time - lastTime >= 1000) {
        setFps(frameCount);
        frameCount = 0;
        lastTime = time;
      }

      const canvas = canvasRef.current;
      if (!canvas) {
        animId = requestAnimationFrame(render);
        return;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        animId = requestAnimationFrame(render);
        return;
      }

      const width = canvas.width;
      const height = canvas.height;
      const t = time * 0.001;

      // Clear canvas - transparent
      ctx.clearRect(0, 0, width, height);

      // Skip overlays in RAW mode
      if (viewMode === 'RAW') {
        animId = requestAnimationFrame(render);
        return;
      }

      // Water segmentation overlay
      if (viewMode === 'ANALYZED' && showSegmentation) {
        ctx.save();
        ctx.fillStyle = 'rgba(6, 182, 212, 0.15)';
        ctx.strokeStyle = 'rgba(6, 182, 212, 0.75)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(width * 0.22, 0);
        ctx.bezierCurveTo(width * 0.5, height * 0.22, width * 0.34, height * 0.58, width * 0.12, height);
        ctx.lineTo(width, height);
        ctx.lineTo(width, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      // Draw detected objects
      if (viewMode === 'ANALYZED') {
        (packet.objects || []).forEach(obj => {
          const ox = (obj.videoBbox?.x ?? 0) * width;
          const oy = (obj.videoBbox?.y ?? 0) * height;
          const ow = (obj.videoBbox?.w ?? 0.05) * width;
          const oh = (obj.videoBbox?.h ?? 0.05) * height;

          const isObstacle = obj.type === 'obstacle';
          const boxColor = isObstacle ? '#f59e0b' : '#10b981';
          
          ctx.save();
          ctx.strokeStyle = boxColor;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(ox, oy, ow, oh);
          ctx.fillStyle = boxColor;
          ctx.fillRect(ox, oy - 14, Math.max(60, ow), 14);
          ctx.fillStyle = '#000000';
          ctx.font = 'bold 9px monospace';
          ctx.fillText((obj.type || 'OBJECT').toUpperCase(), ox + 3, oy - 3);
          ctx.restore();
        });

        // Draw person bounding boxes
        (packet.persons || []).forEach(p => {
          const bbox = p.videoBbox || { x: p.normalizedCoords?.x ?? 0.5, y: p.normalizedCoords?.y ?? 0.5, w: 0.08, h: 0.16 };
          const px = (bbox.x ?? 0.5) * width;
          const py = (bbox.y ?? 0.5) * height;
          const pw = (bbox.w ?? 0.08) * width;
          const ph = (bbox.h ?? 0.16) * height;
          const isSelected = p.id === selectedPersonId;
          const isHighPri = p.priority === 'HIGH' || p.priority === 'CRITICAL';
          const boxColor = isHighPri ? '#ef4444' : p.priority === 'MEDIUM' ? '#f59e0b' : '#06b6d4';
          
          ctx.save();
          ctx.strokeStyle = boxColor;
          ctx.lineWidth = isSelected ? 2.5 : isHighPri ? 2 : 1.2;
          ctx.strokeRect(px, py, pw, ph);

          if (isHighPri) {
            const pulse = (Math.sin(t * 5) + 1) * 2;
            ctx.strokeStyle = 'rgba(239, 68, 68, 0.45)';
            ctx.strokeRect(px - pulse, py - pulse, pw + pulse * 2, ph + pulse * 2);
          }

          const pConfStr = (typeof p.confidence === 'number' ? p.confidence : 0.95).toFixed(2);
          const tagText = `${p.id} [${pConfStr}]`;
          ctx.font = 'bold 9px monospace';
          const tagW = ctx.measureText(tagText).width + 8;
          ctx.fillStyle = boxColor;
          ctx.fillRect(px, py - 16, tagW, 16);
          ctx.fillStyle = '#000000';
          ctx.fillText(tagText, px + 4, py - 4);
          
          if (isSelected) {
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.5;
            const rSize = 10;
            ctx.beginPath();
            ctx.moveTo(px - 6, py - 6 + rSize); ctx.lineTo(px - 6, py - 6); ctx.lineTo(px - 6 + rSize, py - 6);
            ctx.moveTo(px + pw + 6 - rSize, py - 6); ctx.lineTo(px + pw + 6, py - 6); ctx.lineTo(px + pw + 6, py - 6 + rSize);
            ctx.moveTo(px - 6, py + ph + 6 - rSize); ctx.lineTo(px - 6, py + ph + 6); ctx.lineTo(px - 6 + rSize, py + ph + 6);
            ctx.moveTo(px + pw + 6 - rSize, py + ph + 6); ctx.lineTo(px + pw + 6, py + ph + 6); ctx.lineTo(px + pw + 6, py + ph + 6 - rSize);
            ctx.stroke();
          }
          ctx.restore();
        });
      }

      // Crosshair
      if (crosshairActive) {
        ctx.save();
        const cx = width / 2;
        const cy = height / 2;

        ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx, cy, 18, 0, Math.PI * 2);
        ctx.moveTo(cx - 28, cy); ctx.lineTo(cx - 12, cy);
        ctx.moveTo(cx + 12, cy); ctx.lineTo(cx + 28, cy);
        ctx.moveTo(cx, cy - 28); ctx.lineTo(cx, cy - 12);
        ctx.moveTo(cx, cy + 12); ctx.lineTo(cx, cy + 28);
        ctx.stroke();

        // Corner brackets
        const cs = 20;
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(10, cs); ctx.lineTo(10, 10); ctx.lineTo(cs, 10);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(width - cs, 10); ctx.lineTo(width - 10, 10); ctx.lineTo(width - 10, cs);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(10, height - cs); ctx.lineTo(10, height - 10); ctx.lineTo(cs, height - 10);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(width - cs, height - 10); ctx.lineTo(width - 10, height - 10); ctx.lineTo(width - 10, height - cs);
        ctx.stroke();
        ctx.restore();
      }

      // Radar
      if (showRadar) {
        const radarR = 42;
        const radarX = width - radarR - 16;
        const radarY = height - radarR - 16;

        ctx.save();
        ctx.fillStyle = 'rgba(5, 10, 20, 0.8)';
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.6)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(radarX, radarY, radarR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
        ctx.beginPath();
        ctx.arc(radarX, radarY, radarR * 0.5, 0, Math.PI * 2);
        ctx.arc(radarX, radarY, radarR * 0.8, 0, Math.PI * 2);
        ctx.moveTo(radarX - radarR, radarY); ctx.lineTo(radarX + radarR, radarY);
        ctx.moveTo(radarX, radarY - radarR); ctx.lineTo(radarX, radarY + radarR);
        ctx.stroke();

        const sweepAngle = (t * 2.5) % (Math.PI * 2);
        ctx.strokeStyle = 'rgba(0, 240, 255, 0.7)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(radarX, radarY);
        ctx.lineTo(radarX + Math.cos(sweepAngle) * radarR, radarY + Math.sin(sweepAngle) * radarR);
        ctx.stroke();
        ctx.restore();
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [isPlaying, viewMode, showSegmentation, crosshairActive, showRadar, packet, selectedPersonId]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = (e.clientX - rect.left) / rect.width;
    const clickY = (e.clientY - rect.top) / rect.height;

    const found = packet.persons.find(p => {
      const b = p.videoBbox;
      if (!b) return false;
      return clickX >= b.x && clickX <= b.x + b.w && clickY >= b.y && clickY <= b.y + b.h;
    });

    if (found) {
      soundEffects.playClick();
      onSelectPerson(found.id);
    }
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const handleSnapshot = () => {
    soundEffects.playClick();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `UAV_CV_SNAPSHOT_FRAME_${frameNumber}.png`;
    link.href = canvas.toDataURL();
    link.click();
  };

  return (
    <div
      ref={containerRef}
      className="flex flex-col bg-[#0b1019] border border-slate-800 rounded-xl overflow-hidden shadow-md h-full relative text-slate-100"
    >
      {/* Header */}
      <div className="bg-[#0f1726] px-4 py-3 border-b border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block animate-pulse flex-shrink-0" />
          <div>
            <h2 className="text-xs font-bold text-slate-100 uppercase tracking-wide">
              UAV FLIGHT CAMERA • 4K GCS FEED
            </h2>
            <span className="text-[10px] font-mono text-cyan-300">
              SEC-{packet.drone.currentZone} • 20.881°N 72.712°E
            </span>
          </div>
        </div>

        {/* View Mode Switcher */}
        <div className="flex items-center gap-1.5 bg-[#070b12] border border-slate-700 rounded-lg p-1">
          <button 
            onClick={() => setViewMode('ANALYZED')} 
            className={`px-3 py-1.5 rounded-md text-[11px] font-medium transition-all whitespace-nowrap ${
              viewMode === 'ANALYZED' ? 'bg-[#141f33] text-cyan-300 font-semibold border border-cyan-800' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            AI Edge
          </button>
          <button 
            onClick={() => setViewMode('RAW')} 
            className={`px-3 py-1.5 rounded-md text-[11px] font-medium transition-all whitespace-nowrap ${
              viewMode === 'RAW' ? 'bg-[#141f33] text-slate-100 font-semibold border border-slate-700' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Day RGB
          </button>
          <button 
            onClick={() => setViewMode('THERMAL')} 
            className={`px-3 py-1.5 rounded-md text-[11px] font-medium flex items-center gap-1.5 whitespace-nowrap ${
              viewMode === 'THERMAL' ? 'bg-[#141f33] text-amber-300 font-semibold border border-amber-800' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Flame className="w-3.5 h-3.5 text-amber-400" />
            <span>FLIR IR</span>
          </button>
          <button 
            onClick={() => setViewMode('NVG')} 
            className={`px-3 py-1.5 rounded-md text-[11px] font-medium flex items-center gap-1.5 whitespace-nowrap ${
              viewMode === 'NVG' ? 'bg-[#141f33] text-emerald-300 font-semibold border border-emerald-800' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Moon className="w-3.5 h-3.5 text-emerald-400" />
            <span>NVG</span>
          </button>
        </div>
      </div>

      {/* Video Viewport */}
      <div className="relative flex-1 bg-black min-h-[320px] sm:min-h-[400px] flex items-center justify-center overflow-hidden">
        {/* Video Element */}
        <video
          ref={videoRef}
          src={videoSrc}
          className="absolute inset-0 w-full h-full z-0"
          style={{ objectFit: 'contain', background: '#000' }}
          muted={isMuted}
          loop
          autoPlay
          playsInline
          crossOrigin="anonymous"
          onError={(e) => {
  const videoEl = e.currentTarget;
  const err = videoEl.error;
  console.error('Video error for:', videoSrc, {
    code: err?.code,
    message: err?.message,
    // 1 = MEDIA_ERR_ABORTED, 2 = MEDIA_ERR_NETWORK, 3 = MEDIA_ERR_DECODE, 4 = MEDIA_ERR_SRC_NOT_SUPPORTED
  });
}}
          onLoadedData={() => console.log('Video loaded:', videoSrc)}
        />

        {/* HUD Canvas */}
        <canvas
          ref={canvasRef}
          width={800}
          height={450}
          onClick={handleCanvasClick}
          className="absolute inset-0 w-full h-full z-10"
          style={{ pointerEvents: 'auto', background: 'transparent', objectFit: 'contain' }}
        />

        {/* Telemetry Top Left */}
        <div className="absolute top-3 left-3 z-20 bg-[#0b1019]/90 border border-slate-700/80 rounded-lg px-3 py-2 text-[11px] text-slate-200 space-y-1 pointer-events-none select-none shadow-lg font-mono">
          <div className="flex items-center gap-2 text-cyan-300 font-semibold">
            <span>FPS: {fps}</span>
            <span className="text-slate-600">|</span>
            <span>FRAME #{frameNumber}</span>
          </div>
          <div className="flex items-center gap-2 text-slate-300 text-[10px]">
            <span>LOCKS: <strong className="text-white">{packet.peopleCount}</strong></span>
            <span className="text-slate-600">|</span>
            <span>CRITICAL: <strong className="text-rose-400">{packet.highPriorityCount}</strong></span>
          </div>
        </div>

        {/* Telemetry Top Right */}
        <div className="absolute top-3 right-3 z-20 bg-[#0b1019]/90 border border-slate-700/80 rounded-lg px-3 py-2 text-[11px] text-slate-200 space-y-1 pointer-events-none select-none text-right shadow-lg font-mono">
          <div className="text-emerald-400 font-semibold">
            ALT {packet.drone.altitudeMeters}m • {packet.drone.speedMps} m/s
          </div>
          <div className="text-slate-400 text-[10px]">
            HDG {packet.drone.headingDegrees}° • SAT 14 RTK-FIX
          </div>
        </div>

        {/* Target Lock */}
        {selectedPersonId && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-30 bg-[#0b1019]/95 border border-cyan-500/80 rounded-lg px-4 py-2 flex items-center gap-2 text-xs text-white shadow-2xl">
            <Crosshair className="w-3.5 h-3.5 text-cyan-400" />
            <span>Target Lock: <strong>{selectedPersonId}</strong></span>
            <button onClick={() => onSelectPerson('')} className="text-slate-400 hover:text-white ml-2 text-[11px] font-semibold">
              ✕ Release
            </button>
          </div>
        )}

        {/* Fullscreen Exit */}
        {isFullscreen && (
          <button
            onClick={toggleFullscreen}
            className="absolute top-4 right-4 z-50 bg-red-600/80 hover:bg-red-600 text-white rounded-full w-9 h-9 flex items-center justify-center"
          >
            ✕
          </button>
        )}
      </div>

      {/* Control Bar */}
      <div className="bg-[#0f1726] px-4 py-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <button onClick={() => setIsPlaying(!isPlaying)} className="p-2 rounded-md bg-[#070b12] hover:bg-slate-800 border border-slate-700 text-slate-300">
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </button>
          <button onClick={handleSnapshot} className="px-3 py-2 rounded-md bg-[#070b12] hover:bg-slate-800 border border-slate-700 text-slate-300 flex items-center gap-2">
            <Camera className="w-4 h-4 text-cyan-400" />
            <span className="hidden sm:inline">Snapshot</span>
          </button>
          <button onClick={() => setCrosshairActive(!crosshairActive)} className={`px-3 py-2 rounded-md flex items-center gap-2 ${crosshairActive ? 'bg-sky-950 text-cyan-300 border border-cyan-800' : 'bg-[#070b12] border border-slate-700 text-slate-400'}`}>
            <Crosshair className="w-4 h-4" />
            <span className="hidden md:inline">Flight HUD</span>
          </button>
          <button onClick={() => setShowRadar(!showRadar)} className={`px-3 py-2 rounded-md flex items-center gap-2 ${showRadar ? 'bg-sky-950 text-cyan-300 border border-cyan-800' : 'bg-[#070b12] border border-slate-700 text-slate-400'}`}>
            <Radio className="w-4 h-4" />
            <span className="hidden md:inline">Radar</span>
          </button>
          {viewMode === 'ANALYZED' && (
            <button onClick={() => setShowSegmentation(!showSegmentation)} className={`px-3 py-2 rounded-md flex items-center gap-2 ${showSegmentation ? 'bg-sky-950 text-cyan-300 border border-cyan-800' : 'bg-[#070b12] border border-slate-700 text-slate-400'}`}>
              <Layers className="w-4 h-4" />
              <span className="hidden md:inline">Water Mask</span>
            </button>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setIsMuted(!isMuted)} className="p-2 rounded-md bg-[#070b12] border border-slate-700 text-slate-300">
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
          </button>
          <button onClick={toggleFullscreen} className="p-2 rounded-md bg-[#070b12] border border-slate-700 text-slate-300">
            <Maximize2 className="w-4 h-4" />
          </button>
          {onSwapView && (
            <button onClick={onSwapView} className="px-3 py-2 rounded-md bg-[#070b12] hover:bg-sky-950 border border-sky-700 text-sky-300 font-semibold flex items-center gap-2">
              <ArrowUpRight className="w-4 h-4" />
              <span className="hidden sm:inline">Swap Map</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};