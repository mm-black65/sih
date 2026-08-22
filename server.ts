import express, { Request, Response } from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';

const app = express();
const PORT = 3000;

// Enable JSON body parsing with large payload support for CV/frames
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// CORS middleware allowing local Python CV & ESP32 bridge tools to POST data
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

// Real-time in-memory state tracking
interface HardwareLinkState {
  cvConnected: boolean;
  cvLastSeen: number;
  cvFps: number;
  esp32Connected: boolean;
  esp32LastSeen: number;
  esp32Port: string;
  commandQueue: Array<{
    id: string;
    type: 'DISPATCH' | 'RTH' | 'ESTOP';
    payload: any;
    timestamp: number;
  }>;
}

const hardwareState: HardwareLinkState = {
  cvConnected: false,
  cvLastSeen: 0,
  cvFps: 0,
  esp32Connected: false,
  esp32LastSeen: 0,
  esp32Port: 'COM3 / /dev/ttyUSB0',
  commandQueue: []
};

// Global telemetry packet store
let currentTelemetryPacket: any = null;
const sseClients: Response[] = [];

// Broadcast helper for Server-Sent Events (SSE)
function broadcastTelemetry(packet: any) {
  currentTelemetryPacket = packet;
  const data = `data: ${JSON.stringify(packet)}\n\n`;
  sseClients.forEach(res => {
    try {
      res.write(data);
    } catch {
      // client disconnected
    }
  });
}

// 1. Health check & status
app.get('/api/health', (req: Request, res: Response) => {
  const now = Date.now();
  const cvActive = now - hardwareState.cvLastSeen < 5000;
  const esp32Active = now - hardwareState.esp32LastSeen < 5000;

  res.json({
    status: 'ok',
    timestamp: now,
    cvBridge: {
      connected: cvActive,
      lastSeenSecondsAgo: hardwareState.cvLastSeen ? Math.round((now - hardwareState.cvLastSeen) / 1000) : null,
      fps: hardwareState.cvFps
    },
    esp32Bridge: {
      connected: esp32Active,
      lastSeenSecondsAgo: hardwareState.esp32LastSeen ? Math.round((now - hardwareState.esp32LastSeen) / 1000) : null,
      port: hardwareState.esp32Port
    },
    activeSseClients: sseClients.length,
    pendingCommandsCount: hardwareState.commandQueue.length
  });
});

// 2. Telemetry SSE stream endpoint (Real-time push to frontend)
app.get('/api/telemetry/stream', (req: Request, res: Response) => {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive'
  });

  res.write(': keepalive\n\n');
  if (currentTelemetryPacket) {
    res.write(`data: ${JSON.stringify(currentTelemetryPacket)}\n\n`);
  }

  sseClients.push(res);

  req.on('close', () => {
    const index = sseClients.indexOf(res);
    if (index !== -1) {
      sseClients.splice(index, 1);
    }
  });
});

// 3. Get / Set Full Telemetry Packet
app.get('/api/telemetry/packet', (req: Request, res: Response) => {
  res.json({
    packet: currentTelemetryPacket,
    hardwareState
  });
});

app.post('/api/telemetry/packet', (req: Request, res: Response) => {
  const packet = req.body;
  if (!packet) {
    return res.status(400).json({ error: 'No packet payload received' });
  }
  broadcastTelemetry(packet);
  res.json({ success: true, timestamp: Date.now() });
});

