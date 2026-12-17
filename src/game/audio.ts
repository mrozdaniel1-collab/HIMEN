import { PitchLevel, RhythmGrade } from './types';

export interface BeatState {
  beatPhase: number; // 0..1 within current beat (0 = exact beat)
  beatIndex: number;
  targetPitch: PitchLevel;
  bpm: number;
}

export type TrackId =
  | 'menu'
  | 'parade'
  | 'factory'
  | 'symphony'
  | 'boss'
  | 'boss_folk'
  | 'boss_sacral'
  | 'boss_disco';

interface TrackData {
  bpm: number;
  style: 'march' | 'folk' | 'sacral' | 'disco';
  bass: number[];     // MIDI notes (0 = rest)
  melody: number[];   // MIDI notes (0 = rest)
  harmony?: number[]; // Optional second voice (folk accordion / sacral organ / disco strings)
  pitchPattern: PitchLevel[];
}

const TRACKS: Record<TrackId, TrackData> = {
  menu: {
    bpm: 116,
    style: 'march',
    bass: [43, 0, 43, 47, 48, 0, 50, 47, 43, 0, 43, 47, 50, 50, 47, 43],
    melody: [67, 67, 71, 74, 72, 0, 71, 67, 69, 69, 71, 72, 74, 0, 79, 74],
    pitchPattern: ['low', 'mid', 'mid', 'high'],
  },
  parade: {
    bpm: 120,
    style: 'march',
    bass: [43, 0, 50, 0, 43, 47, 50, 47, 48, 0, 52, 0, 50, 48, 47, 45],
    melody: [67, 71, 74, 71, 76, 74, 71, 0, 72, 74, 76, 79, 74, 71, 69, 67],
    pitchPattern: ['low', 'mid', 'high', 'mid', 'low', 'low', 'high', 'mid'],
  },
  factory: {
    bpm: 128,
    style: 'march',
    bass: [40, 40, 43, 0, 45, 45, 47, 43, 40, 0, 43, 45, 47, 45, 43, 38],
    melody: [64, 67, 71, 67, 69, 71, 72, 71, 64, 67, 76, 74, 71, 69, 67, 64],
    pitchPattern: ['low', 'high', 'mid', 'low', 'high', 'mid', 'high', 'low'],
  },
  symphony: {
    bpm: 134,
    style: 'march',
    bass: [38, 45, 41, 45, 43, 50, 45, 52, 38, 45, 41, 45, 46, 45, 43, 41],
    melody: [74, 77, 81, 77, 79, 77, 76, 74, 72, 74, 77, 81, 82, 81, 79, 76],
    pitchPattern: ['mid', 'high', 'low', 'high', 'mid', 'low', 'high', 'mid'],
  },
  boss: {
    bpm: 140,
    style: 'march',
    bass: [36, 36, 43, 39, 36, 36, 42, 41, 36, 39, 43, 46, 43, 41, 39, 38],
    melody: [72, 0, 75, 72, 79, 78, 77, 75, 72, 75, 79, 82, 84, 79, 77, 75],
    pitchPattern: ['low', 'high', 'low', 'mid', 'high', 'low', 'mid', 'high'],
  },
  // WÓJKI — Skoczny, wesoły podkład FOLKOWY (polka / ludowa przyśpiewka z akordeonem i oompah!)
  boss_folk: {
    bpm: 138,
    style: 'folk',
    bass: [45, 52, 40, 52, 45, 52, 40, 52, 43, 50, 38, 50, 45, 52, 40, 45],
    melody: [69, 72, 76, 72, 74, 76, 79, 76, 74, 71, 67, 71, 72, 74, 76, 69],
    harmony: [64, 0, 69, 0, 65, 0, 71, 0, 67, 0, 62, 0, 64, 0, 69, 0],
    pitchPattern: ['low', 'high', 'mid', 'low', 'high', 'mid', 'low', 'high'],
  },
  // KAPELMAJSTER JAN — Podniosły, typowo SAKRALNY podkład organów kościelnych (D-moll)
  boss_sacral: {
    bpm: 104,
    style: 'sacral',
    bass: [38, 38, 45, 45, 46, 46, 45, 45, 43, 43, 41, 41, 40, 40, 45, 38],
    melody: [74, 76, 77, 74, 79, 77, 76, 0, 74, 72, 70, 69, 67, 69, 73, 74],
    harmony: [62, 65, 69, 65, 70, 69, 67, 64, 67, 65, 62, 61, 64, 61, 64, 62],
    pitchPattern: ['low', 'mid', 'high', 'mid', 'low', 'high', 'mid', 'low'],
  },
  // PANI DYREKTOR — Taneczny podkład DISCO (oktawowy bas funkowy + four-on-the-floor + disco synth!)
  boss_disco: {
    bpm: 126,
    style: 'disco',
    bass: [45, 57, 45, 57, 48, 60, 48, 60, 43, 55, 43, 55, 40, 52, 43, 55],
    melody: [76, 0, 79, 76, 81, 0, 79, 76, 74, 76, 79, 74, 72, 0, 76, 79],
    harmony: [69, 0, 72, 0, 72, 0, 76, 0, 67, 0, 71, 0, 64, 0, 67, 0],
    pitchPattern: ['mid', 'high', 'mid', 'high', 'low', 'mid', 'high', 'mid'],
  },
};

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

class RetroAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  private muted = false;
  private volume = 0.45;
  private currentTrack: TrackId = 'parade';
  private isPlaying = false;

  private stepTimer: number | null = null;
  private nextStepTime = 0;
  private currentStep = 0; // eighth-note steps (2 steps per beat)
  private beatStartTime = 0;
  private currentBeatIndex = 0;
  private tempoMultiplier = 1;
  private farfolenieUntil = 0;

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.musicGain.gain.value = 0.44;
      this.sfxGain.gain.value = 0.78;

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(mute ? 0 : this.volume, this.ctx.currentTime, 0.02);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public startTrack(track: TrackId): void {
    this.unlock();
    if (this.isPlaying && this.currentTrack === track) return;
    this.currentTrack = track;
    this.isPlaying = true;
    this.currentStep = 0;
    this.currentBeatIndex = 0;
    if (this.ctx) {
      this.nextStepTime = this.ctx.currentTime + 0.05;
      this.beatStartTime = this.nextStepTime;
    }
    if (this.stepTimer !== null) {
      window.clearInterval(this.stepTimer);
    }
    this.stepTimer = window.setInterval(() => this.scheduler(), 25);
  }

  public setTempoMultiplier(mult: number): void {
    this.tempoMultiplier = Math.max(0.5, Math.min(2.0, mult));
  }

  public stopMusic(): void {
    this.isPlaying = false;
    this.tempoMultiplier = 1;
    this.farfolenieUntil = 0;
    if (this.stepTimer !== null) {
      window.clearInterval(this.stepTimer);
      this.stepTimer = null;
    }
  }

  private scheduler(): void {
    if (!this.isPlaying || !this.ctx || !this.musicGain) return;
    const track = TRACKS[this.currentTrack];
    const effectiveBpm = track.bpm * this.tempoMultiplier;
    const secPerBeat = 60 / effectiveBpm;
    const secPerStep = secPerBeat / 2;

    while (this.nextStepTime < this.ctx.currentTime + 0.12) {
      this.scheduleStep(this.currentStep, this.nextStepTime, secPerStep, track);
      if (this.currentStep % 2 === 0) {
        this.beatStartTime = this.nextStepTime;
        this.currentBeatIndex = Math.floor(this.currentStep / 2);
      }
      this.nextStepTime += secPerStep;
      this.currentStep++;
    }
  }

  private scheduleStep(step: number, time: number, dur: number, track: TrackData): void {
    if (!this.ctx || !this.musicGain) return;
    const idx = step % track.bass.length;
    const bassNote = track.bass[idx];
    const melNote = track.melody[idx];
    const harmNote = track.harmony ? track.harmony[idx] : 0;

    // FARFOLENIE active backing: heavy, hilariously out-of-tune low brass notes!
    if (time < this.farfolenieUntil) {
      const sourLowMidi = [31, 34, 29, 35, 30, 33, 28, 36];
      const detuneCents = [-58, +47, -72, +63, -44, +55, -66, +49];
      const note = sourLowMidi[step % sourLowMidi.length];
      const detune = detuneCents[step % detuneCents.length];
      const baseFreq = midiToFreq(note);

      // Voice 1: fat out-of-tune sousaphone honk with sour pitch droop
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc1.type = 'sawtooth';
      osc2.type = 'square';
      osc1.frequency.setValueAtTime(baseFreq, time);
      osc1.frequency.linearRampToValueAtTime(baseFreq * (step % 2 === 0 ? 0.93 : 1.07), time + dur * 0.92);
      osc1.detune.setValueAtTime(detune, time);

      // Clashing second voice a painful ~half-semitone off!
      osc2.frequency.setValueAtTime(baseFreq * 1.042, time);
      osc2.detune.setValueAtTime(-detune * 0.85, time);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(480, time);
      filter.Q.value = 3.2;

      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(0.32, time + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.001, time + dur * 0.95);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);
      osc1.start(time);
      osc2.start(time);
      osc1.stop(time + dur * 0.98);
      osc2.stop(time + dur * 0.98);

      if (step % 2 === 0) {
        this.playKick(time, this.musicGain, 0.24);
      }
      return;
    }

    if (track.style === 'sacral') {
      // Pipe Organ Bass Pedal (rich triangle + octave sawtooth, sustained)
      if (bassNote > 0 && step % 2 === 0) {
        this.playOrganTone(midiToFreq(bassNote), time, dur * 1.95, 0.22, 'sawtooth', 420);
        this.playOrganTone(midiToFreq(bassNote + 12), time, dur * 1.95, 0.1, 'triangle', 700);
      }
      // Pipe Organ Lead + Choir Harmony
      if (melNote > 0) {
        this.playOrganTone(midiToFreq(melNote), time, dur * 1.15, 0.13, 'triangle', 2600);
        this.playOrganTone(midiToFreq(melNote + 12), time, dur * 1.05, 0.05, 'sine', 3400);
      }
      if (harmNote > 0) {
        this.playOrganTone(midiToFreq(harmNote), time, dur * 1.35, 0.09, 'sawtooth', 1200);
      }
      // Subtle solemn timpani pulse on downbeat
      if (step % 4 === 0) {
        this.playKick(time, this.musicGain, 0.14);
      }
      return;
    }

    if (track.style === 'folk') {
      // Bouncy Oompah Folk Tuba Bass + Accordion off-beat chops!
      if (bassNote > 0) {
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(midiToFreq(bassNote), time);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(step % 2 === 0 ? 480 : 1200, time);
        gain.gain.setValueAtTime(0.001, time);
        gain.gain.linearRampToValueAtTime(step % 2 === 0 ? 0.28 : 0.17, time + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, time + dur * 0.72);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.musicGain);
        osc.start(time);
        osc.stop(time + dur * 0.75);
      }
      // Folk Accordion / Clarinet bright lead (detuned pair)
      if (melNote > 0) {
        this.playOrganTone(midiToFreq(melNote), time, dur * 0.85, 0.12, 'sawtooth', 2400);
        this.playOrganTone(midiToFreq(melNote) * 1.006, time, dur * 0.85, 0.07, 'square', 2200);
      }
      if (harmNote > 0) {
        this.playOrganTone(midiToFreq(harmNote), time, dur * 0.65, 0.09, 'square', 1600);
      }
      if (step % 2 === 0) {
        this.playKick(time, this.musicGain, 0.22);
      } else {
        this.playSnare(time, this.musicGain, 0.14);
      }
      return;
    }

    if (track.style === 'disco') {
      // Classic 70s/80s Funky Octave Disco Bass!
      if (bassNote > 0) {
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(midiToFreq(bassNote), time);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1400, time);
        filter.frequency.exponentialRampToValueAtTime(340, time + dur * 0.75);
        gain.gain.setValueAtTime(0.001, time);
        gain.gain.linearRampToValueAtTime(0.25, time + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, time + dur * 0.8);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.musicGain);
        osc.start(time);
        osc.stop(time + dur * 0.82);
      }
      // Sparkly Disco Synth Strings Lead
      if (melNote > 0) {
        this.playOrganTone(midiToFreq(melNote), time, dur * 0.78, 0.11, 'square', 3200);
      }
      if (harmNote > 0) {
        this.playOrganTone(midiToFreq(harmNote), time, dur * 0.72, 0.08, 'triangle', 2600);
      }
      // Four-on-the-floor disco kick + snappy snare + open off-beat hi-hat!
      if (step % 2 === 0) {
        this.playKick(time, this.musicGain, 0.28);
      }
      if (step % 4 === 2) {
        this.playSnare(time, this.musicGain, 0.16);
      }
      if (step % 2 === 1) {
        this.playHat(time, this.musicGain, 0.1);
      }
      return;
    }

    // Standard Marching Brass Chiptune
    if (bassNote > 0) {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(midiToFreq(bassNote), time);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(520, time);
      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(0.28, time + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, time + dur * 0.88);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);
      osc.start(time);
      osc.stop(time + dur * 0.92);
    }

    if (melNote > 0) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(midiToFreq(melNote), time);
      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(0.11, time + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, time + dur * 0.82);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(time);
      osc.stop(time + dur * 0.85);
    }

    if (step % 4 === 0) {
      this.playKick(time, this.musicGain, 0.24);
    } else if (step % 4 === 2) {
      this.playSnare(time, this.musicGain, 0.12);
    } else {
      this.playHat(time, this.musicGain, 0.05);
    }
  }

  private playOrganTone(
    freq: number,
    time: number,
    dur: number,
    level: number,
    type: OscillatorType,
    cutoff: number
  ): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, time);
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(level, time + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private playKick(time: number, dest: AudioNode, level: number): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(145, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.09);
    gain.gain.setValueAtTime(level, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.11);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(time);
    osc.stop(time + 0.12);
  }

  private playSnare(time: number, dest: AudioNode, level: number): void {
    if (!this.ctx) return;
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.08);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1100;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(level, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.075);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    noise.start(time);
  }

  private playHat(time: number, dest: AudioNode, level: number): void {
    if (!this.ctx) return;
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.04);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 5000;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(level, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.035);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    noise.start(time);
  }

  public getBeatState(): BeatState {
    const track = TRACKS[this.currentTrack];
    const effectiveBpm = Math.round(track.bpm * this.tempoMultiplier);
    const secPerBeat = 60 / (track.bpm * this.tempoMultiplier);
    if (!this.ctx || !this.isPlaying) {
      const now = performance.now() / 1000;
      const totalBeats = now / secPerBeat;
      const beatIndex = Math.floor(totalBeats);
      const beatPhase = totalBeats - beatIndex;
      const targetPitch = track.pitchPattern[beatIndex % track.pitchPattern.length];
      return { beatPhase, beatIndex, targetPitch, bpm: effectiveBpm };
    }
    const elapsed = this.ctx.currentTime - this.beatStartTime;
    const rawPhase = elapsed / secPerBeat;
    const beatOffset = Math.floor(rawPhase);
    const beatIndex = Math.max(0, this.currentBeatIndex + beatOffset);
    const beatPhase = ((rawPhase % 1) + 1) % 1;
    const targetPitch = track.pitchPattern[beatIndex % track.pitchPattern.length];
    return { beatPhase, beatIndex, targetPitch, bpm: effectiveBpm };
  }

  public evaluateRhythm(
    playerPitch: PitchLevel,
    pitchMasterLevel: number
  ): { grade: RhythmGrade; harmony: boolean; damageMult: number; energyBonus: number } {
    const beat = this.getBeatState();
    const dist = Math.min(beat.beatPhase, 1 - beat.beatPhase);
    const perfectWindow = 0.19 + pitchMasterLevel * 0.022;
    const goodWindow = 0.34 + pitchMasterLevel * 0.02;

    let grade: RhythmGrade = 'MISS';
    let damageMult = 0.78;
    let energyBonus = 4;

    if (dist <= perfectWindow) {
      grade = 'PERFECT';
      damageMult = 1.75;
      energyBonus = 15;
    } else if (dist <= goodWindow) {
      grade = 'GOOD';
      damageMult = 1.28;
      energyBonus = 9;
    }

    const harmony = playerPitch === beat.targetPitch;
    if (harmony) {
      damageMult += 0.35 + pitchMasterLevel * 0.07;
      energyBonus += 6;
    }

    return { grade, harmony, damageMult, energyBonus };
  }

  public playInstrumentBlast(
    style: 'bass_cone' | 'trumpet_burst' | 'trombone_slide' | 'piccolo_spiral',
    pitch: PitchLevel,
    grade: RhythmGrade
  ): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const baseFreq = pitch === 'low' ? 110 : pitch === 'mid' ? 246 : 523;
    const detune = grade === 'MISS' ? -38 : 0;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';

    if (style === 'bass_cone') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(baseFreq * 0.8, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.55, now + 0.18);
      filter.frequency.setValueAtTime(grade === 'PERFECT' ? 1400 : 750, now);
    } else if (style === 'trumpet_burst') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(baseFreq * 1.4, now);
      osc.frequency.setValueAtTime(baseFreq * 1.65, now + 0.05);
      filter.frequency.setValueAtTime(2200, now);
    } else if (style === 'trombone_slide') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(baseFreq * 0.9, now);
      osc.frequency.linearRampToValueAtTime(baseFreq * 1.45, now + 0.15);
      filter.frequency.setValueAtTime(1600, now);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(baseFreq * 2.1, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 2.7, now + 0.11);
      filter.frequency.setValueAtTime(4200, now);
    }

    osc.detune.setValueAtTime(detune, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(grade === 'PERFECT' ? 0.3 : 0.2, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.21);

    if (grade === 'PERFECT') {
      const chime = this.ctx.createOscillator();
      const cg = this.ctx.createGain();
      chime.type = 'sine';
      chime.frequency.setValueAtTime(baseFreq * 2, now);
      cg.gain.setValueAtTime(0.11, now);
      cg.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      chime.connect(cg);
      cg.connect(this.sfxGain);
      chime.start(now);
      chime.stop(now + 0.15);
    }
  }

  public playFireBreath(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.55);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(280, now + 0.52);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.35, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    noise.start(now);
  }

  public playSplashVomit(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(290, now);
    osc.frequency.linearRampToValueAtTime(125, now + 0.18);
    osc.frequency.linearRampToValueAtTime(220, now + 0.3);
    osc.frequency.exponentialRampToValueAtTime(80, now + 0.52);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.56);
  }

  public playPaperSlash(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1100, now);
    osc.frequency.exponentialRampToValueAtTime(260, now + 0.16);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  public playOperaSing(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.linearRampToValueAtTime(880, now + 0.28);
    lfo.frequency.value = 10;
    lfoGain.gain.value = 26;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    lfo.start(now);
    osc.stop(now + 0.35);
    lfo.stop(now + 0.35);
  }

  public playBassDrop(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(175, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.65);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1200, now);
    filter.frequency.exponentialRampToValueAtTime(180, now + 0.65);

    subGain.gain.setValueAtTime(0.45, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
    sub.connect(filter);
    filter.connect(subGain);
    subGain.connect(this.sfxGain);
    sub.start(now);
    sub.stop(now + 0.75);

    [220, 277.18, 329.63, 440].forEach((freq) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.09, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.46);
    });
  }

  public playFarfolenie(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    // Override backing music for 3.6 seconds with out-of-tune low brass notes!
    this.farfolenieUntil = now + 3.6;

    // Immediate fat, comically sour out-of-tune low sousaphone blast ("FARFOLENIE!")
    const sourCluster = [
      { start: 68.5, mid: 51.2, end: 37.8, detune: -54, type: 'sawtooth' as OscillatorType },
      { start: 72.1, mid: 56.9, end: 41.3, detune: +61, type: 'sawtooth' as OscillatorType },
      { start: 63.2, mid: 47.7, end: 33.4, detune: -39, type: 'square' as OscillatorType },
    ];
    for (const v of sourCluster) {
      const osc = this.ctx.createOscillator();
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = v.type;
      osc.frequency.setValueAtTime(v.start, now);
      osc.frequency.linearRampToValueAtTime(v.mid, now + 0.35);
      osc.frequency.linearRampToValueAtTime(v.end, now + 0.95);
      osc.detune.setValueAtTime(v.detune, now);

      lfo.frequency.value = 7.5;
      lfoGain.gain.value = 14;
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(620, now);
      filter.frequency.exponentialRampToValueAtTime(210, now + 0.95);
      filter.Q.value = 3.5;

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.26, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.98);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      lfo.start(now);
      osc.stop(now + 1.0);
      lfo.stop(now + 1.0);
    }
  }

  public playJump(bounce = false): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = bounce ? 'triangle' : 'square';
    osc.frequency.setValueAtTime(bounce ? 170 : 240, now);
    osc.frequency.exponentialRampToValueAtTime(bounce ? 660 : 510, now + 0.14);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playComicalBonk(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.18);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.21);
  }

  public playEnemyDefeat(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(1180, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.22);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  public playPickup(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    [587.33, 880].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, now + i * 0.055);
      gain.gain.setValueAtTime(0.14, now + i * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.11);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now + i * 0.055);
      osc.stop(now + i * 0.055 + 0.12);
    });
  }

  public playFanfare(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = now + idx * 0.11;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }
}

export const audioEngine = new RetroAudioEngine();
