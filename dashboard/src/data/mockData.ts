import { AppState, Person, Alert, UAVStatus, ASVStatus, CommunicationStatus, FloodData } from '../types';

export const initialPeople: Person[] = [
  { id: 'P-001', zone: 'A1', position: { x: 120, y: 80 }, movement: 'MOVING', priority: 'LOW', lastSeen: 2, distanceToFlood: 150, isolated: false },
  { id: 'P-002', zone: 'A2', position: { x: 250, y: 100 }, movement: 'STATIONARY', priority: 'LOW', lastSeen: 3, distanceToFlood: 200, isolated: false },
  { id: 'P-003', zone: 'B1', position: { x: 100, y: 180 }, movement: 'MOVING', priority: 'MEDIUM', lastSeen: 1, distanceToFlood: 80, isolated: false },
  { id: 'P-004', zone: 'B2', position: { x: 280, y: 200 }, movement: 'STATIONARY', priority: 'HIGH', lastSeen: 4, distanceToFlood: 20, isolated: true },
  { id: 'P-005', zone: 'B2', position: { x: 310, y: 220 }, movement: 'STATIONARY', priority: 'HIGH', lastSeen: 5, distanceToFlood: 15, isolated: true },
  { id: 'P-006', zone: 'B3', position: { x: 400, y: 190 }, movement: 'MOVING', priority: 'MEDIUM', lastSeen: 2, distanceToFlood: 60, isolated: false },
  { id: 'P-007', zone: 'B3', position: { x: 430, y: 210 }, movement: 'UNKNOWN', priority: 'HIGH', lastSeen: 6, distanceToFlood: 10, isolated: true },
  { id: 'P-008', zone: 'C1', position: { x: 90, y: 320 }, movement: 'MOVING', priority: 'LOW', lastSeen: 3, distanceToFlood: 250, isolated: false },
  { id: 'P-009', zone: 'C2', position: { x: 260, y: 340 }, movement: 'STATIONARY', priority: 'MEDIUM', lastSeen: 4, distanceToFlood: 100, isolated: false },
  { id: 'P-010', zone: 'C2', position: { x: 290, y: 360 }, movement: 'MOVING', priority: 'LOW', lastSeen: 1, distanceToFlood: 120, isolated: false },
  { id: 'P-011', zone: 'C3', position: { x: 420, y: 330 }, movement: 'STATIONARY', priority: 'MEDIUM', lastSeen: 7, distanceToFlood: 50, isolated: true },
  { id: 'P-012', zone: 'C3', position: { x: 450, y: 350 }, movement: 'MOVING', priority: 'LOW', lastSeen: 2, distanceToFlood: 70, isolated: false },
];

export const initialUAV: UAVStatus = {
  id: 'UAV-001',
  status: 'ONLINE',
  battery: 82,
  signal: 'GOOD',
  gps: true,
  mission: 'ACTIVE',
  currentZone: 'B2',
  altitude: null,
  speed: null,
  heading: null,
  position: { x: 280, y: 200 },
  flightPath: [
    { x: 100, y: 100 },
    { x: 180, y: 150 },
    { x: 250, y: 180 },
    { x: 280, y: 200 },
  ],
};

export const initialASV: ASVStatus = {
  id: 'ASV-001',
  status: 'ONLINE',
  battery: null,
  signal: 'GOOD',
  gps: true,
  mission: 'STANDBY',
  currentZone: 'N/A',
  mode: 'STANDBY',
  position: { x: 150, y: 300 },
};

export const initialCommunication: CommunicationStatus = {
  uavToGround: 'CONNECTED',
  groundToESP32: 'CONNECTED',
  esp32ToASV: 'CONNECTED',
  telemetryLive: true,
  lastPacketTime: 2,
  packetsReceived: 1942,
  packetsLost: 12,
};

export const initialFlood: FloodData = {
  coverage: 67.4,
  severity: 'HIGH',
  affectedZones: ['B2', 'B3', 'C2', 'C3'],
  history: [
    { time: '10:30', coverage: 42 },
    { time: '10:31', coverage: 49 },
    { time: '10:32', coverage: 58 },
    { time: '10:33', coverage: 67 },
    { time: '10:34', coverage: 67.4 },
  ],
};

export const initialAlerts: Alert[] = [
  { id: 'ALT-001', severity: 'CRITICAL', message: 'Person P-007 detected in B2 - High priority', time: '10:32:14', acknowledged: false, relatedPersonId: 'P-007', relatedZone: 'B2' },
  { id: 'ALT-002', severity: 'WARNING', message: 'Flood coverage increased to 67%', time: '10:32:20', acknowledged: false, relatedZone: 'B2' },
  { id: 'ALT-003', severity: 'WARNING', message: 'Obstacle detected in C3', time: '10:32:25', acknowledged: false, relatedZone: 'C3' },
  { id: 'ALT-004', severity: 'INFO', message: 'Boat detected in B3', time: '10:32:30', acknowledged: false, relatedZone: 'B3' },
];

export const initialTelemetry: TelemetryPacket[] = [
  {
    mission_id: 'UAV-001',
    timestamp: 42.52,
    frame: 1275,
    scene: { people: 12, high_priority: 3, boats: 2, vehicles: 3, obstacles: 5, flood_percent: 67.4 },
    risk: { level: 'HIGH', score: 0.82 },
    zone: { current: 'B2' },
  },
];

export const initialRiskHistory = [
  { time: '10:30', score: 42, level: 'MEDIUM' as const },
  { time: '10:31', score: 51, level: 'MEDIUM' as const },
  { time: '10:32', score: 67, level: 'HIGH' as const },
  { time: '10:33', score: 82, level: 'HIGH' as const },
];

export const initialPeopleHistory = [
  { time: '10:30', count: 5 },
  { time: '10:31', count: 7 },
  { time: '10:32', count: 9 },
  { time: '10:33', count: 12 },
];

export const initialMissions = [
  { id: 'UAV-001', date: '22 Aug 2026', duration: '18 min', peopleDetected: 32, maxRisk: 'HIGH' as const, maxFlood: 71 },
  { id: 'UAV-002', date: '21 Aug 2026', duration: '25 min', peopleDetected: 18, maxRisk: 'MEDIUM' as const, maxFlood: 45 },
  { id: 'UAV-003', date: '20 Aug 2026', duration: '12 min', peopleDetected: 8, maxRisk: 'LOW' as const, maxFlood: 22 },
];

export const initialAppState: AppState = {
  people: initialPeople,
  uav: initialUAV,
  asv: initialASV,
  communication: initialCommunication,
  flood: initialFlood,
  alerts: initialAlerts,
  telemetry: initialTelemetry,
  riskHistory: initialRiskHistory,
  peopleHistory: initialPeopleHistory,
  objectCounts: { people: 12, boats: 2, vehicles: 3, obstacles: 5 },
  missions: initialMissions,
  selectedPersonId: null,
  selectedZone: null,
  videoMode: 'ANALYZED',
  isLive: true,
};