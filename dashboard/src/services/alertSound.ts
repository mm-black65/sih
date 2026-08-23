let audioContext: AudioContext | null = null;

function getAudioContext(): AudioContext {
  if (!audioContext) {
    audioContext = new (window.AudioContext ||
      (window as any).webkitAudioContext)();
  }

  if (audioContext.state === 'suspended') {
    audioContext.resume();
  }

  return audioContext;
}

// Master gain node for volume control
let masterGain: GainNode | null = null;

function getMasterGain(): GainNode {
  const ctx = getAudioContext();

  if (!masterGain) {
    masterGain = ctx.createGain();
    masterGain.connect(ctx.destination);
    masterGain.gain.value = 0.5;
  }

  return masterGain;
}

// Helper to create oscillator with envelope
function playTone(
  frequency: number,
  duration: number,
  volume: number = 0.3,
  type: OscillatorType = 'sine',
  startTime: number = 0,
  frequencyEnd?: number
) {
  const ctx = getAudioContext();
  const master = getMasterGain();

  const oscillator = ctx.createOscillator();
  const gainNode = ctx.createGain();

  oscillator.connect(gainNode);
  gainNode.connect(master);

  oscillator.type = type;

  const start = ctx.currentTime + startTime;
  const end = start + duration;

  oscillator.frequency.setValueAtTime(frequency, start);

  if (frequencyEnd) {
    oscillator.frequency.exponentialRampToValueAtTime(
      frequencyEnd,
      end
    );
  }

  // Attack
  gainNode.gain.setValueAtTime(0.001, start);
  gainNode.gain.exponentialRampToValueAtTime(
    volume,
    start + 0.01
  );

  // Sustain
  gainNode.gain.setValueAtTime(
    volume,
    start + duration * 0.7
  );

  // Release
  gainNode.gain.exponentialRampToValueAtTime(
    0.001,
    end
  );

  oscillator.start(start);
  oscillator.stop(end + 0.05);
}

// Helper for siren sweep
function playSiren(
  startFreq: number,
  endFreq: number,
  duration: number,
  volume: number = 0.25,
  type: OscillatorType = 'sawtooth',
  delay: number = 0
) {
  const ctx = getAudioContext();
  const master = getMasterGain();

  const oscillator = ctx.createOscillator();
  const gainNode = ctx.createGain();
  const filter = ctx.createBiquadFilter();

  oscillator.connect(filter);
  filter.connect(gainNode);
  gainNode.connect(master);

  oscillator.type = type;

  filter.type = 'bandpass';
  filter.frequency.value = (startFreq + endFreq) / 2;
  filter.Q.value = 1;

  const startTime = ctx.currentTime + delay;
  const endTime = startTime + duration;

  oscillator.frequency.setValueAtTime(
    startFreq,
    startTime
  );

  oscillator.frequency.linearRampToValueAtTime(
    endFreq,
    endTime
  );

  gainNode.gain.setValueAtTime(0.001, startTime);

  gainNode.gain.exponentialRampToValueAtTime(
    volume,
    startTime + 0.05
  );

  gainNode.gain.setValueAtTime(
    volume,
    startTime + duration * 0.6
  );

  gainNode.gain.exponentialRampToValueAtTime(
    0.001,
    endTime
  );

  oscillator.start(startTime);
  oscillator.stop(endTime + 0.05);
}

