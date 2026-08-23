import React, { useState } from 'react';
import { AppProvider, useApp } from './state/AppContext';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import LoginPage from './components/LoginPage';
import MissionOverview from './components/MissionOverview';
import { UAVVideo } from './components/UAVVideo';
import { SituationalMap } from './components/SituationalMap';
import PersonAnalysis from './components/PersonAnalysis';
import FloodAnalysis from './components/FloodAnalysis';
import ObjectAnalysis from './components/ObjectAnalysis';
import RiskAnalysis from './components/RiskAnalysis';
import AlertCenter from './components/AlertCenter';
import EventTimeline from './components/EventTimeline';
import UAVStatus from './components/UAVStatus';
import ASVStatus from './components/ASVStatus';
import CommunicationStatus from './components/CommunicationStatus';
import TelemetryViewer from './components/TelemetryViewer';
import MissionAnalytics from './components/MissionAnalytics';
import MissionHistory from './components/MissionHistory';
import OperationControl from './components/OperationControl';
import UAVControls from './components/UAVControls';
import ASVControls from './components/ASVControls';
import SettingsPanel from './components/SettingsPanel';
import LogsPanel from './components/LogsPanel';
import DevicesPanel from './components/DevicesPanel';
import AIAnalysis from './components/AIAnalysis';
import ThreatBanner from './components/ThreatBanner';
import MiniMap from './components/MiniMap';
import {
  PersonDetection,
  ZoneId,
  ZoneInfo,
  DetectedObject,
  MissionTelemetryPacket,
} 
from './types/telemetry';
import './styles/global.css';
import './styles/themes.css';
import './styles/index.css';

