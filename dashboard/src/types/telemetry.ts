export type PriorityLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type MovementState = 'STATIONARY' | 'MOVING' | 'LOW MOVEMENT' | 'UNKNOWN';
export type ZoneId = 'A1' | 'A2' | 'A3' | 'B1' | 'B2' | 'B3' | 'C1' | 'C2' | 'C3';
export type ZoneStatus = 'SAFE' | 'FLOODED' | 'OBSTRUCTED' | 'HIGH PRIORITY' | 'UNKNOWN';
export type ConnectionStatus = 'ONLINE' | 'OFFLINE' | 'DEGRADED';
export type AsvMode = 'STANDBY' | 'AUTONOMOUS' | 'RESCUE DISPATCH' | 'MANUAL';
export type MissionState = 'ACTIVE' | 'PAUSED' | 'COMPLETED' | 'EMERGENCY';
export type AlertSeverity = 'INFO' | 'WARNING' | 'HIGH' | 'CRITICAL';

export interface BoundingBox {
  x: number; // 0-1 normalized
  y: number; // 0-1 normalized
  w: number; // 0-1 normalized
  h: number; // 0-1 normalized
}

export interface PersonDetection {
  id: string;
  gridZone: ZoneId;
  normalizedCoords: { x: number; y: number }; // 0 to 1 on tactical map
  videoBbox: BoundingBox; // on UAV video feed
  status: 'Detected' | 'Tracking' | 'Lost Track' | 'Targeted for ASV';
  movement: MovementState;
  priority: PriorityLevel;
  lastSeenSecondsAgo: number;
  detectedAtTimestamp: number;
  confidence: number;
  distanceToFloodMeters: number;
  groupTag?: string;
  notes?: string;
}

export interface DetectedObject {
  id: string;
  type: 'person' | 'car' | 'truck' | 'bus' | 'boat' | 'motorcycle' | 'debris' | 'obstacle';
  gridZone: ZoneId;
  coords: { x: number; y: number };
  videoBbox: BoundingBox;
  confidence: number;
  description: string;
}

export interface FloodData {
  floodDetected: boolean;
  floodedAreaPercent: number;
  severity: PriorityLevel;
  affectedZones: ZoneId[];
  rateOfRiseCmPerHour: number;
  estimatedWaterLevelMeters: number;
  segmentationPolygons: Array<Array<{ x: number; y: number }>>;
}

export interface RiskAnalysis {
  cvDerivedRisk: PriorityLevel;
  riskScore: number; // 0 to 100
  riskFactors: string[];
  systemRecommendation: string;
  detectedSummary: string;
  routeAdvice: string;
}

export interface ZoneInfo {
  id: ZoneId;
  name: string;
  status: ZoneStatus;
  floodCoverage: number; // %
  personCount: number;
  hasObstacle: boolean;
  hasBoat: boolean;
  notes: string;
}

export interface DroneTelemetry {
  connected: boolean;
  batteryPercent: number;
  batteryVoltage: number;
  signalQuality: 'EXCELLENT' | 'GOOD' | 'POOR' | 'LOST';
  signalDbm: number;
  gpsStatus: 'AVAILABLE' | 'UNAVAILABLE' | 'DEGRADED';
  satelliteCount: number;
  currentZone: ZoneId;
  position: { x: number; y: number; lat: number; lon: number };
  altitudeMeters: number;
  speedMps: number;
  headingDegrees: number;
  gimbalPitchDegrees: number;
  rthDistanceMeters: number;
  flightTimeSeconds: number;
}

export interface ASVTelemetry {
  status: ConnectionStatus;
  mode: AsvMode;
  batteryPercent: number;
  signalQuality: 'EXCELLENT' | 'GOOD' | 'DEGRADED' | 'LOST';
  gpsStatus: 'AVAILABLE' | 'UNAVAILABLE';
  currentZone: ZoneId;
  position: { x: number; y: number; lat: number; lon: number };
  headingDegrees: number;
  speedKnots: number;
  waterDepthMeters: number;
  bilgePumpOk: boolean;
  lifebuoyDispenserReady: number; // e.g. 4/4
  targetPersonId?: string;
  assignedWaypoint?: { x: number; y: number; zone: ZoneId };
}

export interface CommunicationTelemetry {
  uavToGround: boolean;
  groundToEsp32: boolean;
  esp32ToAsv: boolean;
  telemetryState: 'LIVE' | 'PAUSED' | 'STALE DATA' | 'COMMUNICATION LOST';
  lastPacketTimestamp: number;
  lastPacketSecondsAgo: number;
  packetsReceived: number;
  packetsLost: number;
  packetLossPercent: number;
  signalRating: 'EXCELLENT' | 'GOOD' | 'FAIR' | 'POOR' | 'CRITICAL';
  rssi: number;
  frequency: string;
}

export interface AlertItem {
  id: string;
  timestamp: string;
  timeEpoch: number;
  severity: AlertSeverity;
  event: string;
  location: ZoneId | 'GLOBAL' | 'SYS';
  acknowledged: boolean;
  source: 'CV_SYSTEM' | 'COMM_LINK' | 'UAV_SENSORS' | 'ASV_TELEMETRY';
}

export interface TimelineEvent {
  id: string;
  timestamp: string;
  category: 'ALL' | 'PEOPLE' | 'FLOOD' | 'RISK' | 'COMMUNICATION' | 'ASV' | 'UAV';
  eventText: string;
  severity: AlertSeverity;
  zone?: ZoneId | 'GLOBAL' | 'SYS';
}

export interface MissionTelemetryPacket {
  missionId: string;
  timestamp: number;
  timestampFormatted: string;
  missionDurationSeconds: number;
  missionState: MissionState;
  peopleCount: number;
  highPriorityCount: number;
  activeTracksCount: number;
  floodedAreaPercent: number;
  riskLevel: PriorityLevel;
  riskScore: number;
  obstacleCount: number;
  boatCount: number;
  vehicleCount: number;
  drone: DroneTelemetry;
  asv: ASVTelemetry;
  comm: CommunicationTelemetry;
  flood: FloodData;
  risk: RiskAnalysis;
  zones: Record<ZoneId, ZoneInfo>;
  persons: PersonDetection[];
  objects: DetectedObject[];
}

export interface MissionHistoryRecord {
  missionId: string;
  title: string;
  date: string;
  durationFormatted: string;
  maxRisk: PriorityLevel;
  peopleDetectedCount: number;
  highPriorityCount: number;
  maxFloodCoveragePercent: number;
  rescuedCount: number;
  commIssuesReported: number;
  status: 'COMPLETED' | 'ARCHIVED' | 'ABORTED';
}
