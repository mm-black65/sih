export type PriorityLevel = 'HIGH' | 'MEDIUM' | 'LOW';
export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type MovementState = 'MOVING' | 'STATIONARY' | 'UNKNOWN';
export type AlertSeverity = 'CRITICAL' | 'HIGH' | 'WARNING' | 'INFO';
export type ConnectionStatus = 'CONNECTED' | 'OFFLINE' | 'STALE';
export type ZoneState = 'SAFE' | 'FLOODED' | 'OBSTRUCTED' | 'HIGH_PRIORITY' | 'UNKNOWN';
export type VideoMode = 'RGB' | 'ANALYZED' | 'THERMAL';

export interface Person {
  id: string;
  zone: string;
  position: { x: number; y: number };
  movement: MovementState;
  priority: PriorityLevel;
  lastSeen: number;
  distanceToFlood: number;
  isolated: boolean;
}

export interface UAVStatus {
  id: string;
  status: 'ONLINE' | 'OFFLINE';
  battery: number | null;
  signal: 'GOOD' | 'WEAK' | 'LOST';
  gps: boolean;
  mission: 'ACTIVE' | 'STANDBY' | 'RETURNING';
  currentZone: string;
  altitude: number | null;
  speed: number | null;
  heading: number | null;
  position: { x: number; y: number };
  flightPath: Array<{ x: number; y: number }>;
}

export interface ASVStatus {
  id: string;
  status: 'ONLINE' | 'OFFLINE';
  battery: number | null;
  signal: 'GOOD' | 'WEAK' | 'LOST';
  gps: boolean;
  mission: 'ACTIVE' | 'STANDBY';
  currentZone: string;
  mode: string;
  position: { x: number; y: number };
}

export interface CommunicationStatus {
  uavToGround: ConnectionStatus;
  groundToESP32: ConnectionStatus;
  esp32ToASV: ConnectionStatus;
  telemetryLive: boolean;
  lastPacketTime: number;
  packetsReceived: number;
  packetsLost: number;
}

export interface FloodData {
  coverage: number;
  severity: 'LOW' | 'MEDIUM' | 'HIGH';
  affectedZones: string[];
  history: Array<{ time: string; coverage: number }>;
}

export interface Alert {
  id: string;
  severity: AlertSeverity;
  message: string;
  time: string;
  acknowledged: boolean;
  relatedPersonId?: string;
  relatedZone?: string;
}

export interface TelemetryPacket {
  mission_id: string;
  timestamp: number;
  frame: number;
  scene: {
    people: number;
    high_priority: number;
    boats: number;
    vehicles: number;
    obstacles: number;
    flood_percent: number;
  };
  risk?: {
    level: RiskLevel;
    score: number;
  };
  zone?: {
    current: string;
  };
}

export interface MissionSummary {
  id: string;
  date: string;
  duration: string;
  peopleDetected: number;
  maxRisk: RiskLevel;
  maxFlood: number;
}

export interface AppState {
  people: Person[];
  uav: UAVStatus;
  asv: ASVStatus;
  communication: CommunicationStatus;
  flood: FloodData;
  alerts: Alert[];
  telemetry: TelemetryPacket[];
  riskHistory: Array<{ time: string; score: number; level: RiskLevel }>;
  peopleHistory: Array<{ time: string; count: number }>;
  objectCounts: { people: number; boats: number; vehicles: number; obstacles: number };
  missions: MissionSummary[];
  selectedPersonId: string | null;
  selectedZone: string | null;
  videoMode: VideoMode;
  isLive: boolean;
  
}
export type DrillScenarioType = 'NOMINAL' | 'ROOF_REScue' | 'RISING_WATER' | 'DEBRIS_HAZARD' | 'MULTI_CASUALTY';

export interface DrillScenario {
  id: DrillScenarioType;
  label: string;
  description: string;
  dangerLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  icon: string;
}