// ============================================================
// CRITICAL ALERT
// Cinematic disaster / command-center style alarm
// ============================================================
export function playCriticalAlert() {
  console.log('🔴 Playing CRITICAL alert sound');

  const ctx = getAudioContext();
  const master = getMasterGain();

  const now = ctx.currentTime;

  // ----------------------------------------------------------
  // 1. HUGE LOW-FREQUENCY IMPACT
  // ----------------------------------------------------------
  const impact = ctx.createOscillator();
  const impactGain = ctx.createGain();

  impact.type = 'sine';

  impact.frequency.setValueAtTime(
    120,
    now
  );

  impact.frequency.exponentialRampToValueAtTime(
    32,
    now + 0.9
  );

  impactGain.gain.setValueAtTime(
    0.001,
    now
  );

  impactGain.gain.exponentialRampToValueAtTime(
    0.85,
    now + 0.015
  );

  impactGain.gain.exponentialRampToValueAtTime(
    0.001,
    now + 1.0
  );

  impact.connect(impactGain);
  impactGain.connect(master);

  impact.start(now);
  impact.stop(now + 1.05);

  // ----------------------------------------------------------
  // 2. SECONDARY IMPACT / BRAAAM
  // ----------------------------------------------------------
  const braam = ctx.createOscillator();
  const braamGain = ctx.createGain();
  const braamFilter = ctx.createBiquadFilter();

  braam.type = 'sawtooth';

  braam.frequency.setValueAtTime(
    75,
    now + 0.08
  );

  braam.frequency.exponentialRampToValueAtTime(
    28,
    now + 1.8
  );

  braamFilter.type = 'lowpass';
  braamFilter.frequency.setValueAtTime(
    700,
    now + 0.08
  );

  braamFilter.frequency.exponentialRampToValueAtTime(
    120,
    now + 1.8
  );

  braamGain.gain.setValueAtTime(
    0.001,
    now + 0.08
  );

  braamGain.gain.exponentialRampToValueAtTime(
    0.35,
    now + 0.12
  );

  braamGain.gain.exponentialRampToValueAtTime(
    0.001,
    now + 1.8
  );

  braam.connect(braamFilter);
  braamFilter.connect(braamGain);
  braamGain.connect(master);

  braam.start(now + 0.08);
  braam.stop(now + 1.85);

  // ----------------------------------------------------------
  // 3. DEEP RUMBLE
  // ----------------------------------------------------------
  const rumble = ctx.createOscillator();
  const rumbleGain = ctx.createGain();

  rumble.type = 'sine';

  rumble.frequency.setValueAtTime(
    42,
    now
  );

  rumble.frequency.linearRampToValueAtTime(
    25,
    now + 4
  );

  rumbleGain.gain.setValueAtTime(
    0.001,
    now
  );

  rumbleGain.gain.exponentialRampToValueAtTime(
    0.32,
    now + 0.3
  );

  rumbleGain.gain.setValueAtTime(
    0.32,
    now + 2.8
  );

  rumbleGain.gain.exponentialRampToValueAtTime(
    0.001,
    now + 4
  );

  rumble.connect(rumbleGain);
  rumbleGain.connect(master);

  rumble.start(now);
  rumble.stop(now + 4.05);

  // ----------------------------------------------------------
  // 4. CINEMATIC RISING ALARM
  // ----------------------------------------------------------
  const alarm = ctx.createOscillator();
  const alarmGain = ctx.createGain();
  const alarmFilter = ctx.createBiquadFilter();

  alarm.type = 'sawtooth';

  alarmFilter.type = 'lowpass';
  alarmFilter.frequency.setValueAtTime(
    1200,
    now + 0.35
  );

  alarmFilter.frequency.linearRampToValueAtTime(
    3000,
    now + 2.5
  );

  alarmFilter.Q.value = 2.5;

  alarm.frequency.setValueAtTime(
    180,
    now + 0.35
  );

  alarm.frequency.exponentialRampToValueAtTime(
    950,
    now + 1.4
  );

  alarm.frequency.exponentialRampToValueAtTime(
    280,
    now + 2.0
  );

  alarm.frequency.exponentialRampToValueAtTime(
    1300,
    now + 3.0
  );

  alarm.frequency.exponentialRampToValueAtTime(
    500,
    now + 3.5
  );

  alarmGain.gain.setValueAtTime(
    0.001,
    now + 0.3
  );

  alarmGain.gain.exponentialRampToValueAtTime(
    0.22,
    now + 0.5
  );

  alarmGain.gain.setValueAtTime(
    0.22,
    now + 2.8
  );

  alarmGain.gain.exponentialRampToValueAtTime(
    0.001,
    now + 3.7
  );

  alarm.connect(alarmFilter);
  alarmFilter.connect(alarmGain);
  alarmGain.connect(master);

  alarm.start(now + 0.3);
  alarm.stop(now + 3.75);

  // ----------------------------------------------------------
  // 5. DEEP WARNING PULSES
  // ----------------------------------------------------------
  playTone(
    85,
    0.32,
    0.38,
    'square',
    0.75
  );

  playTone(
    70,
    0.32,
    0.38,
    'square',
    1.35
  );

  playTone(
    85,
    0.32,
    0.38,
    'square',
    1.95
  );

  playTone(
    65,
    0.4,
    0.42,
    'square',
    2.55
  );

  // ----------------------------------------------------------
  // 6. HIGH-FREQUENCY EMERGENCY LAYER
  // ----------------------------------------------------------
  playSiren(
    500,
    1200,
    0.65,
    0.16,
    'square',
    0.4
  );

  playSiren(
    1200,
    500,
    0.65,
    0.16,
    'square',
    1.05
  );

  playSiren(
    500,
    1400,
    0.65,
    0.16,
    'square',
    1.7
  );

  playSiren(
    1400,
    550,
    0.65,
    0.16,
    'square',
    2.35
  );

  // ----------------------------------------------------------
  // 7. FINAL MASSIVE IMPACT
  // ----------------------------------------------------------
  const finalHit = ctx.createOscillator();
  const finalGain = ctx.createGain();

  finalHit.type = 'sine';

  finalHit.frequency.setValueAtTime(
    100,
    now + 3.25
  );

  finalHit.frequency.exponentialRampToValueAtTime(
    24,
    now + 4.1
  );

  finalGain.gain.setValueAtTime(
    0.001,
    now + 3.25
  );

  finalGain.gain.exponentialRampToValueAtTime(
    0.75,
    now + 3.28
  );

  finalGain.gain.exponentialRampToValueAtTime(
    0.001,
    now + 4.1
  );

  finalHit.connect(finalGain);
  finalGain.connect(master);

  finalHit.start(now + 3.25);
  finalHit.stop(now + 4.15);

  // ----------------------------------------------------------
  // 8. FINAL HIGH IMPACT TONE
  // ----------------------------------------------------------
  playTone(
    55,
    0.7,
    0.32,
    'sine',
    3.25,
    25
  );
}

