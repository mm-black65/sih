import React, { useState } from 'react';
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Navigation,
  Anchor,
  Layers,
  Users,
  AlertTriangle,
  Waves,
  OctagonAlert,
  Ship,
  MapPin,
  Compass,
  Crosshair,
  Maximize2,
  Route,
  Activity,
  ArrowUpRight,
  TrendingUp
} from 'lucide-react';
import {
  MissionTelemetryPacket,
  ZoneId,
  PersonDetection,
  DetectedObject
} from '../types/telemetry';
import { soundEffects } from '../services/soundEffects';

interface SituationalMapProps {
  packet: MissionTelemetryPacket;
  selectedPersonId?: string;
  onSelectPerson: (personId: string) => void;
  onDispatchAsv: (personId: string, zone: ZoneId) => void;
  onSwapView?: () => void;
}

export const SituationalMap: React.FC<SituationalMapProps> = ({
  packet,
  selectedPersonId,
  onSelectPerson,
  onDispatchAsv,
  onSwapView
}) => {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [startPan, setStartPan] = useState({ x: 0, y: 0 });
  const [layersOpen, setLayersOpen] = useState(false);
  const [showLegend, setShowLegend] = useState(false);
  const [showElevationProfile, setShowElevationProfile] = useState(true);

  // Layer Visibility Toggles
  const [layers, setLayers] = useState({
    uav: true,
    asv: true,
    people: true,
    flood: true,
    roadCorridors: true,
    sarPattern: true,
    heatmap: true,
    obstacles: true,
    route: true,
    safeZones: true,
    gridLabels: true
  });

  const toggleLayer = (key: keyof typeof layers) => {
    setLayers(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsPanning(true);
    setStartPan({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isPanning) return;
    setPan({ x: e.clientX - startPan.x, y: e.clientY - startPan.y });
  };

  const handleMouseUp = () => setIsPanning(false);

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    soundEffects.playClick();
  };

  const centerOnUav = () => {
    setZoom(1.35);
    const ux = packet.drone.position.x ?? 0.5;
    const uy = packet.drone.position.y ?? 0.5;
    setPan({ x: (0.5 - ux) * 300, y: (0.5 - uy) * 300 });
    soundEffects.playClick();
  };

  const centerOnAsv = () => {
    setZoom(1.35);
    const ax = packet.asv.position.x ?? 0.5;
    const ay = packet.asv.position.y ?? 0.5;
    setPan({ x: (0.5 - ax) * 300, y: (0.5 - ay) * 300 });
    soundEffects.playClick();
  };

  // 3x3 Grid Zones definition
  const gridCells: Array<{ id: ZoneId; row: number; col: number }> = [
    { id: 'A1', row: 0, col: 0 }, { id: 'A2', row: 0, col: 1 }, { id: 'A3', row: 0, col: 2 },
    { id: 'B1', row: 1, col: 0 }, { id: 'B2', row: 1, col: 1 }, { id: 'B3', row: 1, col: 2 },
    { id: 'C1', row: 2, col: 0 }, { id: 'C2', row: 2, col: 1 }, { id: 'C3', row: 2, col: 2 },
  ];

  // Lawnmower SAR Pattern Waypoints (Image 1 reference)
  const sarWaypoints = [
    { id: 'WP-01', x: 60, y: 70, scanned: true },
    { id: 'WP-02', x: 540, y: 70, scanned: true },
    { id: 'WP-03', x: 540, y: 200, scanned: true },
    { id: 'WP-04', x: 60, y: 200, scanned: true },
    { id: 'WP-05', x: 60, y: 340, scanned: true },
    { id: 'WP-06', x: 540, y: 340, scanned: false },
    { id: 'WP-07', x: 540, y: 480, scanned: false },
    { id: 'WP-08', x: 60, y: 480, scanned: false },
  ];

  // SVG viewBox dimensions
  const MAP_W = 600;
  const MAP_H = 600;

  const selectedPerson = packet.persons.find(p => p.id === selectedPersonId);

  return (
    <div
      id="situational-map-panel"
      className="flex flex-col bg-[#121212] border border-[#262626] rounded-xl overflow-hidden relative shadow-md h-full select-none text-slate-100 font-dashboard"
    >
      {/* Map Header */}
      <div className="bg-[#181818] px-3 py-2 border-b border-[#262626] flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center space-x-2">
          <div className="w-2 h-2 rounded-full bg-[#00e676] animate-pulse" />
          <h2 className="text-xs font-extrabold text-white uppercase tracking-wide flex items-center gap-1.5">
            <span>SITUATIONAL GIS INCIDENT MAP</span>
          </h2>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-black text-[#00e676] border border-[#00e676]/40 font-bold">
            SAR CORRIDORS ACTIVE
          </span>
        </div>

        {/* Action Controls */}
        <div className="flex items-center space-x-1.5 text-xs">
          <button
            onClick={centerOnUav}
            className="px-2 py-1 rounded bg-[#1a1a1a] border border-[#333333] text-[#1e88e5] flex items-center space-x-1 hover:bg-[#262626] transition-colors font-bold text-[11px]"
            title="Track UAV Drone"
          >
            <Navigation className="w-3 h-3 text-[#1e88e5]" />
            <span>UAV</span>
          </button>

          <button
            onClick={centerOnAsv}
            className="px-2 py-1 rounded bg-[#1a1a1a] border border-[#333333] text-[#00e676] flex items-center space-x-1 hover:bg-[#262626] transition-colors font-bold text-[11px]"
            title="Track ASV Boat"
          >
            <Anchor className="w-3 h-3 text-[#00e676]" />
            <span>ASV</span>
          </button>

          <button
            onClick={() => setZoom(z => Math.min(2.5, z + 0.25))}
            className="p-1 rounded bg-[#1a1a1a] border border-[#333333] text-slate-300 hover:bg-[#262626]"
            title="Zoom In"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => setZoom(z => Math.max(0.75, z - 0.25))}
            className="p-1 rounded bg-[#1a1a1a] border border-[#333333] text-slate-300 hover:bg-[#262626]"
            title="Zoom Out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={resetView}
            className="p-1 rounded bg-[#1a1a1a] border border-[#333333] text-slate-300 hover:bg-[#262626]"
            title="Reset Map View"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          {/* Elevation Profile Toggle */}
          <button
            onClick={() => setShowElevationProfile(!showElevationProfile)}
            className={`p-1 rounded border transition-colors ${
              showElevationProfile ? 'bg-[#1e88e5]/20 border-[#1e88e5] text-[#1e88e5]' : 'bg-[#1a1a1a] border-[#333333] text-slate-400'
            }`}
            title="Toggle Altitude & Elevation Profile"
          >
            <TrendingUp className="w-3.5 h-3.5" />
          </button>

          {/* Layer visibility toggle dropdown */}
          <div className="relative">
            <button
              onClick={() => setLayersOpen(!layersOpen)}
              className={`p-1 rounded border transition-colors ${
                layersOpen ? 'bg-[#262626] border-[#1e88e5] text-[#1e88e5]' : 'bg-[#1a1a1a] border-[#333333] text-slate-300'
              }`}
              title="Map Layers"
            >
              <Layers className="w-3.5 h-3.5" />
            </button>

            {layersOpen && (
              <div
                className="absolute right-0 mt-1.5 w-52 bg-[#181818] border border-[#333333] rounded shadow-2xl p-2.5 z-50 text-xs space-y-1 text-slate-200"
                onClick={e => e.stopPropagation()}
              >
                <div className="text-[10px] font-bold text-[#9e9e9e] uppercase tracking-wider pb-1 border-b border-[#262626]">
                  Tactical GIS Layers
                </div>
                {Object.entries(layers).map(([key, val]) => (
                  <label key={key} className="flex items-center space-x-2 text-slate-200 cursor-pointer hover:bg-[#262626] p-1 rounded">
                    <input
                      type="checkbox"
                      checked={val}
                      onChange={() => toggleLayer(key as keyof typeof layers)}
                      className="rounded text-[#00e676] bg-black border-[#444444]"
                    />
                    <span className="capitalize">{key.replace(/([A-Z])/g, ' $1')}</span>
                  </label>
                ))}
              </div>
            )}
          </div>

          {/* Swap with Video View */}
          {onSwapView && (
            <button
              onClick={onSwapView}
              className="p-1 rounded bg-[#1a1a1a] border border-[#1e88e5]/60 text-[#1e88e5] hover:bg-[#1e88e5]/20 transition-colors shadow-xs"
              title="Swap with Video Feed"
            >
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Interactive Map Viewport */}
      <div
        className="relative flex-1 bg-[#0a0d13] overflow-hidden cursor-grab active:cursor-grabbing min-h-[360px]"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        <svg
          viewBox={`0 0 ${MAP_W} ${MAP_H}`}
          className="w-full h-full"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: 'center center',
            transition: isPanning ? 'none' : 'transform 0.15s ease-out'
          }}
        >
          <defs>
            {/* Dark Tactical Subgrid */}
            <pattern id="dark-tactical-grid" width="25" height="25" patternUnits="userSpaceOnUse">
              <path d="M 25 0 L 0 0 0 25" fill="none" stroke="rgba(56, 189, 248, 0.08)" strokeWidth="0.5" />
            </pattern>

            {/* Flood Gradient */}
            <linearGradient id="flood-gradient-calm" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#0891b2" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#0284c7" stopOpacity="0.45" />
            </linearGradient>

            {/* Inundation Hotspot Gradient */}
            <radialGradient id="heat-danger-radial" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ef4444" stopOpacity="0.45" />
              <stop offset="50%" stopColor="#f59e0b" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#06b6d4" stopOpacity="0.0" />
            </radialGradient>

            {/* Drone FOV Projection Cone */}
            <radialGradient id="radar-cone-calm" cx="50%" cy="0%" r="90%">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.35" />
              <stop offset="70%" stopColor="#0284c7" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#0284c7" stopOpacity="0.0" />
            </radialGradient>
          </defs>

          {/* Subgrid background */}
          <rect width={MAP_W} height={MAP_H} fill="url(#dark-tactical-grid)" />

          {/* Sector Grids */}
          {gridCells.map(cell => {
            const zInfo = packet.zones[cell.id];
            const x = cell.col * 200;
            const y = cell.row * 200;
            const isSafe = zInfo?.status === 'SAFE';
            const isHighPriZone = zInfo?.status === 'HIGH PRIORITY';
            const isObstructed = zInfo?.status === 'OBSTRUCTED';

            return (
              <g key={cell.id}>
                {/* Sector Background Tint */}
                {layers.safeZones && (
                  <rect
                    x={x + 2}
                    y={y + 2}
                    width={196}
                    height={196}
                    fill={
                      isSafe
                        ? 'rgba(16, 185, 129, 0.05)'
                        : isHighPriZone
                        ? 'rgba(239, 68, 68, 0.07)'
                        : isObstructed
                        ? 'rgba(245, 158, 11, 0.05)'
                        : 'rgba(6, 182, 212, 0.03)'
                    }
                    stroke={
                      isSafe
                        ? 'rgba(16, 185, 129, 0.4)'
                        : isHighPriZone
                        ? 'rgba(239, 68, 68, 0.5)'
                        : isObstructed
                        ? 'rgba(245, 158, 11, 0.4)'
                        : 'rgba(51, 65, 85, 0.8)'
                    }
                    strokeWidth="1.2"
                    strokeDasharray={isObstructed ? '4 4' : undefined}
                    rx="4"
                  />
                )}

                {/* Sector Label */}
                {layers.gridLabels && (
                  <g>
                    <rect
                      x={x + 6}
                      y={y + 6}
                      width={34}
                      height={18}
                      fill="rgba(7, 11, 18, 0.9)"
                      stroke="rgba(56, 189, 248, 0.4)"
                      strokeWidth="0.8"
                      rx="3"
                    />
                    <text
                      x={x + 11}
                      y={y + 19}
                      fill={isSafe ? '#34d399' : isHighPriZone ? '#f87171' : '#38bdf8'}
                      fontSize="11"
                      fontWeight="bold"
                      fontFamily="monospace"
                    >
                      {cell.id}
                    </text>
                    <text
                      x={x + 46}
                      y={y + 19}
                      fill="#94a3b8"
                      fontSize="10"
                      fontWeight="500"
                      fontFamily="sans-serif"
                    >
                      {(typeof zInfo?.floodCoverage === 'number' ? zInfo.floodCoverage : 0).toFixed(0)}% Inundated
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* Flooded Region Overlay */}
          {layers.flood && (
            <g id="layer-flood">
              <path
                d="M 90 228 C 210 210 390 204 552 234 L 570 552 C 420 570 180 540 72 450 Z"
                fill="url(#flood-gradient-calm)"
                stroke="#1e88e5"
                strokeWidth="1.5"
                strokeDasharray="5 3"
              />
              <path d="M 280 320 L 315 355" stroke="rgba(30, 136, 229, 0.6)" strokeWidth="1.5" />
              <path d="M 440 340 L 475 375" stroke="rgba(30, 136, 229, 0.6)" strokeWidth="1.5" />
            </g>
          )}

          {/* Road Network & Evacuation Corridors (Exact match to Reference Screenshot) */}
          {layers.roadCorridors && (
            <g id="layer-road-corridors">
              {/* Outer Glow / Dark casing for roads */}
              <path
                d="M 40 120 C 180 90 250 180 360 210 S 520 180 580 240"
                fill="none"
                stroke="#000000"
                strokeWidth="8"
                strokeLinecap="round"
              />
              <path
                d="M 120 40 C 150 160 220 280 240 420 S 290 540 320 580"
                fill="none"
                stroke="#000000"
                strokeWidth="8"
                strokeLinecap="round"
              />
              <path
                d="M 460 40 C 440 180 430 320 480 450 S 540 520 580 560"
                fill="none"
                stroke="#000000"
                strokeWidth="8"
                strokeLinecap="round"
              />
              <path
                d="M 40 480 C 140 460 280 430 420 460 S 520 420 580 440"
                fill="none"
                stroke="#000000"
                strokeWidth="8"
                strokeLinecap="round"
              />

              {/* Highway Corridor Segments (Green: Open, Yellow: Slow, Orange: Closed) */}
              {/* Open Corridor 1 - West to Center (Neon Green) */}
              <path
                d="M 40 120 C 180 90 250 180 300 200"
                fill="none"
                stroke="#00e676"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
              {/* Caution Corridor - Center (Yellow) */}
              <path
                d="M 300 200 C 330 205 380 200 440 195"
                fill="none"
                stroke="#ffea00"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
              {/* Closed / Impassable Corridor - East (Orange) */}
              <path
                d="M 440 195 C 490 190 530 200 580 240"
                fill="none"
                stroke="#ff6b00"
                strokeWidth="4.5"
                strokeLinecap="round"
              />

              {/* North-South Arterial 1 (Open Neon Green) */}
              <path
                d="M 120 40 C 150 160 220 280 240 330"
                fill="none"
                stroke="#00e676"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
              {/* Impassable Sector B2 Flooded Stretch (Orange) */}
              <path
                d="M 240 330 C 255 380 270 410 290 470"
                fill="none"
                stroke="#ff6b00"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
              {/* South Open Corridor (Neon Green) */}
              <path
                d="M 290 470 C 300 500 310 540 320 580"
                fill="none"
                stroke="#00e676"
                strokeWidth="4.5"
                strokeLinecap="round"
              />

              {/* North-South Arterial 2 (Yellow Caution & Green) */}
              <path
                d="M 460 40 C 445 120 438 180 435 240"
                fill="none"
                stroke="#ffea00"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
              <path
                d="M 435 240 C 430 320 480 450 580 560"
                fill="none"
                stroke="#00e676"
                strokeWidth="4.5"
                strokeLinecap="round"
              />

              {/* Ring / Bypass Loop (Green & Yellow) */}
              <path
                d="M 200 240 C 260 220 380 220 420 260 S 400 380 320 400 S 200 360 200 240 Z"
                fill="none"
                stroke="#00e676"
                strokeWidth="3.5"
                strokeDasharray="8 2"
              />

              {/* Incident Hotspot Nodes along Roads (Coral/Orange circles from screenshot) */}
              <g id="road-incident-nodes">
                {/* Node 1 */}
                <circle cx="240" cy="330" r="7" fill="#ff6b00" fillOpacity="0.85" stroke="#ffffff" strokeWidth="1.5" />
                <circle cx="240" cy="330" r="13" fill="none" stroke="#ff6b00" strokeWidth="1" strokeDasharray="2 2" className="animate-ping origin-center" />
                
                {/* Node 2 */}
                <circle cx="440" cy="195" r="6" fill="#ffea00" fillOpacity="0.85" stroke="#ffffff" strokeWidth="1.5" />
                
                {/* Node 3 */}
                <circle cx="510" cy="210" r="7" fill="#ff6b00" fillOpacity="0.85" stroke="#ffffff" strokeWidth="1.5" />
                
                {/* Node 4 (South flood crossing) */}
                <circle cx="270" cy="410" r="8" fill="#ff6b00" fillOpacity="0.9" stroke="#ffffff" strokeWidth="1.5" />

                {/* Node 5 (East sector) */}
                <circle cx="540" cy="140" r="5" fill="#ff6b00" fillOpacity="0.75" stroke="#ffffff" strokeWidth="1" />
                <circle cx="560" cy="190" r="5" fill="#ff6b00" fillOpacity="0.75" stroke="#ffffff" strokeWidth="1" />
                <circle cx="530" cy="320" r="5" fill="#ff6b00" fillOpacity="0.75" stroke="#ffffff" strokeWidth="1" />
              </g>
            </g>
          )}

          {/* Dynamic Inundation Heatmap Circles (Image 3 reference) */}
          {layers.heatmap && (
            <g id="layer-heatmaps">
              {/* Hotspot 1 (Sector B2 core) */}
              <circle cx="340" cy="320" r="85" fill="url(#heat-danger-radial)" />
              <circle cx="340" cy="320" r="35" fill="rgba(239, 68, 68, 0.3)" />

              {/* Hotspot 2 (Sector C1 deep water) */}
              <circle cx="160" cy="460" r="75" fill="url(#heat-danger-radial)" />
            </g>
          )}

          {/* SAR Lawnmower Flight Grid (Image 1 middle reference) */}
          {layers.sarPattern && (
            <g id="layer-sar-pattern">
              {/* Scanned Track (Neon Green) */}
              <path
                d="M 60 70 L 540 70 L 540 200 L 60 200 L 60 340"
                fill="none"
                stroke="#10b981"
                strokeWidth="2"
              />
              {/* Planned Track (Dashed Cyan) */}
              <path
                d="M 60 340 L 540 340 L 540 480 L 60 480"
                fill="none"
                stroke="#06b6d4"
                strokeWidth="1.8"
                strokeDasharray="5 4"
              />

              {/* Waypoint Markers */}
              {sarWaypoints.map(wp => (
                <g key={wp.id} transform={`translate(${wp.x}, ${wp.y})`}>
                  <circle
                    cx="0"
                    cy="0"
                    r="4"
                    fill={wp.scanned ? '#10b981' : '#06b6d4'}
                    stroke="#ffffff"
                    strokeWidth="1"
                  />
                  <rect
                    x="6"
                    y="-7"
                    width="36"
                    height="13"
                    fill="rgba(7, 11, 18, 0.85)"
                    stroke={wp.scanned ? '#10b981' : '#06b6d4'}
                    strokeWidth="0.8"
                    rx="2"
                  />
                  <text
                    x="9"
                    y="3"
                    fill={wp.scanned ? '#6ee7b7' : '#67e8f9'}
                    fontSize="8"
                    fontFamily="monospace"
                    fontWeight="bold"
                  >
                    {wp.id}
                  </text>
                </g>
              ))}
            </g>
          )}

          {/* Recommended Rescue Boat Ingress Waypoint Route */}
          {layers.route && (
            <g id="layer-route">
              <path
                d="M 264 132 L 168 280 L 288 276"
                fill="none"
                stroke="#818cf8"
                strokeWidth="2"
                strokeDasharray="4 4"
              />
              <circle cx="264" cy="132" r="3.5" fill="#818cf8" />
              <circle cx="168" cy="280" r="3.5" fill="#818cf8" />
              <circle cx="288" cy="276" r="3.5" fill="#818cf8" />
            </g>
          )}

          {/* Obstacles / Debris Markers */}
          {layers.obstacles &&
            (packet.objects || [])
              .filter(o => o.type === 'obstacle' || o.type === 'debris')
              .map(obj => {
                const ox = (obj.coords?.x ?? 0.5) * MAP_W;
                const oy = (obj.coords?.y ?? 0.5) * MAP_H;
                return (
                  <g key={obj.id} transform={`translate(${ox}, ${oy})`}>
                    <polygon
                      points="0,-8 8,6 -8,6"
                      fill="#f59e0b"
                      stroke="#78350f"
                      strokeWidth="1"
                    />
                    <text x="-2" y="4" fill="#ffffff" fontSize="8" fontWeight="bold">!</text>
                    <text x="10" y="4" fill="#f59e0b" fontSize="8" fontWeight="bold">{obj.id}</text>
                  </g>
                );
              })}

          {/* People / Survivors */}
          {layers.people &&
            (packet.persons || []).map(p => {
              const px = (p.normalizedCoords?.x ?? 0.5) * MAP_W;
              const py = (p.normalizedCoords?.y ?? 0.5) * MAP_H;
              const isHighPri = p.priority === 'HIGH' || p.priority === 'CRITICAL';
              const isSelected = p.id === selectedPersonId;

              return (
                <g
                  key={p.id}
                  transform={`translate(${px}, ${py})`}
                  className="cursor-pointer"
                  onClick={e => {
                    e.stopPropagation();
                    soundEffects.playClick();
                    onSelectPerson(p.id);
                  }}
                >
                  {/* Selection Ring */}
                  {isSelected && (
                    <circle cx="0" cy="0" r="14" stroke="#00f0ff" strokeWidth="2.5" strokeDasharray="3 2" fill="none" />
                  )}

                  {/* Main Survivor Marker */}
                  <circle
                    cx="0"
                    cy="0"
                    r={isHighPri ? 7 : 5.5}
                    fill={isHighPri ? '#ef4444' : p.priority === 'MEDIUM' ? '#f59e0b' : '#06b6d4'}
                    stroke="#ffffff"
                    strokeWidth="1.8"
                  />

                  {/* Person ID Label */}
                  <rect
                    x="9"
                    y="-8"
                    width={isSelected ? 52 : 42}
                    height="15"
                    fill="rgba(7, 11, 18, 0.92)"
                    stroke={isSelected ? '#00f0ff' : isHighPri ? '#ef4444' : '#64748b'}
                    strokeWidth="1"
                    rx="3"
                  />
                  <text
                    x="12"
                    y="3"
                    fill={isHighPri ? '#fca5a5' : '#e2e8f0'}
                    fontSize="9"
                    fontWeight="bold"
                    fontFamily="monospace"
                  >
                    {p.id}
                  </text>
                </g>
              );
            })}

          {/* ASV Rescue Boat Marker & Active Trajectory Line */}
          {layers.asv && packet.asv?.position && (
            <g id="marker-asv-group">
              {/* Dynamic trajectory line to selected survivor */}
              {selectedPerson && selectedPerson.normalizedCoords && (
                <line
                  x1={(packet.asv.position.x ?? 0.5) * MAP_W}
                  y1={(packet.asv.position.y ?? 0.5) * MAP_H}
                  x2={(selectedPerson.normalizedCoords.x ?? 0.5) * MAP_W}
                  y2={(selectedPerson.normalizedCoords.y ?? 0.5) * MAP_H}
                  stroke="#818cf8"
                  strokeWidth="2"
                  strokeDasharray="4 3"
                />
              )}

              <g
                id="marker-asv"
                transform={`translate(${(packet.asv.position.x ?? 0.5) * MAP_W}, ${(packet.asv.position.y ?? 0.5) * MAP_H})`}
                className="cursor-pointer"
              >
                <circle cx="0" cy="0" r="18" stroke="rgba(129, 140, 248, 0.4)" strokeWidth="1.2" fill="none" />
                <path
                  d="M 0 -11 L 6 7 L 0 5 L -6 7 Z"
                  fill="#6366f1"
                  stroke="#ffffff"
                  strokeWidth="1.5"
                  transform={`rotate(${packet.asv.headingDegrees ?? 0})`}
                />
                <rect x="9" y="-12" width="64" height="16" fill="rgba(7, 11, 18, 0.9)" stroke="#818cf8" strokeWidth="1" rx="3" />
                <text x="13" y="0" fill="#c7d2fe" fontSize="9" fontWeight="bold" fontFamily="monospace">
                  ASV-01 BOAT
                </text>
              </g>
            </g>
          )}

          {/* UAV Drone Marker & Projected Camera FOV Cone (Image 3 reference) */}
          {layers.uav && packet.drone?.position && (
            <g
              id="marker-uav"
              transform={`translate(${(packet.drone.position.x ?? 0.5) * MAP_W}, ${(packet.drone.position.y ?? 0.5) * MAP_H})`}
            >
              {/* Camera Field of View Trapezoid Projection Cone */}
              <g transform={`rotate(${packet.drone.headingDegrees ?? 0})`}>
                <path
                  d="M 0 0 L -60 140 L 60 140 Z"
                  fill="url(#radar-cone-calm)"
                  stroke="rgba(56, 189, 248, 0.3)"
                  strokeWidth="1"
                />
                <arc />
                <line x1="-30" y1="70" x2="30" y2="70" stroke="rgba(56, 189, 248, 0.25)" strokeDasharray="2 2" />
                <line x1="-50" y1="120" x2="50" y2="120" stroke="rgba(56, 189, 248, 0.25)" strokeDasharray="2 2" />
              </g>

              {/* Drone Cross Body */}
              <g transform={`rotate(${packet.drone.headingDegrees ?? 0})`}>
                <line x1="-11" y1="-11" x2="11" y2="11" stroke="#38bdf8" strokeWidth="2.5" />
                <line x1="11" y1="-11" x2="-11" y2="11" stroke="#38bdf8" strokeWidth="2.5" />
                <circle cx="-11" cy="-11" r="3" fill="#ffffff" stroke="#38bdf8" strokeWidth="1" />
                <circle cx="11" cy="-11" r="3" fill="#ffffff" stroke="#38bdf8" strokeWidth="1" />
                <circle cx="-11" cy="11" r="3" fill="#ffffff" stroke="#38bdf8" strokeWidth="1" />
                <circle cx="11" cy="11" r="3" fill="#ffffff" stroke="#38bdf8" strokeWidth="1" />
                <circle cx="0" cy="0" r="5" fill="#0284c7" stroke="#ffffff" strokeWidth="1.5" />
              </g>

              {/* UAV GCS Tag */}
              <rect x="14" y="-13" width="76" height="16" fill="rgba(7, 11, 18, 0.92)" stroke="#38bdf8" strokeWidth="1" rx="3" />
              <text x="17" y="-1" fill="#7dd3fc" fontSize="9" fontWeight="bold" fontFamily="monospace">
                UAV-01 ({(packet.drone.altitudeMeters ?? 0).toFixed(0)}m)
              </text>
            </g>
          )}
        </svg>

        {/* DroneSense Style Mini Attitude / Heading Compass Rose (Image 2 reference) */}
        <div className="absolute top-3 left-3 bg-[#0b1019]/90 border border-slate-700/80 rounded-lg p-2 flex items-center space-x-2 pointer-events-none shadow-xl backdrop-blur-xs font-mono text-[10px]">
          <div className="relative w-8 h-8 rounded-full border border-cyan-500/60 flex items-center justify-center bg-[#070b12]">
            <Compass className="w-5 h-5 text-cyan-400" style={{ transform: `rotate(${packet.drone.headingDegrees}deg)` }} />
          </div>
          <div>
            <div className="text-cyan-300 font-bold">HDG {packet.drone.headingDegrees}°</div>
            <div className="text-slate-400 text-[9px]">GIMBAL {(packet.drone.gimbalPitchDegrees ?? -45).toFixed(0)}°</div>
          </div>
        </div>

        {/* Bottom Elevation / Altitude Profile Bar (Image 1 middle reference) */}
        {showElevationProfile && (
          <div className="absolute bottom-2 left-2 right-2 sm:right-28 bg-[#0b1019]/95 border border-slate-700/80 rounded-lg px-3 py-1.5 shadow-2xl backdrop-blur-xs flex items-center justify-between gap-2 text-[10px] font-mono text-slate-300">
            <div className="flex items-center space-x-1.5 text-cyan-400 font-bold shrink-0">
              <Activity className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">ALT PROFILE</span>
            </div>
            <div className="flex-1 max-w-md h-3 bg-slate-900 rounded-full overflow-hidden border border-slate-700 relative flex items-center px-1">
              <div className="absolute inset-y-0 left-0 bg-gradient-to-r from-emerald-500 via-cyan-500 to-sky-500 w-[65%]" />
              <span className="relative z-10 text-[8px] font-bold text-white pl-1">
                AGL 45m / MSL 82m (TERRAIN CLEARANCE 38m)
              </span>
            </div>
            <div className="text-slate-400 shrink-0">
              SPEED: <strong className="text-white">{packet.drone.speedMps} m/s</strong>
            </div>
          </div>
        )}

        {/* Selected Survivor Info Box on Map */}
        {selectedPerson && (
          <div className="absolute top-16 left-3 bg-[#0b1019]/95 border border-cyan-500/80 rounded-lg p-3 shadow-2xl max-w-xs text-xs text-slate-200 backdrop-blur-sm z-30">
            <div className="flex items-center justify-between pb-1.5 border-b border-slate-800">
              <div className="flex items-center space-x-1.5 text-slate-100 font-bold font-mono">
                <Users className="w-4 h-4 text-cyan-400" />
                <span>{selectedPerson.id} (Sector {selectedPerson.gridZone})</span>
              </div>
              <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                selectedPerson.priority === 'HIGH' || selectedPerson.priority === 'CRITICAL'
                  ? 'bg-rose-950 text-rose-300 border border-rose-800'
                  : 'bg-slate-800 text-slate-300 border border-slate-700'
              }`}>
                {selectedPerson.priority}
              </span>
            </div>

            <div className="my-2 space-y-1 text-slate-300 text-[11px]">
              <div>Status: <strong className="text-slate-100">{selectedPerson.movement}</strong></div>
              <div>Water Distance: <strong className="text-cyan-400">{selectedPerson.distanceToFloodMeters}m</strong></div>
              <div className="text-slate-400 text-[10px]">{selectedPerson.notes}</div>
            </div>

            <div className="flex items-center space-x-2 pt-1 border-t border-slate-800">
              <button
                onClick={() => {
                  soundEffects.playClick();
                  onDispatchAsv(selectedPerson.id, selectedPerson.gridZone);
                }}
                className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-1.5 px-2 rounded-md text-xs flex items-center justify-center space-x-1 shadow-sm transition-colors"
              >
                <Anchor className="w-3.5 h-3.5" />
                <span>Dispatch ASV Boat</span>
              </button>
              <button
                onClick={() => onSelectPerson('')}
                className="bg-slate-800 hover:bg-slate-700 text-slate-300 py-1.5 px-2.5 rounded-md text-xs font-medium border border-slate-700"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Legend Button */}
        <div className="absolute bottom-3 right-3 flex flex-col items-end space-y-1 z-20">
          {showLegend && (
            <div className="bg-[#0b1019]/95 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-300 space-y-1.5 shadow-2xl backdrop-blur-sm">
              <div className="font-bold text-slate-100 border-b border-slate-800 pb-1">Tactical Map Legend</div>
              <div className="flex items-center space-x-2"><span className="w-2.5 h-2.5 rounded-full bg-cyan-500" /><span>UAV Drone & Camera FOV</span></div>
              <div className="flex items-center space-x-2"><span className="w-2.5 h-2.5 bg-indigo-500" /><span>ASV Rescue Boat</span></div>
              <div className="flex items-center space-x-2"><span className="w-2.5 h-2.5 rounded-full bg-rose-500" /><span>High Priority Survivor</span></div>
              <div className="flex items-center space-x-2"><span className="w-3 h-0.5 bg-emerald-500" /><span>SAR Lawnmower Grid</span></div>
              <div className="flex items-center space-x-2"><span className="w-2.5 h-2.5 rounded-full bg-rose-500/60" /><span>Inundation Hotspot</span></div>
            </div>
          )}
          <button
            onClick={() => setShowLegend(!showLegend)}
            className="bg-[#070b12] border border-slate-700 hover:bg-slate-800 text-slate-300 px-2.5 py-1 rounded-md text-xs font-medium shadow-xs"
          >
            {showLegend ? 'Hide Legend' : 'Legend'}
          </button>
        </div>
      </div>
    </div>
  );
};