// Mock packet — matches the shape both map components expect
const mockPacket: MissionTelemetryPacket = {
  missionId: 'MSN-001',
  timestamp: Date.now(),
  timestampFormatted: new Date().toLocaleTimeString(),
  missionDurationSeconds: 1840,
  missionState: 'ACTIVE',
  peopleCount: 12,
  highPriorityCount: 3,
  activeTracksCount: 12,
  floodedAreaPercent: 58,
  riskLevel: 'HIGH',
  riskScore: 78,
  obstacleCount: 2,
  boatCount: 1,
  vehicleCount: 3,
  drone: {
    connected: true,
    batteryPercent: 76,
    batteryVoltage: 15.2,
    signalQuality: 'EXCELLENT',
    signalDbm: -52,
    gpsStatus: 'AVAILABLE',
    satelliteCount: 14,
    currentZone: 'B2',
    position: { x: 0.5, y: 0.5, lat: 0, lon: 0 },
    altitudeMeters: 41,
    speedMps: 4,
    headingDegrees: 236,
    gimbalPitchDegrees: -45,
    rthDistanceMeters: 320,
    flightTimeSeconds: 1840,
  },
  asv: {
    status: 'ONLINE',
    mode: 'AUTONOMOUS',
    batteryPercent: 88,
    signalQuality: 'GOOD',
    gpsStatus: 'AVAILABLE',
    currentZone: 'A1',
    position: { x: 0.15, y: 0.14, lat: 0, lon: 0 },
    headingDegrees: 180,
    speedKnots: 6,
    waterDepthMeters: 1.4,
    bilgePumpOk: true,
    lifebuoyDispenserReady: 4,
  },
  comm: {
    uavToGround: true,
    groundToEsp32: true,
    esp32ToAsv: true,
    telemetryState: 'LIVE',
    lastPacketTimestamp: Date.now(),
    lastPacketSecondsAgo: 0,
    packetsReceived: 1942,
    packetsLost: 3,
    packetLossPercent: 0.15,
    signalRating: 'EXCELLENT',
    rssi: -52,
    frequency: '5.8GHz',
  },
  flood: {
    floodDetected: true,
    floodedAreaPercent: 58,
    severity: 'HIGH',
    affectedZones: ['B1', 'B2', 'B3', 'C1', 'C2', 'C3'],
    rateOfRiseCmPerHour: 3.2,
    estimatedWaterLevelMeters: 1.8,
    segmentationPolygons: [],
  },
  risk: {
    cvDerivedRisk: 'HIGH',
    riskScore: 78,
    riskFactors: ['Rapid water rise', 'Multiple stranded persons', 'Debris blocking corridor'],
    systemRecommendation: 'Dispatch ASV to B2 immediately',
    detectedSummary: '12 persons detected, 3 high priority',
    routeAdvice: 'Use western corridor - eastern route obstructed',
  },
  zones: {
    A1: { id: 'A1', name: 'Sector A1', status: 'SAFE', floodCoverage: 8, personCount: 1, hasObstacle: false, hasBoat: true, notes: '' },
    A2: { id: 'A2', name: 'Sector A2', status: 'SAFE', floodCoverage: 29, personCount: 1, hasObstacle: false, hasBoat: false, notes: '' },
    A3: { id: 'A3', name: 'Sector A3', status: 'SAFE', floodCoverage: 15, personCount: 0, hasObstacle: false, hasBoat: false, notes: '' },
    B1: { id: 'B1', name: 'Sector B1', status: 'SAFE', floodCoverage: 62, personCount: 1, hasObstacle: false, hasBoat: false, notes: '' },
    B2: { id: 'B2', name: 'Sector B2', status: 'HIGH PRIORITY', floodCoverage: 85, personCount: 2, hasObstacle: true, hasBoat: false, notes: '' },
    B3: { id: 'B3', name: 'Sector B3', status: 'FLOODED', floodCoverage: 70, personCount: 2, hasObstacle: false, hasBoat: false, notes: '' },
    C1: { id: 'C1', name: 'Sector C1', status: 'SAFE', floodCoverage: 71, personCount: 1, hasObstacle: false, hasBoat: false, notes: '' },
    C2: { id: 'C2', name: 'Sector C2', status: 'FLOODED', floodCoverage: 91, personCount: 2, hasObstacle: true, hasBoat: false, notes: '' },
    C3: { id: 'C3', name: 'Sector C3', status: 'OBSTRUCTED', floodCoverage: 82, personCount: 2, hasObstacle: true, hasBoat: false, notes: '' },
  } as Record<ZoneId, ZoneInfo>,
  persons: [
    { id: 'P-001', gridZone: 'B2', normalizedCoords: { x: 0.4, y: 0.42 }, videoBbox: { x: 0.3, y: 0.3, w: 0.08, h: 0.15 }, status: 'Tracking', movement: 'MOVING', priority: 'LOW', lastSeenSecondsAgo: 2, detectedAtTimestamp: Date.now(), confidence: 0.94, distanceToFloodMeters: 11 },
    { id: 'P-002', gridZone: 'B2', normalizedCoords: { x: 0.43, y: 0.45 }, videoBbox: { x: 0.34, y: 0.32, w: 0.07, h: 0.14 }, status: 'Tracking', movement: 'STATIONARY', priority: 'MEDIUM', lastSeenSecondsAgo: 1, detectedAtTimestamp: Date.now(), confidence: 0.89, distanceToFloodMeters: 20 },
    { id: 'P-003', gridZone: 'C1', normalizedCoords: { x: 0.16, y: 0.72 }, videoBbox: { x: 0.1, y: 0.55, w: 0.06, h: 0.12 }, status: 'Tracking', movement: 'STATIONARY', priority: 'LOW', lastSeenSecondsAgo: 4, detectedAtTimestamp: Date.now(), confidence: 0.91, distanceToFloodMeters: 45 },
    { id: 'P-004', gridZone: 'C3', normalizedCoords: { x: 0.78, y: 0.42 }, videoBbox: { x: 0.6, y: 0.28, w: 0.07, h: 0.13 }, status: 'Targeted for ASV', movement: 'STATIONARY', priority: 'HIGH', lastSeenSecondsAgo: 0, detectedAtTimestamp: Date.now(), confidence: 0.96, distanceToFloodMeters: 4, notes: 'Isolated - immediate help needed' },
    { id: 'P-005', gridZone: 'C3', normalizedCoords: { x: 0.8, y: 0.46 }, videoBbox: { x: 0.63, y: 0.31, w: 0.07, h: 0.13 }, status: 'Tracking', movement: 'MOVING', priority: 'MEDIUM', lastSeenSecondsAgo: 2, detectedAtTimestamp: Date.now(), confidence: 0.88, distanceToFloodMeters: 15 },
    { id: 'P-006', gridZone: 'C3', normalizedCoords: { x: 0.82, y: 0.5 }, videoBbox: { x: 0.66, y: 0.34, w: 0.06, h: 0.12 }, status: 'Tracking', movement: 'STATIONARY', priority: 'LOW', lastSeenSecondsAgo: 5, detectedAtTimestamp: Date.now(), confidence: 0.85, distanceToFloodMeters: 60 },
    { id: 'P-007', gridZone: 'C1', normalizedCoords: { x: 0.2, y: 0.78 }, videoBbox: { x: 0.13, y: 0.6, w: 0.06, h: 0.12 }, status: 'Lost Track', movement: 'UNKNOWN', priority: 'HIGH', lastSeenSecondsAgo: 12, detectedAtTimestamp: Date.now(), confidence: 0.95, distanceToFloodMeters: 8, notes: 'Lost visual contact' },
  ] as PersonDetection[],
  objects: [
    { id: 'OBJ-001', type: 'obstacle', gridZone: 'B2', coords: { x: 0.36, y: 0.5 }, videoBbox: { x: 0.25, y: 0.35, w: 0.05, h: 0.05 }, confidence: 0.9, description: 'Submerged vehicle' },
    { id: 'OBJ-002', type: 'debris', gridZone: 'C3', coords: { x: 0.78, y: 0.55 }, videoBbox: { x: 0.6, y: 0.4, w: 0.05, h: 0.05 }, confidence: 0.84, description: 'Floating debris field' },
  ] as DetectedObject[],
};