// ============================================================
// HIGH ALERT - Urgent warning klaxon
// ============================================================
export function playHighAlert() {
  console.log('🟠 Playing HIGH alert sound');

  // Klaxon-style horn sound
  playTone(440, 0.3, 0.3, 'square', 0);
  playTone(440, 0.3, 0.3, 'square', 0.35);
  playTone(554, 0.3, 0.3, 'square', 0.7);
  playTone(440, 0.3, 0.3, 'square', 1.05);

  // Add harmonic richness
  playTone(880, 0.25, 0.15, 'sine', 0);
  playTone(880, 0.25, 0.15, 'sine', 0.35);
  playTone(1108, 0.25, 0.15, 'sine', 0.7);
  playTone(880, 0.25, 0.15, 'sine', 1.05);
}

// ============================================================
// WARNING ALERT - Attention-getting chime
// ============================================================
export function playWarningAlert() {
  console.log('🟡 Playing WARNING alert sound');

  // Triple ascending chime
  playTone(
    523,
    0.2,
    0.3,
    'sine',
    0
  );

  playTone(
    659,
    0.2,
    0.3,
    'sine',
    0.2
  );

  playTone(
    784,
    0.3,
    0.3,
    'sine',
    0.4
  );

  // Add slight buzz for urgency
  playTone(
    523,
    0.15,
    0.1,
    'sawtooth',
    0
  );

  playTone(
    659,
    0.15,
    0.1,
    'sawtooth',
    0.2
  );

  playTone(
    784,
    0.2,
    0.1,
    'sawtooth',
    0.4
  );
}

// ============================================================
// INFO ALERT - Soft notification
// ============================================================
export function playInfoAlert() {
  console.log('🔵 Playing INFO alert sound');

  // Gentle two-tone notification
  playTone(
    660,
    0.15,
    0.2,
    'sine',
    0
  );

  playTone(
    880,
    0.2,
    0.2,
    'sine',
    0.15
  );
}

// ============================================================
// Dispatch success - Positive confirmation
// ============================================================
export function playDispatchSuccess() {
  console.log('✅ Playing dispatch success sound');

  // Upbeat confirmation melody
  playTone(
    523,
    0.15,
    0.25,
    'sine',
    0
  );

  playTone(
    659,
    0.15,
    0.25,
    'sine',
    0.15
  );

  playTone(
    784,
    0.15,
    0.25,
    'sine',
    0.3
  );

  playTone(
    1047,
    0.35,
    0.3,
    'sine',
    0.45
  );

  // Add sparkle
  playTone(
    1568,
    0.2,
    0.1,
    'sine',
    0.45
  );
}

