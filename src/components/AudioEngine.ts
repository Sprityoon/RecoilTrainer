/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private volume: number = 0.5;
  private isMuted: boolean = false;

  constructor() {
    // AudioContext will be initialized on user interaction to comply with browser autoplay policies
  }

  private init() {
    if (!this.ctx) {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContextClass) {
        this.ctx = new AudioContextClass();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : this.volume, this.ctx.currentTime);
        this.masterGain.connect(this.ctx.destination);
      }
    }
    // Resume context if suspended
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  }

  public setVolume(volume: number) {
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : this.volume, this.ctx.currentTime);
    }
  }

  public setMuted(isMuted: boolean) {
    this.isMuted = isMuted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(isMuted ? 0 : this.volume, this.ctx.currentTime);
    }
  }

  // Synthesize a realistic gunshot sound
  public playShot(ammoType: "5.56mm" | "7.62mm" = "5.56mm", hasSuppressor: boolean = false) {
    this.init();
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    const is762 = ammoType === "7.62mm";

    // 1. Transient Click (The mechanical crack)
    const oscClick = this.ctx.createOscillator();
    oscClick.type = "sine";
    oscClick.frequency.setValueAtTime(is762 ? 4000 : 5000, now);
    oscClick.frequency.exponentialRampToValueAtTime(100, now + 0.05);

    const clickGain = this.ctx.createGain();
    clickGain.gain.setValueAtTime(hasSuppressor ? 0.3 : 1.5, now);
    clickGain.gain.exponentialRampToValueAtTime(0.01, now + (hasSuppressor ? 0.02 : 0.05));

    oscClick.connect(clickGain);
    clickGain.connect(this.masterGain);
    oscClick.start(now);
    oscClick.stop(now + 0.05);

    // 2. The Body (Explosion Noise shaped as Pink Noise)
    const bufferSize = this.ctx.sampleRate * (hasSuppressor ? 0.3 : 0.6);
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    
    // Generate pink noise
    let b0=0, b1=0, b2=0, b3=0, b4=0, b5=0, b6=0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      output[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
      output[i] *= 0.11; // compensate gain
      b6 = white * 0.115926;
    }

    const noiseNode = this.ctx.createBufferSource();
    noiseNode.buffer = noiseBuffer;

    // Shape the noise
    const noiseFilter = this.ctx.createBiquadFilter();
    noiseFilter.type = hasSuppressor ? "lowpass" : "bandpass";
    noiseFilter.frequency.setValueAtTime(hasSuppressor ? 800 : (is762 ? 1800 : 2200), now);
    if (!hasSuppressor) {
      noiseFilter.Q.setValueAtTime(0.5, now);
    }

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(hasSuppressor ? 0.8 : 2.5, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.01, now + (hasSuppressor ? 0.15 : 0.4));

    noiseNode.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(this.masterGain);
    noiseNode.start(now);

    // 3. Low Frequency Thump (Bass punch)
    const oscThump = this.ctx.createOscillator();
    oscThump.type = "triangle";
    oscThump.frequency.setValueAtTime(is762 ? 150 : 120, now);
    oscThump.frequency.exponentialRampToValueAtTime(30, now + 0.1);

    const thumpGain = this.ctx.createGain();
    thumpGain.gain.setValueAtTime(hasSuppressor ? 1.0 : 2.0, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);

    oscThump.connect(thumpGain);
    thumpGain.connect(this.masterGain);

    oscThump.start(now);
    oscThump.stop(now + 0.2);
  }

  // Synthesize metallic ring (Steel target hit)
  public playTargetHit(score: number = 10) {
    this.init();
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;

    // Hit beep / impact click
    const clickOsc = this.ctx.createOscillator();
    clickOsc.type = "sine";
    clickOsc.frequency.setValueAtTime(2500, now);
    const clickGain = this.ctx.createGain();
    clickGain.gain.setValueAtTime(0.05, now);
    clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.01);
    clickOsc.connect(clickGain);
    clickGain.connect(this.masterGain);
    clickOsc.start(now);
    clickOsc.stop(now + 0.02);

    // Steel ring (higher pitch for bulls-eye!)
    const baseFreq = score >= 9 ? 1200 : score >= 7 ? 950 : 700;

    const metalOscs = [baseFreq, baseFreq * 1.51, baseFreq * 2.22];
    metalOscs.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);

      const gain = this.ctx.createGain();
      // Dampen higher partials
      const volumeScale = idx === 0 ? 0.25 : idx === 1 ? 0.12 : 0.06;
      gain.gain.setValueAtTime(volumeScale, now);
      // Ringing decay
      const decayTime = idx === 0 ? 0.45 : idx === 1 ? 0.28 : 0.15;
      gain.gain.exponentialRampToValueAtTime(0.001, now + decayTime);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(now);
      osc.stop(now + decayTime + 0.05);
    });
  }

  // Synthesize standard click (UI interface feedback)
  public playClick() {
    this.init();
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(1000, now);
    osc.frequency.setValueAtTime(1500, now + 0.005);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.04);
  }

  // Synthesize a reloading sequence (three metallic slide-and-click sounds)
  public playReload() {
    this.init();
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;

    const playClickEvent = (delay: number, pitch: number, volume: number, duration: number) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + delay;

      const osc = this.ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(pitch, t);
      osc.frequency.exponentialRampToValueAtTime(pitch * 0.4, t + duration);

      const filter = this.ctx.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.setValueAtTime(400, t);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0, now);
      gain.gain.setValueAtTime(volume, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      osc.start(t);
      osc.stop(t + duration + 0.05);
    };

    // Reload sound 1: Mag out (shorter, high click)
    playClickEvent(0.1, 800, 0.15, 0.15);

    // Reload sound 2: Mag in (heavier clunk)
    playClickEvent(0.8, 500, 0.18, 0.2);

    // Reload sound 3: Bolt slide forward (metallic lock)
    playClickEvent(1.4, 900, 0.22, 0.12);
    playClickEvent(1.5, 450, 0.15, 0.15);
  }
}

export const audio = new AudioEngine();
