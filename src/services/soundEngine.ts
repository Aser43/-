export type SoundLayerId = 'rain' | 'wind' | 'fireplace' | 'brown' | 'lofi';

export interface SoundLayerConfig {
  id: SoundLayerId;
  nameAr: string;
  descriptionAr: string;
  externalUrl?: string;
}

export const SOUND_LAYERS: SoundLayerConfig[] = [
  {
    id: 'rain',
    nameAr: 'مطر هادئ',
    descriptionAr: 'زخات مطر لطيفة على زجاج النافذة',
  },
  {
    id: 'wind',
    nameAr: 'نسيم الغابة',
    descriptionAr: 'هواء طبيعي هادئ بين أوراق الشجر',
  },
  {
    id: 'fireplace',
    nameAr: 'دفء المدفأة',
    descriptionAr: 'خشخشة دافئة ومريحة لأجواء المذاكرة',
  },
  {
    id: 'brown',
    nameAr: 'تركيز عميق',
    descriptionAr: 'ضوضاء بنية ناعمة لعزل التشتت',
  },
  {
    id: 'lofi',
    nameAr: 'أنغام دراسة هادئة',
    descriptionAr: 'تآلفات موسيقية ناعمة تبعث على الهدوء',
  },
];

interface ActiveNodeGroup {
  gain: GainNode;
  stop: () => void;
}

class NiyyahSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeNodes = new Map<SoundLayerId, ActiveNodeGroup>();
  private volumes: Record<SoundLayerId, number> = {
    rain: 0.45,
    wind: 0.35,
    fireplace: 0.4,
    brown: 0.35,
    lofi: 0.4,
  };
  private enabled: Record<SoundLayerId, boolean> = {
    rain: false,
    wind: false,
    fireplace: false,
    brown: false,
    lofi: false,
  };
  private muted = false;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.85;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext, type: 'white' | 'pink' | 'brown'): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * 4;
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    if (type === 'white') {
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    } else if (type === 'pink') {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
        b6 = white * 0.115926;
      }
    } else {
      let lastOut = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 2.5;
      }
    }
    return buffer;
  }

  private startLayer(id: SoundLayerId) {
    if (this.activeNodes.has(id)) return;
    const ctx = this.ensureContext();
    const master = this.masterGain!;
    const layerGain = ctx.createGain();
    layerGain.gain.value = this.volumes[id] * 0.45;
    layerGain.connect(master);

    if (id === 'rain') {
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, 'pink');
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1100;
      filter.Q.value = 0.6;
      src.connect(filter);
      filter.connect(layerGain);
      src.start();
      this.activeNodes.set(id, {
        gain: layerGain,
        stop: () => {
          try { src.stop(); } catch { /* noop */ }
          layerGain.disconnect();
        },
      });
    } else if (id === 'wind') {
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, 'pink');
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 420;
      filter.Q.value = 2.4;

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 0.14;
      lfoGain.gain.value = 190;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      src.connect(filter);
      filter.connect(layerGain);
      src.start();
      lfo.start();
      this.activeNodes.set(id, {
        gain: layerGain,
        stop: () => {
          try { src.stop(); lfo.stop(); } catch { /* noop */ }
          layerGain.disconnect();
        },
      });
    } else if (id === 'fireplace') {
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, 'brown');
      src.loop = true;
      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 280;
      src.connect(lowpass);
      lowpass.connect(layerGain);
      src.start();

      // Gentle random wood crackles
      const interval = window.setInterval(() => {
        if (!this.ctx || !this.enabled.fireplace || this.muted) return;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = 1200 + Math.random() * 2400;
        const now = this.ctx.currentTime;
        g.gain.setValueAtTime(0.0001, now);
        g.gain.exponentialRampToValueAtTime(0.04 * this.volumes.fireplace, now + 0.005);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
        osc.connect(g);
        g.connect(layerGain);
        osc.start(now);
        osc.stop(now + 0.05);
      }, 360);

      this.activeNodes.set(id, {
        gain: layerGain,
        stop: () => {
          window.clearInterval(interval);
          try { src.stop(); } catch { /* noop */ }
          layerGain.disconnect();
        },
      });
    } else if (id === 'brown') {
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, 'brown');
      src.loop = true;
      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 450;
      src.connect(lowpass);
      lowpass.connect(layerGain);
      src.start();
      this.activeNodes.set(id, {
        gain: layerGain,
        stop: () => {
          try { src.stop(); } catch { /* noop */ }
          layerGain.disconnect();
        },
      });
    } else if (id === 'lofi') {
      // Gentle warm ambient electric-piano chords
      const chords = [
        [220.0, 261.63, 329.63, 392.0], // Am7
        [174.61, 220.0, 261.63, 329.63], // Fmaj7
        [196.0, 246.94, 293.66, 349.23], // G6/7
        [164.81, 196.0, 246.94, 293.66], // Em7
      ];
      let chordIdx = 0;

      const playChord = () => {
        if (!this.ctx || !this.enabled.lofi) return;
        const now = this.ctx.currentTime;
        const notes = chords[chordIdx % chords.length];
        chordIdx++;
        notes.forEach((freq, i) => {
          if (!this.ctx) return;
          const osc = this.ctx.createOscillator();
          const noteGain = this.ctx.createGain();
          const filter = this.ctx.createBiquadFilter();
          osc.type = i % 2 === 0 ? 'sine' : 'triangle';
          osc.frequency.value = freq;
          filter.type = 'lowpass';
          filter.frequency.value = 950;
          noteGain.gain.setValueAtTime(0.0001, now);
          noteGain.gain.linearRampToValueAtTime(0.06, now + 0.65);
          noteGain.gain.exponentialRampToValueAtTime(0.0008, now + 4.4);
          osc.connect(filter);
          filter.connect(noteGain);
          noteGain.connect(layerGain);
          osc.start(now + i * 0.06);
          osc.stop(now + 4.5);
        });
      };

      playChord();
      const interval = window.setInterval(playChord, 4600);
      this.activeNodes.set(id, {
        gain: layerGain,
        stop: () => {
          window.clearInterval(interval);
          layerGain.disconnect();
        },
      });
    }
  }

  private stopLayer(id: SoundLayerId) {
    const group = this.activeNodes.get(id);
    if (group) {
      group.stop();
      this.activeNodes.delete(id);
    }
  }

  public toggleLayer(id: SoundLayerId): boolean {
    const next = !this.enabled[id];
    this.enabled[id] = next;
    if (next) {
      this.startLayer(id);
    } else {
      this.stopLayer(id);
    }
    return next;
  }

  public setVolume(id: SoundLayerId, volume: number) {
    const clamped = Math.max(0, Math.min(1, volume));
    this.volumes[id] = clamped;
    const group = this.activeNodes.get(id);
    if (group && this.ctx) {
      group.gain.gain.setTargetAtTime(clamped * 0.45, this.ctx.currentTime, 0.06);
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.85, this.ctx.currentTime, 0.06);
    }
  }

  public getState() {
    return {
      enabled: { ...this.enabled },
      volumes: { ...this.volumes },
      muted: this.muted,
    };
  }

  public playCompletionChime(isGrandCelebration = false) {
    try {
      const ctx = this.ensureContext();
      const now = ctx.currentTime;
      const notes = isGrandCelebration
        ? [523.25, 659.25, 783.99, 1046.5]
        : [440, 554.37, 659.25];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const start = now + idx * 0.14;
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(0.18, start + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.15);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 1.2);
      });
    } catch {
      // AudioContext might be blocked until interaction; ignore safely
    }
  }
}

export const soundEngine = new NiyyahSoundEngine();