// ============================================================
// Mission pause - Neutral transition
// ============================================================
export function playPauseSound() {
  console.log('⏸ Playing pause sound');

  // Descending two-tone
  playTone(
    784,
    0.15,
    0.25,
    'sine',
    0
  );

  playTone(
    523,
    0.25,
    0.25,
    'sine',
    0.15
  );
}

// ============================================================
// Mission resume - Positive transition
// ============================================================
export function playResumeSound() {
  console.log('▶ Playing resume sound');

  // Ascending two-tone
  playTone(
    523,
    0.15,
    0.25,
    'sine',
    0
  );

  playTone(
    784,
    0.25,
    0.25,
    'sine',
    0.15
  );
}

// ============================================================
// Emergency stop - Harsh alarm
// ============================================================
export function playEmergencyStopSound() {
  console.log('🛑 Playing EMERGENCY STOP sound');

  // Harsh descending alarm
  playSiren(
    1200,
    200,
    0.8,
    0.35,
    'sawtooth',
    0
  );

  // Repeated warning beeps
  playTone(
    200,
    0.2,
    0.3,
    'square',
    0.8
  );

  playTone(
    200,
    0.2,
    0.3,
    'square',
    1.05
  );

  playTone(
    200,
    0.2,
    0.3,
    'square',
    1.3
  );

  // Low rumble
  playTone(
    80,
    0.5,
    0.25,
    'sine',
    0.8
  );
}

// ============================================================
// Person detected - Subtle notification
// ============================================================
export function playPersonDetectedSound() {
  console.log('👤 Playing person detected sound');

  // Soft two-tone
  playTone(
    440,
    0.12,
    0.2,
    'sine',
    0
  );

  playTone(
    554,
    0.15,
    0.2,
    'sine',
    0.12
  );
}

// ============================================================
// Flood warning - Rising urgency
// ============================================================
export function playFloodWarningSound() {
  console.log('🌊 Playing flood warning sound');

  // Rising sweep
  playSiren(
    300,
    600,
    0.5,
    0.25,
    'sine',
    0
  );

  playSiren(
    400,
    800,
    0.5,
    0.25,
    'sine',
    0.5
  );
}

// ============================================================
// Communication lost - Error sound
// ============================================================
export function playCommunicationLostSound() {
  console.log('📡 Playing communication lost sound');

  // Static-like noise burst
  const ctx = getAudioContext();
  const master = getMasterGain();

  const bufferSize = ctx.sampleRate * 0.3;

  const buffer = ctx.createBuffer(
    1,
    bufferSize,
    ctx.sampleRate
  );

  const data = buffer.getChannelData(0);

  for (let i = 0; i < bufferSize; i++) {
    data[i] =
      (Math.random() * 2 - 1) *
      Math.pow(1 - i / bufferSize, 2);
  }

  const source = ctx.createBufferSource();

  source.buffer = buffer;
  source.connect(master);

  source.start();
}

// ============================================================
// Test all sounds
// ============================================================
export function testAllSounds() {
  console.log('🎵 Testing all alert sounds...');

  setTimeout(
    () => playInfoAlert(),
    500
  );

  setTimeout(
    () => playPersonDetectedSound(),
    1500
  );

  setTimeout(
    () => playWarningAlert(),
    2500
  );

  setTimeout(
    () => playHighAlert(),
    3500
  );

  setTimeout(
    () => playCriticalAlert(),
    5000
  );

  setTimeout(
    () => playDispatchSuccess(),
    7500
  );

  setTimeout(
    () => playEmergencyStopSound(),
    8500
  );
}

// ============================================================
// Set master volume (0.0 to 1.0)
// ============================================================
export function setMasterVolume(
  volume: number
) {
  const master = getMasterGain();

  master.gain.value = Math.max(
    0,
    Math.min(1, volume)
  );
}

// ============================================================
// Mute / unmute
// ============================================================
export function toggleMute(): boolean {
  const master = getMasterGain();

  if (master.gain.value === 0) {
    master.gain.value = 0.5;
    return false;
  } else {
    master.gain.value = 0;
    return true;
  }
}