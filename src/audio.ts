// Procedural Atmospheric Audio Engine for DELA using Web Audio API

class DelaAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  
  // Audio sources
  private droneOsc1: OscillatorNode | null = null;
  private droneOsc2: OscillatorNode | null = null;
  private droneGain: GainNode | null = null;
  
  private windNoise: AudioWorkletNode | ScriptProcessorNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;

  private waveNoise: ScriptProcessorNode | null = null;
  private waveFilter: BiquadFilterNode | null = null;
  private waveGain: GainNode | null = null;

  // LFOs for sweep
  private lfoWave: OscillatorNode | null = null;
  private lfoWind: OscillatorNode | null = null;

  private intervalBells: any = null;
  private isMuted: boolean = false;
  private currentLocation: string = "Misty Borderlands";

  constructor() {}

  // Initialize the Web Audio Context (must be triggered by user action)
  public start() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") {
        this.ctx.resume();
      }
      return;
    }

    try {
      const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioCtxClass();
      
      // Master Gain
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : 0.35, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      // 1. Setup Deep Drone
      this.droneGain = this.ctx.createGain();
      this.droneGain.gain.setValueAtTime(0.12, this.ctx.currentTime);
      this.droneGain.connect(this.masterGain);

      this.droneOsc1 = this.ctx.createOscillator();
      this.droneOsc1.type = "triangle";
      this.droneOsc1.frequency.setValueAtTime(55, this.ctx.currentTime); // Low A

      this.droneOsc2 = this.ctx.createOscillator();
      this.droneOsc2.type = "sine";
      this.droneOsc2.frequency.setValueAtTime(82.4, this.ctx.currentTime); // Low E (perfect fifth)

      // Low pass filter for warm, heavy tone
      const droneFilter = this.ctx.createBiquadFilter();
      droneFilter.type = "lowpass";
      droneFilter.frequency.setValueAtTime(150, this.ctx.currentTime);

      this.droneOsc1.connect(droneFilter);
      this.droneOsc2.connect(droneFilter);
      droneFilter.connect(this.droneGain);

      this.droneOsc1.start();
      this.droneOsc2.start();

      // 2. Setup Noise generators for Wind and Waves
      this.setupNoiseGenerators();

      // 3. Setup Shimmering Bells
      this.startBellsScheduler();

      // 4. Adapt to initial location
      this.updateLocationSynth(this.currentLocation);

      console.log("DELA Audio Engine successfully initialized.");
    } catch (e) {
      console.error("Web Audio API not supported or failed to initialize:", e);
    }
  }

  // Create pinkish noise for waves and winds
  private setupNoiseGenerators() {
    if (!this.ctx || !this.masterGain) return;

    const bufferSize = 4 * this.ctx.sampleRate;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);

    // Generate white/pink filtered noise
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      // Pink noise filter approximation
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      output[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
      output[i] *= 0.11; // scale down
      b6 = white * 0.115926;
    }

    // 2a. Wind Channel
    const windSource = this.ctx.createBufferSource();
    windSource.buffer = noiseBuffer;
    windSource.loop = true;

    this.windFilter = this.ctx.createBiquadFilter();
    this.windFilter.type = "bandpass";
    this.windFilter.Q.setValueAtTime(1.5, this.ctx.currentTime);
    this.windFilter.frequency.setValueAtTime(350, this.ctx.currentTime);

    this.windGain = this.ctx.createGain();
    this.windGain.gain.setValueAtTime(0.04, this.ctx.currentTime);

    windSource.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.masterGain);

    windSource.start();

    // Wind LFO to sweep filter frequency (cold mountain breezes)
    this.lfoWind = this.ctx.createOscillator();
    this.lfoWind.frequency.setValueAtTime(0.05, this.ctx.currentTime); // very slow sweep (20s cycle)
    const lfoWindGain = this.ctx.createGain();
    lfoWindGain.gain.setValueAtTime(150, this.ctx.currentTime); // sweep range +-150Hz

    this.lfoWind.connect(lfoWindGain);
    lfoWindGain.connect(this.windFilter.frequency);
    this.lfoWind.start();

    // 2b. Wave Channel (For coastal shores)
    const waveSource = this.ctx.createBufferSource();
    waveSource.buffer = noiseBuffer;
    waveSource.loop = true;

    this.waveFilter = this.ctx.createBiquadFilter();
    this.waveFilter.type = "lowpass";
    this.waveFilter.frequency.setValueAtTime(250, this.ctx.currentTime);

    this.waveGain = this.ctx.createGain();
    this.waveGain.gain.setValueAtTime(0.0, this.ctx.currentTime); // start silent

    waveSource.connect(this.waveFilter);
    this.waveFilter.connect(this.waveGain);
    this.waveGain.connect(this.masterGain);

    waveSource.start();

    // Wave LFO to simulate rhythmic ocean wash
    this.lfoWave = this.ctx.createOscillator();
    this.lfoWave.frequency.setValueAtTime(0.08, this.ctx.currentTime); // 12 second ocean waves cycle
    const lfoWaveGain = this.ctx.createGain();
    lfoWaveGain.gain.setValueAtTime(0.03, this.ctx.currentTime); // swing amplitude

    this.lfoWave.connect(lfoWaveGain);
    lfoWaveGain.connect(this.waveGain.gain);
    this.lfoWave.start();
  }

  // Periodic scheduling of warm pentatonic bell tones (celestial stones/runes)
  private startBellsScheduler() {
    if (this.intervalBells) clearInterval(this.intervalBells);

    const pentatonicScale = [220, 246.94, 277.18, 329.63, 369.99, 440, 493.88, 554.37, 659.25, 739.99]; // A minor pentatonic freqs

    this.intervalBells = setInterval(() => {
      if (!this.ctx || this.isMuted || this.ctx.state === "suspended") return;
      
      // Determine frequency based on location (ruins/stones have frequent chimes, shore has less)
      let probability = 0.3;
      if (this.currentLocation.toLowerCase().includes("circle") || this.currentLocation.toLowerCase().includes("stone")) {
        probability = 0.75;
      } else if (this.currentLocation.toLowerCase().includes("border") || this.currentLocation.toLowerCase().includes("shore")) {
        probability = 0.15;
      }

      if (Math.random() > probability) return;

      const randomNote = pentatonicScale[Math.floor(Math.random() * pentatonicScale.length)];
      this.playBell(randomNote);
    }, 2800);
  }

  // Generate a soft bell synthesizer node
  private playBell(frequency: number) {
    if (!this.ctx || !this.masterGain) return;

    const bellOsc = this.ctx.createOscillator();
    const bellGain = this.ctx.createGain();
    
    bellOsc.type = "sine";
    bellOsc.frequency.setValueAtTime(frequency, this.ctx.currentTime);

    // Harmonic bell overtone (subtle chime)
    const overtoneOsc = this.ctx.createOscillator();
    const overtoneGain = this.ctx.createGain();
    overtoneOsc.type = "sine";
    overtoneOsc.frequency.setValueAtTime(frequency * 1.5, this.ctx.currentTime);

    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(800, this.ctx.currentTime);

    bellGain.gain.setValueAtTime(0, this.ctx.currentTime);
    bellGain.gain.linearRampToValueAtTime(0.035, this.ctx.currentTime + 0.1);
    bellGain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 4.5); // long decay

    overtoneGain.gain.setValueAtTime(0, this.ctx.currentTime);
    overtoneGain.gain.linearRampToValueAtTime(0.015, this.ctx.currentTime + 0.05);
    overtoneGain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 1.8);

    bellOsc.connect(filter);
    overtoneOsc.connect(filter);
    filter.connect(bellGain);
    bellGain.connect(this.masterGain);

    bellOsc.start();
    overtoneOsc.start();

    bellOsc.stop(this.ctx.currentTime + 5);
    overtoneOsc.stop(this.ctx.currentTime + 2.5);
  }

  // Synthesize a brief positive chime SFX when gaining an item
  public playItemFoundSFX() {
    if (!this.ctx || this.isMuted || this.ctx.state === "suspended") return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(440, now); // A4
    osc.frequency.setValueAtTime(554.37, now + 0.12); // C#5
    osc.frequency.setValueAtTime(659.25, now + 0.24); // E5
    osc.frequency.setValueAtTime(880, now + 0.36); // A5

    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.8);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 1.0);
  }

  // Synthesize a brief low, eerie sound when taking damage
  public playDamageSFX() {
    if (!this.ctx || this.isMuted || this.ctx.state === "suspended") return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const subOsc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.linearRampToValueAtTime(60, now + 0.4);

    subOsc.type = "sine";
    subOsc.frequency.setValueAtTime(58, now);

    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(200, now);

    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);

    osc.connect(filter);
    subOsc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    subOsc.start(now);
    osc.stop(now + 0.7);
    subOsc.stop(now + 0.7);
  }

  // Change synthesizer layers based on the current area of Dela
  public setLocation(locationName: string) {
    this.currentLocation = locationName;
    if (!this.ctx) return;
    this.updateLocationSynth(locationName);
  }

  private updateLocationSynth(location: string) {
    if (!this.ctx) return;
    const loc = location.toLowerCase();

    const now = this.ctx.currentTime;

    // Fade active nodes based on location context
    if (loc.includes("border") || loc.includes("shore") || loc.includes("sea") || loc.includes("water") || loc.includes("bay")) {
      // Coastline layout: waves active, wind quiet, drone warm
      if (this.waveGain) this.waveGain.gain.setTargetAtTime(0.05, now, 2);
      if (this.windGain) this.windGain.gain.setTargetAtTime(0.01, now, 3);
      if (this.droneGain) {
        this.droneGain.gain.setTargetAtTime(0.12, now, 4);
        if (this.droneOsc1) this.droneOsc1.frequency.setTargetAtTime(55, now, 5); // Low A
        if (this.droneOsc2) this.droneOsc2.frequency.setTargetAtTime(82.4, now, 5); // Low E
      }
    } else if (loc.includes("ridge") || loc.includes("mountain") || loc.includes("highland") || loc.includes("pass") || loc.includes("cliff")) {
      // Highlands layout: strong whistling winds, wave noise muted, epic fifth-interval drone
      if (this.waveGain) this.waveGain.gain.setTargetAtTime(0.0, now, 2);
      if (this.windGain) this.windGain.gain.setTargetAtTime(0.07, now, 3);
      if (this.droneGain) {
        this.droneGain.gain.setTargetAtTime(0.15, now, 4);
        if (this.droneOsc1) this.droneOsc1.frequency.setTargetAtTime(73.4, now, 5); // Low D
        if (this.droneOsc2) this.droneOsc2.frequency.setTargetAtTime(110, now, 5); // Low A
      }
    } else if (loc.includes("circle") || loc.includes("stone") || loc.includes("ruin") || loc.includes("altar") || loc.includes("temple")) {
      // Monolithic stones: completely still winds, bright harmonics, ethereal minor sixth chord drone
      if (this.waveGain) this.waveGain.gain.setTargetAtTime(0.0, now, 3);
      if (this.windGain) this.windGain.gain.setTargetAtTime(0.005, now, 2);
      if (this.droneGain) {
        this.droneGain.gain.setTargetAtTime(0.1, now, 5);
        if (this.droneOsc1) this.droneOsc1.frequency.setTargetAtTime(43.7, now, 5); // Low F (Ethereal feeling)
        if (this.droneOsc2) this.droneOsc2.frequency.setTargetAtTime(87.3, now, 5); // F octave
      }
    } else {
      // Generic interior lands: balanced winds, mystery chord
      if (this.waveGain) this.waveGain.gain.setTargetAtTime(0.01, now, 3);
      if (this.windGain) this.windGain.gain.setTargetAtTime(0.03, now, 3);
      if (this.droneGain) {
        this.droneGain.gain.setTargetAtTime(0.12, now, 4);
        if (this.droneOsc1) this.droneOsc1.frequency.setTargetAtTime(65.4, now, 5); // Low C
        if (this.droneOsc2) this.droneOsc2.frequency.setTargetAtTime(98.0, now, 5); // Low G
      }
    }
  }

  // Toggle Mute
  public toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.setTargetAtTime(this.isMuted ? 0 : 0.35, now, 0.2);
    }
    return this.isMuted;
  }

  public getMuteStatus(): boolean {
    return this.isMuted;
  }
}

export const AudioEngine = new DelaAudioEngine();