// 4. CV Analysis Ingestion Endpoint (Python YOLO / OpenCV script)
app.post('/api/telemetry/cv', (req: Request, res: Response) => {
  const cvData = req.body;
  hardwareState.cvConnected = true;
  hardwareState.cvLastSeen = Date.now();
  if (cvData.fps !== undefined) hardwareState.cvFps = cvData.fps;

  // Merge CV payload with existing telemetry
  const basePacket = currentTelemetryPacket || {};
  const persons = cvData.persons || basePacket.persons || [];
  const objects = cvData.objects || basePacket.objects || [];
  const floodArea = cvData.floodedAreaPercent !== undefined ? cvData.floodedAreaPercent : (basePacket.floodedAreaPercent || 0);
  const riskLevel = cvData.riskLevel || basePacket.riskLevel || 'MEDIUM';
  const riskScore = cvData.riskScore || basePacket.riskScore || 50;

  const mergedPacket = {
    ...basePacket,
    timestamp: Date.now(),
    timestampFormatted: new Date().toTimeString().split(' ')[0],
    peopleCount: persons.length,
    highPriorityCount: persons.filter((p: any) => p.priority === 'HIGH' || p.priority === 'CRITICAL').length,
    activeTracksCount: persons.filter((p: any) => (p.lastSeenSecondsAgo || 0) < 5).length,
    floodedAreaPercent: floodArea,
    riskLevel: riskLevel,
    riskScore: riskScore,
    persons: persons,
    objects: objects,
    flood: {
      ...(basePacket.flood || {}),
      floodDetected: floodArea > 5,
      floodedAreaPercent: floodArea,
      severity: riskLevel,
      segmentationPolygons: cvData.segmentationPolygons || basePacket.flood?.segmentationPolygons || []
    },
    risk: {
      ...(basePacket.risk || {}),
      cvDerivedRisk: riskLevel,
      riskScore: riskScore,
      riskFactors: cvData.riskFactors || basePacket.risk?.riskFactors || []
    }
  };

  broadcastTelemetry(mergedPacket);

  res.json({
    success: true,
    message: 'CV data merged and broadcasted',
    receivedPersons: persons.length,
    receivedObjects: objects.length
  });
});

// 5. ESP32 Hardware Telemetry Ingestion Endpoint (Serial bridge or WiFi)
app.post('/api/telemetry/esp32', (req: Request, res: Response) => {
  const espData = req.body;
  hardwareState.esp32Connected = true;
  hardwareState.esp32LastSeen = Date.now();
  if (espData.port) hardwareState.esp32Port = espData.port;

  const basePacket = currentTelemetryPacket || {};

  const mergedPacket = {
    ...basePacket,
    timestamp: Date.now(),
    timestampFormatted: new Date().toTimeString().split(' ')[0],
    drone: {
      ...(basePacket.drone || {}),
      ...(espData.drone || {})
    },
    asv: {
      ...(basePacket.asv || {}),
      ...(espData.asv || {})
    },
    comm: {
      ...(basePacket.comm || {}),
      ...(espData.comm || {}),
      groundToEsp32: true,
      lastPacketTimestamp: Date.now(),
      lastPacketSecondsAgo: 0,
      telemetryState: 'LIVE'
    }
  };

  broadcastTelemetry(mergedPacket);

  res.json({
    success: true,
    message: 'ESP32 telemetry updated',
    pendingCommands: hardwareState.commandQueue.length
  });
});

// 6. Operator Command Endpoints (Dispatched from UI to Hardware)
app.post('/api/command/dispatch', (req: Request, res: Response) => {
  const { personId, zone, targetCoords } = req.body;
  const cmd = {
    id: `CMD-${Date.now()}`,
    type: 'DISPATCH' as const,
    payload: { personId, zone, targetCoords },
    timestamp: Date.now()
  };
  hardwareState.commandQueue.push(cmd);
  res.json({ success: true, command: cmd });
});

app.post('/api/command/rth', (req: Request, res: Response) => {
  const cmd = {
    id: `CMD-${Date.now()}`,
    type: 'RTH' as const,
    payload: { action: 'RETURN_TO_HOME' },
    timestamp: Date.now()
  };
  hardwareState.commandQueue.push(cmd);
  res.json({ success: true, command: cmd });
});

app.post('/api/command/estop', (req: Request, res: Response) => {
  const cmd = {
    id: `CMD-${Date.now()}`,
    type: 'ESTOP' as const,
    payload: { action: 'EMERGENCY_STOP_ALL_THRUSTERS' },
    timestamp: Date.now()
  };
  hardwareState.commandQueue.push(cmd);
  res.json({ success: true, command: cmd });
});

// 7. Read & Clear Pending Commands (Used by Python ESP32 Serial script)
app.get('/api/command/pending', (req: Request, res: Response) => {
  const commands = [...hardwareState.commandQueue];
  if (req.query.clear === 'true') {
    hardwareState.commandQueue = [];
  }
  res.json({ commands });
});

// Vite & Static Asset Handling
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[UAV-ASV Command Server] running on http://localhost:${PORT}`);
  });
}

startServer();
