import { AppState, Person, Alert, TelemetryPacket, DrillScenarioType } from '../types';

export class MockTelemetryService {
  private state: AppState;
  private listeners: Array<(state: AppState) => void> = [];
  private intervalId: ReturnType<typeof setInterval> | null = null;
  private frameCounter = 1275;
  private packetCounter = 1942;
  private activeScenario: DrillScenarioType = 'NOMINAL';
  private alertCounter = 100;
  private scenarioStep = 0;

  constructor(initialState: AppState) {
    this.state = { ...initialState };
  }

  subscribe(listener: (state: AppState) => void) {
    this.listeners.push(listener);
    listener(this.state);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  private notify() {
    this.state = { ...this.state };
    this.listeners.forEach(l => l(this.state));
  }

  start() {
    if (this.intervalId) return;
    this.intervalId = setInterval(() => this.tick(), 1000);
  }

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  setScenario(scenario: DrillScenarioType) {
    this.activeScenario = scenario;
    this.scenarioStep = 0;
    this.applyScenario(scenario);
  }

  private applyScenario(scenario: DrillScenarioType) {
    const flood = { ...this.state.flood };
    const people = [...this.state.people];
    const alerts = [...this.state.alerts];
    const riskHistory = [...this.state.riskHistory];
    const objectCounts = { ...this.state.objectCounts };
    const uav = { ...this.state.uav };
    const asv = { ...this.state.asv };

    switch (scenario) {
      case 'NOMINAL':
        flood.coverage = 25;
        flood.severity = 'LOW';
        flood.affectedZones = ['B2'];
        objectCounts.obstacles = 2;
        objectCounts.boats = 1;
        this.addAlert(alerts, 'INFO', 'System reset to nominal conditions', undefined, undefined);
        break;

      case 'ROOF_REScue':
        flood.coverage = 55;
        flood.severity = 'MEDIUM';
        flood.affectedZones = ['A2', 'B2', 'B3'];
        objectCounts.obstacles = 4;
        // Move people to roof positions
        ['P-004', 'P-005', 'P-007'].forEach((id, i) => {
          const person = people.find(p => p.id === id);
          if (person) {
            person.priority = 'HIGH';
            person.movement = 'STATIONARY';
            person.isolated = true;
            person.distanceToFlood = 10 - i * 3;
          }
        });
        this.addAlert(alerts, 'CRITICAL', 'Multiple persons stranded on rooftops in B2', 'P-004', 'B2');
        this.addAlert(alerts, 'HIGH', 'Roof rescue operation required', 'P-007', 'B3');
        break;

      case 'RISING_WATER':
        flood.coverage = 78;
        flood.severity = 'HIGH';
        flood.affectedZones = ['B1', 'B2', 'B3', 'C1', 'C2', 'C3'];
        objectCounts.obstacles = 6;
        objectCounts.boats = 3;
        this.addAlert(alerts, 'CRITICAL', 'Rapid water level rise detected', undefined, 'B2');
        this.addAlert(alerts, 'WARNING', 'Multiple zones becoming inaccessible', undefined, 'C2');
        break;

      case 'DEBRIS_HAZARD':
        flood.coverage = 45;
        flood.severity = 'MEDIUM';
        flood.affectedZones = ['B3', 'C2', 'C3'];
        objectCounts.obstacles = 12;
        objectCounts.boats = 1;
        this.addAlert(alerts, 'WARNING', 'Heavy debris accumulation in C3', undefined, 'C3');
        this.addAlert(alerts, 'HIGH', 'Debris blocking access route to B3', undefined, 'B3');
        break;

      case 'MULTI_CASUALTY':
        flood.coverage = 65;
        flood.severity = 'HIGH';
        flood.affectedZones = ['B2', 'B3', 'C2', 'C3'];
        objectCounts.obstacles = 5;
        // Many high priority people
        people.forEach(p => {
          if (['P-003', 'P-004', 'P-005', 'P-006', 'P-007', 'P-011'].includes(p.id)) {
            p.priority = 'HIGH';
            p.movement = p.movement === 'MOVING' ? 'STATIONARY' : p.movement;
            p.distanceToFlood = Math.min(p.distanceToFlood, 25);
          }
        });
        this.addAlert(alerts, 'CRITICAL', 'Multiple casualties detected - mass rescue required', 'P-004', 'B2');
        this.addAlert(alerts, 'CRITICAL', '6 high priority persons identified', undefined, undefined);
        break;
    }

    this.state = {
      ...this.state,
      flood,
      people,
      alerts,
      riskHistory,
      objectCounts,
      uav,
      asv,
    };
    this.notify();
  }

  private addAlert(alerts: Alert[], severity: 'CRITICAL' | 'HIGH' | 'WARNING' | 'INFO', message: string, personId?: string, zone?: string) {
    this.alertCounter++;
    alerts.unshift({
      id: `ALT-${this.alertCounter}`,
      severity,
      message,
      time: new Date().toLocaleTimeString(),
      acknowledged: false,
      relatedPersonId: personId,
      relatedZone: zone,
    });
  }

  private tick() {
    this.frameCounter += 28;
    this.packetCounter += 1;
    this.scenarioStep++;
    
    // Scenario-specific updates
    if (this.activeScenario === 'RISING_WATER') {
      const flood = { ...this.state.flood };
      flood.coverage = Math.min(92, flood.coverage + 0.5);
      if (this.scenarioStep % 10 === 0) {
        flood.affectedZones = [...new Set([...flood.affectedZones, 'A1', 'A2', 'A3'])];
        this.addAlert(this.state.alerts, 'WARNING', `Flood coverage now ${flood.coverage.toFixed(1)}%`, undefined, undefined);
      }
      this.state = { ...this.state, flood };
    }

    if (this.activeScenario === 'DEBRIS_HAZARD' && this.scenarioStep % 8 === 0) {
      const objectCounts = { ...this.state.objectCounts, obstacles: this.state.objectCounts.obstacles + 1 };
      this.state = { ...this.state, objectCounts };
    }

    // Update UAV position
    const uav = { ...this.state.uav };
    uav.position = {
      x: uav.position.x + (Math.random() - 0.5) * 10,
      y: uav.position.y + (Math.random() - 0.5) * 10,
    };
    uav.flightPath = [...uav.flightPath.slice(-50), { ...uav.position }];
    uav.battery = Math.max(0, (uav.battery || 100) - 0.01);
    
    // Update ASV position
    const asv = { ...this.state.asv };
    asv.position = {
      x: asv.position.x + (Math.random() - 0.5) * 5,
      y: asv.position.y + (Math.random() - 0.5) * 5,
    };
    
    // Update flood history
    const flood = { ...this.state.flood };
    flood.history = [...flood.history.slice(-20), { time: new Date().toLocaleTimeString().slice(0, 5), coverage: Math.round(flood.coverage * 10) / 10 }];
    
    // Update risk
    const riskScore = Math.min(95, Math.max(20, flood.coverage * 0.8 + (Math.random() * 10)));
    const riskHistory = [...this.state.riskHistory.slice(-20), { 
      time: new Date().toLocaleTimeString().slice(0, 5), 
      score: Math.round(riskScore),
      level: riskScore > 70 ? 'HIGH' as const : riskScore > 40 ? 'MEDIUM' as const : 'LOW' as const
    }];
    
    const peopleHistory = [...this.state.peopleHistory.slice(-20), { 
      time: new Date().toLocaleTimeString().slice(0, 5), 
      count: this.state.people.length 
    }];
    
    const communication = { ...this.state.communication };
    communication.lastPacketTime = 0;
    communication.packetsReceived = this.packetCounter;
    
    const packet: TelemetryPacket = {
      mission_id: 'UAV-001',
      timestamp: this.frameCounter / 30,
      frame: this.frameCounter,
      scene: {
        people: this.state.people.length,
        high_priority: this.state.people.filter(p => p.priority === 'HIGH').length,
        boats: this.state.objectCounts.boats,
        vehicles: 3,
        obstacles: this.state.objectCounts.obstacles,
        flood_percent: Math.round(flood.coverage * 10) / 10,
      },
      risk: { level: riskScore > 70 ? 'HIGH' : riskScore > 40 ? 'MEDIUM' : 'LOW', score: Math.round(riskScore) / 100 },
      zone: { current: uav.currentZone },
    };
    
    const telemetry = [...this.state.telemetry.slice(-50), packet];
    
    const people = this.state.people.map(p => ({
      ...p,
      lastSeen: p.lastSeen + 1,
    }));
    
    this.state = {
      ...this.state,
      uav,
      asv,
      flood,
      riskHistory,
      peopleHistory,
      communication,
      telemetry,
      people,
      objectCounts: { ...this.state.objectCounts },
    };
    
    this.notify();
  }

  acknowledgeAlert(alertId: string) {
    const alerts = this.state.alerts.map(a => 
      a.id === alertId ? { ...a, acknowledged: true } : a
    );
    this.state = { ...this.state, alerts };
    this.notify();
  }

  selectPerson(personId: string | null) {
    this.state = { ...this.state, selectedPersonId: personId };
    this.notify();
  }

  selectZone(zone: string | null) {
    this.state = { ...this.state, selectedZone: zone };
    this.notify();
  }

  setVideoMode(mode: 'RGB' | 'ANALYZED' | 'THERMAL') {
    this.state = { ...this.state, videoMode: mode };
    this.notify();
  }

  getState(): AppState {
    return this.state;
  }
}