const DashboardContent: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = React.useState(false);
  const [selectedPersonId, setSelectedPersonId] = useState<string | undefined>();
  const { currentSection, isAuthenticated, login, userName, logout, state, selectPerson } = useApp();

  if (!isAuthenticated) {
    return <LoginPage onLogin={login} />;
  }

  const handleSelectPerson = (id: string) => {
    setSelectedPersonId(id || undefined);
    selectPerson(id || null);
  };

  const renderSection = () => {
    switch (currentSection) {
      case 'dashboard':
        return (
          <>
            <MissionOverview />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4" style={{ marginTop: '16px' }}>
              <div style={{ height: '640px' }}>
<UAVVideo
  packet={mockPacket}
  selectedPersonId={selectedPersonId}
  onSelectPerson={handleSelectPerson}
  rawVideoSrc="http://localhost:8000/api/raw-videos/drone.mp4"
  analyzedVideoSrc="http://localhost:8000/api/videos/drone_analyzed.mp4"
  thermalVideoSrc="http://localhost:8000/api/videos/drone_thermal.mp4"
/>
              </div>
              <div style={{ height: '640px' }}>
                <SituationalMap
                  packet={mockPacket}
                  selectedPersonId={selectedPersonId}
                  onSelectPerson={handleSelectPerson}
                  onDispatchAsv={(personId, zone) => {
                    console.log('Dispatch ASV to', personId, zone);
                  }}
                />
              </div>
            </div>
            <div className="grid" style={{ marginTop: '16px', gridTemplateColumns: '1fr 320px' }}>
              <div>
                <PersonAnalysis />
                <FloodAnalysis />
                <ObjectAnalysis />
                <RiskAnalysis />
                <MissionAnalytics />
                <AIAnalysis />
              </div>
              <div>
                <MiniMap />
                <AlertCenter />
                <UAVStatus />
                <ASVStatus />
                <CommunicationStatus />
                <EventTimeline />
                <TelemetryViewer />
                <OperationControl />
                <MissionHistory />
              </div>
            </div>
          </>
        );

      case 'mission':
        return (
          <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div>
              <OperationControl />
              <UAVStatus />
              <ASVStatus />
              <CommunicationStatus />
            </div>
            <div>
              <UAVControls />
              <ASVControls />
              <AlertCenter />
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <SituationalMap
                packet={mockPacket}
                selectedPersonId={selectedPersonId}
                onSelectPerson={handleSelectPerson}
                onDispatchAsv={(personId, zone) => {
                  console.log('Dispatch ASV to', personId, zone);
                }}
              />
            </div>
          </div>
        );

      case 'analytics':
        return (
          <div>
            <MissionOverview />
            <MissionAnalytics />
            <div className="grid grid-2">
              <FloodAnalysis />
              <RiskAnalysis />
            </div>
            <div className="grid grid-2">
              <PersonAnalysis />
              <ObjectAnalysis />
            </div>
            <AIAnalysis />
          </div>
        );

      case 'alerts':
        return (
          <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <AlertCenter />
            <div>
              <EventTimeline />
              <MissionHistory />
            </div>
          </div>
        );

      case 'telemetry':
        return (
          <div>
            <CommunicationStatus />
            <TelemetryViewer />
            <MissionHistory />
          </div>
        );

      case 'ai-analysis':
        return (
          <div>
            <AIAnalysis />
            <div className="grid grid-2">
              <FloodAnalysis />
              <RiskAnalysis />
            </div>
            <PersonAnalysis />
          </div>
        );

      case 'settings':
        return <SettingsPanel />;

      case 'logs':
        return <LogsPanel />;

      case 'devices':
        return <DevicesPanel />;

      default:
        return (
          <div className="card">
            <div className="card-header">
              <span className="card-title">Section Under Development</span>
            </div>
            <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
              This section is being developed
            </div>
          </div>
        );
    }
  };

  return (
    <div className="app-container" style={{ background: 'var(--bg-primary)', minHeight: '100vh' }}>
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <Header 
        onMenuClick={() => setSidebarOpen(true)} 
        userName={userName}
        onLogout={logout}
      />
      <ThreatBanner />
      {renderSection()}
    </div>
  );
};

const App: React.FC = () => {
  return (
    <AppProvider>
      <DashboardContent />
    </AppProvider>
  );
};

export default App;