/* ==========================================================================
   SANTA'S TOY FACTORY — Audio & Humanized Voice Engine (audio.js)
   100% Web Audio API (no external MP3s) + window.speechSynthesis
   ========================================================================== */

(() => {
  'use strict';

  /* ------------------------------------------------------------------------
     1. WEB AUDIO API — SFX & ORIGINAL 120 BPM CHRISTMAS DANCE MUSIC
     ------------------------------------------------------------------------ */
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.masterGain = null;
      this.unlocked = false;
      this.songAudioEl = new Audio();
      this.songAudioEl.preload = 'auto';
      this.songAudioEl.playsInline = true;

      // 120 BPM Dance Loop state
      this.musicPlaying = false;
      this.musicTimer = null;
      this.nextNoteTime = 0;
      this.currentStep = 0;
      this.tempo = 120; // BPM
      this.secondsPerEighth = (60 / this.tempo) / 2; // 0.25s per eighth note
      this.activeMusicNodes = new Set();

      // Soft Christmas Home Background Music (official christmas-bg.mp3 + Web Audio fallback)
      this.homeMusicPlaying = false;
      this.homeMusicTimer = null;
      this.homeNoteIndex = 0;
      this.homeNextTime = 0;
      this.homeDucked = false;
      this.homeBusGain = null;
      this.homeDelayNode = null;
      this.homeActiveNodes = new Set();
      this.homeBgFadeRaf = null;
      this.homeBgFailed = false;
      this.HOME_VOL_NORMAL = 0.28;
      this.HOME_VOL_DUCKED = 0.04;
      this.homeBgAudio = document.getElementById('christmas-bg-audio') || new Audio('christmas-bg.mp3');
      this.homeBgAudio.loop = true;
      this.homeBgAudio.preload = 'auto';
      this.homeBgAudio.playsInline = true;
      this.homeBgAudio.volume = this.HOME_VOL_NORMAL;

      // Classic "We Wish You a Merry Christmas" + gentle "Jingle Bells" carillon medley
      // Each step: { m: melody MIDI (0=rest), h: optional warm harmony MIDI array, b: duration in beats (at ~96 BPM, 1 beat = 0.625s) }
      this.homeCarillonScore = [
        // --- "We Wish You a Merry Christmas" (C major, 3/4 waltz) ---
        { m: 67, h: [],        b: 1.0 },
        { m: 72, h: [60, 64],  b: 1.0 },
        { m: 72, h: [],        b: 0.5 },
        { m: 74, h: [],        b: 0.5 },
        { m: 72, h: [],        b: 0.5 },
        { m: 71, h: [],        b: 0.5 },
        { m: 69, h: [57, 65],  b: 1.0 },
        { m: 69, h: [],        b: 1.0 },
        { m: 69, h: [],        b: 1.0 },
        { m: 74, h: [59, 67],  b: 1.0 },
        { m: 74, h: [],        b: 0.5 },
        { m: 76, h: [],        b: 0.5 },
        { m: 74, h: [],        b: 0.5 },
        { m: 72, h: [],        b: 0.5 },
        { m: 71, h: [55, 64],  b: 1.0 },
        { m: 67, h: [],        b: 1.0 },
        { m: 67, h: [],        b: 1.0 },
        { m: 76, h: [60, 67],  b: 1.0 },
        { m: 76, h: [],        b: 0.5 },
        { m: 77, h: [],        b: 0.5 },
        { m: 76, h: [],        b: 0.5 },
        { m: 74, h: [],        b: 0.5 },
        { m: 72, h: [57, 65],  b: 1.0 },
        { m: 69, h: [],        b: 1.0 },
        { m: 67, h: [],        b: 0.5 },
        { m: 67, h: [],        b: 0.5 },
        { m: 69, h: [62, 65],  b: 1.0 },
        { m: 74, h: [59, 67],  b: 1.0 },
        { m: 71, h: [],        b: 1.0 },
        { m: 72, h: [60, 64, 67], b: 2.5 },
        { m: 0,  h: [],        b: 1.5 },

        // --- Soft Music Box "Jingle Bells" Chorus ---
        { m: 76, h: [60, 67],  b: 0.75 },
        { m: 76, h: [],        b: 0.75 },
        { m: 76, h: [64],      b: 1.5 },
        { m: 76, h: [60, 67],  b: 0.75 },
        { m: 76, h: [],        b: 0.75 },
        { m: 76, h: [64],      b: 1.5 },
        { m: 76, h: [60, 67],  b: 0.75 },
        { m: 79, h: [],        b: 0.75 },
        { m: 72, h: [64],      b: 1.1 },
        { m: 74, h: [],        b: 0.4 },
        { m: 76, h: [60, 67],  b: 2.2 },
        { m: 0,  h: [],        b: 0.8 },

        { m: 77, h: [65, 69],  b: 0.75 },
        { m: 77, h: [],        b: 0.75 },
        { m: 77, h: [],        b: 1.1 },
        { m: 77, h: [],        b: 0.4 },
        { m: 77, h: [60, 64],  b: 0.75 },
        { m: 76, h: [],        b: 0.75 },
        { m: 76, h: [],        b: 1.0 },
        { m: 76, h: [],        b: 0.5 },
        { m: 79, h: [59, 67],  b: 0.75 },
        { m: 79, h: [],        b: 0.75 },
        { m: 77, h: [],        b: 0.75 },
        { m: 74, h: [],        b: 0.75 },
        { m: 72, h: [60, 64, 67], b: 2.5 },
        { m: 0,  h: [],        b: 1.5 }
      ];

      // Original cheerful festive 32-step (4-bar) melody in C major (MIDI notes, 0 = rest)
      this.melodyNotes = [
        // Bar 1: bright ascending jingle-marimba motif
        72, 76, 79, 76, 81, 79, 76, 0,
        // Bar 2: playful skip & sparkle
        74, 77, 79, 81, 79, 0, 76, 0,
        // Bar 3: joyful peak
        84, 84, 81, 79, 76, 79, 81, 79,
        // Bar 4: bouncy turnaround
        77, 74, 79, 76, 72, 0, 79, 0
      ];

      // Harmonizing sparkle bell hits on key beats
      this.bellAccentNotes = [
        84, 0, 0, 0, 88, 0, 0, 0,
        86, 0, 0, 0, 84, 0, 0, 0,
        91, 0, 88, 0, 84, 0, 88, 0,
        86, 0, 83, 0, 84, 0, 0, 0
      ];

      // Rhythmic bouncing bassline (MIDI)
      this.bassNotes = [
        48, 0, 55, 0, 48, 0, 55, 0,
        50, 0, 55, 0, 50, 0, 55, 0,
        53, 0, 60, 0, 48, 0, 55, 0,
        50, 0, 55, 0, 48, 55, 48, 0
      ];
    }

    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : 0.9;
        this.masterGain.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    /**
     * Gold-standard iOS Safari / Chrome Android / LIM audio unlock.
     * Must be invoked synchronously inside the first touchstart/pointerdown/click.
     */
    unlockForMobile() {
      const ctx = this.ensureContext();
      if (ctx) {
        try {
          if (ctx.state === 'suspended') ctx.resume().catch(() => {});
          // Play a 1-sample silent buffer to unlock iOS Safari Web Audio permanently
          const silentBuf = ctx.createBuffer(1, 1, 22050);
          const src = ctx.createBufferSource();
          src.buffer = silentBuf;
          src.connect(ctx.destination);
          src.start(0);
        } catch (_) {}
      }

      if (!this.unlocked) {
        this.unlocked = true;
        // Silently bless reusable HTMLAudioElement for Action Song (Move with Santa.mp3)
        if (this.songAudioEl && this.songAudioEl.paused && !this.songAudioEl.src) {
          try {
            const silentWav = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
            this.songAudioEl.muted = true;
            this.songAudioEl.src = silentWav;
            const p = this.songAudioEl.play();
            if (p && typeof p.then === 'function') {
              p.then(() => {
                this.songAudioEl.pause();
                this.songAudioEl.currentTime = 0;
                this.songAudioEl.muted = this.muted;
              }).catch(() => {
                this.songAudioEl.muted = this.muted;
              });
            }
          } catch (_) {}
        }
      }
    }

    setMuted(flag) {
      this.muted = !!flag;
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.9, this.ctx.currentTime, 0.02);
      }
      if (this.homeBgAudio) {
        this.homeBgAudio.muted = this.muted;
      }
    }

    midiToFreq(midi) {
      return 440 * Math.pow(2, (midi - 69) / 12);
    }

    // Sweet sparkling Christmas chimes for correct answers
    playCorrect() {
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      const now = ctx.currentTime;
      const notes = [659.25, 783.99, 1046.5, 1318.51]; // E5, G5, C6, E6
      notes.forEach((freq, i) => {
        const t = now + i * 0.085;
        this._playBellTone(freq, t, 0.48, 0.16);
      });
    }

    // Soft, friendly gentle tone for wrong answers (never harsh)
    playWrong() {
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      const now = ctx.currentTime;
      const freqs = [349.23, 293.66]; // F4 -> D4 soft marimba
      freqs.forEach((freq, i) => {
        const t = now + i * 0.14;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.94, t + 0.18);

        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.16, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);

        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.26);
      });
    }

    // Soft playful pop on button / card tap
    playPop() {
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.08);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.13, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.12);
    }

    // Short bright sleigh-bell jingle (used before Reindeer speaks!)
    playSleighJingle() {
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      const now = ctx.currentTime;
      // 3 crisp metallic bell-cluster shakes
      const shakes = [0, 0.11, 0.22];
      shakes.forEach((offset, idx) => {
        const t = now + offset;
        const harmonics = [2637, 3136, 3951, 4698];
        harmonics.forEach((freq, h) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq + idx * 45 + h * 12, t);
          gain.gain.setValueAtTime(0.001, t);
          gain.gain.linearRampToValueAtTime(0.045 / (h * 0.4 + 1), t + 0.008);
          gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.14);
          osc.connect(gain);
          gain.connect(this.masterGain);
          osc.start(t);
          osc.stop(t + 0.16);
        });
        // Add tiny filtered noise shimmer for realistic jingle bell rattle
        this._playJingleNoise(t, 0.08, 0.035);
      });
    }

    // Crisp magical stop bell for FREEZE!
    playFreezeBell() {
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      const now = ctx.currentTime;
      // Double icy crystal chime
      this._playBellTone(1567.98, now, 0.75, 0.2);        // G6
      this._playBellTone(2093.00, now + 0.04, 0.9, 0.18); // C7
      this._playBellTone(2637.02, now + 0.08, 0.8, 0.12); // E7
      this._playJingleNoise(now, 0.18, 0.04);
    }

    // Grand victory fanfare for 8 stars / winning Memory
    playVictoryFanfare() {
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      const now = ctx.currentTime;
      const seq = [
        { f: 523.25, t: 0.00, d: 0.18 }, // C5
        { f: 659.25, t: 0.14, d: 0.18 }, // E5
        { f: 783.99, t: 0.28, d: 0.18 }, // G5
        { f: 1046.50, t: 0.44, d: 0.35 }, // C6
        { f: 783.99, t: 0.68, d: 0.16 }, // G5
        { f: 1046.50, t: 0.84, d: 0.75 }  // C6
      ];
      seq.forEach(n => {
        this._playBellTone(n.f, now + n.t, n.d, 0.18);
        this._playBellTone(n.f * 1.5, now + n.t, n.d * 0.7, 0.06);
      });
      this.playSleighJingle();
    }

    _playBellTone(freq, startTime, duration, volume, trackForMusic = false) {
      const ctx = this.ctx;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freq, startTime);

      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * 2.0, startTime);

      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.22, startTime);

      gain.gain.setValueAtTime(0.0008, startTime);
      gain.gain.linearRampToValueAtTime(volume, startTime + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);

      osc1.connect(gain);
      osc2.connect(g2);
      g2.connect(gain);
      gain.connect(this.masterGain);

      if (trackForMusic) {
        this.activeMusicNodes.add(osc1);
        this.activeMusicNodes.add(osc2);
        this.activeMusicNodes.add(gain);
        osc1.onended = () => {
          this.activeMusicNodes.delete(osc1);
          this.activeMusicNodes.delete(osc2);
          this.activeMusicNodes.delete(gain);
        };
      }

      osc1.start(startTime);
      osc2.start(startTime);
      osc1.stop(startTime + duration + 0.03);
      osc2.stop(startTime + duration + 0.03);
    }

    _playJingleNoise(startTime, duration, volume, trackForMusic = false) {
      const ctx = this.ctx;
      const sampleCount = Math.floor(ctx.sampleRate * duration);
      const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < sampleCount; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleCount * 0.45));
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 6800;
      filter.Q.value = 2.5;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(volume, startTime);
      gain.gain.exponentialRampToValueAtTime(0.0005, startTime + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      if (trackForMusic) {
        this.activeMusicNodes.add(src);
        this.activeMusicNodes.add(gain);
        src.onended = () => {
          this.activeMusicNodes.delete(src);
          this.activeMusicNodes.delete(gain);
        };
      }

      src.start(startTime);
      src.stop(startTime + duration + 0.02);
    }

    /* ----- 120 BPM ORIGINAL FESTIVE DANCE MUSIC ----- */
    startDanceMusic() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      if (this.musicPlaying) return;
      this.musicPlaying = true;
      this.nextNoteTime = ctx.currentTime + 0.03;
      this._scheduleDanceLoop();
    }

    stopDanceMusic(resetPosition = false) {
      this.musicPlaying = false;
      if (this.musicTimer) {
        clearTimeout(this.musicTimer);
        this.musicTimer = null;
      }
      // Instant cutoff for dramatic JINGLE STOP! FREEZE!
      const ctx = this.ctx;
      if (ctx) {
        const now = ctx.currentTime;
        this.activeMusicNodes.forEach(node => {
          try {
            if (node instanceof GainNode) {
              node.gain.cancelScheduledValues(now);
              node.gain.setTargetAtTime(0.0001, now, 0.008);
            } else if (typeof node.stop === 'function') {
              node.stop(now + 0.02);
            }
          } catch (_) {}
        });
      }
      this.activeMusicNodes.clear();
      if (resetPosition) {
        this.currentStep = 0;
      }
    }

    _scheduleDanceLoop() {
      if (!this.musicPlaying || !this.ctx) return;
      const lookahead = 0.14; // schedule slightly ahead for tight 120 BPM groove
      while (this.nextNoteTime < this.ctx.currentTime + lookahead) {
        this._scheduleDanceStep(this.currentStep, this.nextNoteTime);
        this.nextNoteTime += this.secondsPerEighth;
        this.currentStep = (this.currentStep + 1) % this.melodyNotes.length;
      }
      this.musicTimer = setTimeout(() => this._scheduleDanceLoop(), 40);
    }

    _scheduleDanceStep(step, time) {
      const ctx = this.ctx;
      if (!ctx || this.muted) return;

      // 1. Marimba / festive melody lead
      const melMidi = this.melodyNotes[step];
      if (melMidi > 0) {
        const freq = this.midiToFreq(melMidi);
        this._playMarimbaNote(freq, time, 0.21, 0.15);
      }

      // 2. Sparkling glockenspiel / bell accent
      const bellMidi = this.bellAccentNotes[step];
      if (bellMidi > 0) {
        this._playBellTone(this.midiToFreq(bellMidi), time, 0.35, 0.075, true);
      }

      // 3. Bouncy rhythmic bass
      const bassMidi = this.bassNotes[step];
      if (bassMidi > 0) {
        this._playBassNote(this.midiToFreq(bassMidi), time, 0.22, 0.16);
      }

      // 4. Festive sleigh-bell shaker on off-beats & gentle kick on beats 1 & 3
      if (step % 2 === 1) {
        this._playJingleNoise(time, 0.065, 0.03, true);
      }
      if (step % 4 === 0) {
        this._playSoftKick(time, 0.16);
      }
    }

    _playMarimbaNote(freq, startTime, duration, volume) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const gain = ctx.createGain();
      const overGain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);

      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 4, startTime);
      overGain.gain.setValueAtTime(0.12, startTime);
      overGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.045);

      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.linearRampToValueAtTime(volume, startTime + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

      osc.connect(gain);
      overtone.connect(overGain);
      overGain.connect(gain);
      gain.connect(this.masterGain);

      this.activeMusicNodes.add(osc);
      this.activeMusicNodes.add(overtone);
      this.activeMusicNodes.add(gain);
      osc.onended = () => {
        this.activeMusicNodes.delete(osc);
        this.activeMusicNodes.delete(overtone);
        this.activeMusicNodes.delete(gain);
      };

      osc.start(startTime);
      overtone.start(startTime);
      osc.stop(startTime + duration + 0.02);
      overtone.stop(startTime + duration + 0.02);
    }

    _playBassNote(freq, startTime, duration, volume) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, startTime);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(420, startTime);

      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.linearRampToValueAtTime(volume, startTime + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      this.activeMusicNodes.add(osc);
      this.activeMusicNodes.add(gain);
      osc.onended = () => {
        this.activeMusicNodes.delete(osc);
        this.activeMusicNodes.delete(gain);
      };

      osc.start(startTime);
      osc.stop(startTime + duration + 0.02);
    }

    _playSoftKick(startTime, volume) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(135, startTime);
      osc.frequency.exponentialRampToValueAtTime(48, startTime + 0.09);

      gain.gain.setValueAtTime(volume, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.12);

      osc.connect(gain);
      gain.connect(this.masterGain);

      this.activeMusicNodes.add(osc);
      this.activeMusicNodes.add(gain);
      osc.onended = () => {
        this.activeMusicNodes.delete(osc);
        this.activeMusicNodes.delete(gain);
      };

      osc.start(startTime);
      osc.stop(startTime + 0.13);
    }

    /* ----- SOFT CHRISTMAS MUSIC BOX / CELESTA HOME MUSIC + SMART DUCKING ----- */
    _ensureHomeBus() {
      const ctx = this.ensureContext();
      if (!ctx) return null;
      if (!this.homeBusGain) {
        // Input bus -> dry + warm reverb -> ducking output gain -> masterGain
        this.homeInputGain = ctx.createGain();
        this.homeInputGain.gain.value = 1.0;

        this.homeBusGain = ctx.createGain();
        this.homeBusGain.gain.value = this.homeDucked ? 0.20 : 1.0;

        const delay = ctx.createDelay(0.6);
        delay.delayTime.value = 0.28;
        const feedback = ctx.createGain();
        feedback.gain.value = 0.30;
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 2300;

        this.homeInputGain.connect(this.homeBusGain);
        this.homeInputGain.connect(delay);
        delay.connect(filter);
        filter.connect(feedback);
        feedback.connect(delay);
        filter.connect(this.homeBusGain);

        this.homeBusGain.connect(this.masterGain);
        this.homeDelayNode = delay;
      }
      return this.homeInputGain;
    }

    _fadeHomeBgVolume(targetVol, durationMs = 240) {
      if (!this.homeBgAudio) return;
      if (this.homeBgFadeRaf) {
        cancelAnimationFrame(this.homeBgFadeRaf);
        this.homeBgFadeRaf = null;
      }
      const startVol = this.homeBgAudio.volume;
      const startTime = performance.now();
      const clampedTarget = Math.max(0, Math.min(1, targetVol));

      const step = (now) => {
        const elapsed = now - startTime;
        const progress = Math.min(1, elapsed / durationMs);
        const eased = progress * (2 - progress); // smooth ease-out
        this.homeBgAudio.volume = startVol + (clampedTarget - startVol) * eased;
        if (progress < 1) {
          this.homeBgFadeRaf = requestAnimationFrame(step);
        } else {
          this.homeBgAudio.volume = clampedTarget;
          this.homeBgFadeRaf = null;
        }
      };
      this.homeBgFadeRaf = requestAnimationFrame(step);
    }

    setHomeMusicDucking(isDucked) {
      this.homeDucked = !!isDucked;
      const targetBgVol = this.homeDucked ? this.HOME_VOL_DUCKED : this.HOME_VOL_NORMAL;
      if (this.homeBgAudio && !this.homeBgFailed) {
        this._fadeHomeBgVolume(targetBgVol, this.homeDucked ? 180 : 340);
      }

      // Also keep Web Audio carillon fallback ducking synced if ever used
      const targetGain = this.homeDucked ? 0.20 : 1.0;
      if (this.homeBusGain && this.ctx) {
        const now = this.ctx.currentTime;
        const tau = this.homeDucked ? 0.08 : 0.22;
        this.homeBusGain.gain.cancelScheduledValues(now);
        this.homeBusGain.gain.setTargetAtTime(targetGain, now, tau);
      }
    }

    isHomeMusicRunning() {
      if (this.homeBgAudio && !this.homeBgFailed) {
        return !this.homeBgAudio.paused;
      }
      return this.homeMusicPlaying && !!this.ctx && this.ctx.state === 'running';
    }

    startHomeMusic() {
      // Primary: official local christmas-bg.mp3 in loop at volume 0.28 (ducked to 0.06)
      // Returns Promise<boolean>: true if playing, false if blocked by browser autoplay.
      if (this.homeBgAudio && !this.homeBgFailed) {
        this.homeMusicPlaying = true;
        this.homeBgAudio.muted = this.muted;
        const targetVol = this.homeDucked ? this.HOME_VOL_DUCKED : this.HOME_VOL_NORMAL;
        if (this.homeBgAudio.paused) {
          this.homeBgAudio.volume = targetVol;
        }

        this.homeBgAudio.onerror = () => {
          this.homeBgFailed = true;
          if (this.homeMusicPlaying) {
            this._startCarillonFallback();
          }
        };

        if (!this.homeBgAudio.paused) {
          return Promise.resolve(true);
        }

        const playPromise = this.homeBgAudio.play();
        if (playPromise && typeof playPromise.then === 'function') {
          return playPromise.then(() => {
            return !this.homeBgAudio.paused;
          }).catch(err => {
            if (err && err.name !== 'NotAllowedError' && err.name !== 'AbortError') {
              this.homeBgFailed = true;
              if (this.homeMusicPlaying) {
                this._startCarillonFallback();
                return true;
              }
            }
            return false;
          });
        }
        return Promise.resolve(!this.homeBgAudio.paused);
      }

      this._startCarillonFallback();
      return Promise.resolve(!!this.ctx && this.ctx.state === 'running');
    }

    _startCarillonFallback() {
      const ctx = this.ensureContext();
      if (!ctx) return;

      this._ensureHomeBus();
      this.homeMusicPlaying = true;

      const beginLoop = () => {
        if (!this.homeMusicPlaying) return;
        this.homeNextTime = ctx.currentTime + 0.03;
        if (!this.homeMusicTimer) {
          this._scheduleHomeCarillonLoop();
        }
      };

      if (ctx.state === 'suspended') {
        ctx.resume().then(beginLoop).catch(() => {});
      } else {
        beginLoop();
      }
    }

    stopHomeMusic() {
      this.homeMusicPlaying = false;
      if (this.homeBgFadeRaf) {
        cancelAnimationFrame(this.homeBgFadeRaf);
        this.homeBgFadeRaf = null;
      }
      if (this.homeMusicTimer) {
        clearTimeout(this.homeMusicTimer);
        this.homeMusicTimer = null;
      }
      if (this.homeBgAudio) {
        try {
          this.homeBgAudio.pause();
          this.homeBgAudio.currentTime = 0;
        } catch (_) {}
      }
      const ctx = this.ctx;
      if (ctx) {
        const now = ctx.currentTime;
        this.homeActiveNodes.forEach(node => {
          try {
            if (node instanceof GainNode) {
              node.gain.cancelScheduledValues(now);
              node.gain.setTargetAtTime(0.0001, now, 0.03);
            } else if (typeof node.stop === 'function') {
              node.stop(now + 0.06);
            }
          } catch (_) {}
        });
      }
      this.homeActiveNodes.clear();
    }

    _scheduleHomeCarillonLoop() {
      if (!this.homeMusicPlaying || !this.ctx) return;
      const lookahead = 0.25;
      const beatSec = 0.625; // calm, relaxing ~96 BPM Christmas lullaby tempo
      while (this.homeNextTime < this.ctx.currentTime + lookahead) {
        const step = this.homeCarillonScore[this.homeNoteIndex];
        const dur = step.b * beatSec;

        if (step.m > 0 && !this.muted) {
          // Warm, clearly audible festive celesta / music-box melody (gain ~0.20)
          this._playCelestaTone(this.midiToFreq(step.m), this.homeNextTime, Math.max(0.75, dur * 1.45), 0.20);
        }
        if (step.h && step.h.length && !this.muted) {
          step.h.forEach(midi => {
            this._playCelestaTone(this.midiToFreq(midi), this.homeNextTime, Math.max(1.1, dur * 1.8), 0.075, true);
          });
        }

        this.homeNextTime += dur;
        this.homeNoteIndex = (this.homeNoteIndex + 1) % this.homeCarillonScore.length;
      }
      this.homeMusicTimer = setTimeout(() => this._scheduleHomeCarillonLoop(), 75);
    }

    _playCelestaTone(freq, startTime, duration, volume, isHarmony = false) {
      const ctx = this.ctx;
      const bus = this.homeInputGain || this.homeBusGain || this.masterGain;
      if (!ctx || !bus) return;

      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();
      const g2 = ctx.createGain();

      osc1.type = isHarmony ? 'sine' : 'triangle';
      osc1.frequency.setValueAtTime(freq, startTime);

      // Gentle crystalline octave-above shimmer for music-box sparkle
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 2, startTime);
      g2.gain.setValueAtTime(isHarmony ? 0.1 : 0.24, startTime);

      gain.gain.setValueAtTime(0.0004, startTime);
      gain.gain.linearRampToValueAtTime(volume, startTime + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0004, startTime + duration);

      osc1.connect(gain);
      osc2.connect(g2);
      g2.connect(gain);
      gain.connect(bus);

      this.homeActiveNodes.add(osc1);
      this.homeActiveNodes.add(osc2);
      this.homeActiveNodes.add(gain);
      osc1.onended = () => {
        this.homeActiveNodes.delete(osc1);
        this.homeActiveNodes.delete(osc2);
        this.homeActiveNodes.delete(gain);
      };

      osc1.start(startTime);
      osc2.start(startTime);
      osc1.stop(startTime + duration + 0.04);
      osc2.stop(startTime + duration + 0.04);
    }
  }

  /* ------------------------------------------------------------------------
     2. HUMANIZED VOICE ENGINE (window.speechSynthesis)
     Prioritizes Natural / Neural / Google US English / Microsoft Guy / Aria /
     Samantha / Daniel, avoiding robotic default voices.
     ------------------------------------------------------------------------ */
  class VoiceEngine {
    constructor(soundEngine) {
      this.sound = soundEngine;
      this.synth = window.speechSynthesis || null;
      this.voices = [];
      this.muted = false;
      this.currentToken = 0;
      this.activeFallbackTimer = null;
      this.activeAudio = null;   // currently playing character voice MP3 (e.g. ElevenLabs Santa)
      // Single reusable HTMLAudioElement blessed on first touch for iOS Safari / Android reliability!
      this.voiceAudioEl = new Audio();
      this.voiceAudioEl.preload = 'auto';
      this.voiceAudioEl.playsInline = true;
      this.voiceAudioUnlocked = false;
      this.missingMp3s = new Set();
      this.onSpeechStart = null; // callback(character, displayText)
      this.onSpeechEnd = null;   // callback(character)

      // Distinct child-friendly personality profiles
      this.profiles = {
        santa: {
          pitch: 0.78,
          rate: 0.90,
          preferNames: [
            'Microsoft Christopher Online',
            'Microsoft Guy Online',
            'Google UK English Male',
            'Daniel',
            'Microsoft Christopher',
            'Microsoft Guy',
            'Microsoft Ryan Online',
            'Microsoft Andrew Online',
            'Alex',
            'Google US English'
          ],
          genderHint: 'male'
        },
        elf: {
          pitch: 1.45,
          rate: 0.92,
          preferNames: [
            'Microsoft Aria Online (Natural)',
            'Microsoft Aria',
            'Microsoft Ana Online (Natural)',
            'Microsoft Jenny Online (Natural)',
            'Microsoft Emma Online (Natural)',
            'Samantha',
            'Google US English',
            'Google UK English Female',
            'Victoria'
          ],
          genderHint: 'female'
        },
        snowman: {
          pitch: 1.15,
          rate: 0.80,
          preferNames: [
            'Microsoft Brian Online (Natural)',
            'Microsoft Christopher Online (Natural)',
            'Microsoft Guy Online (Natural)',
            'Microsoft Guy',
            'Daniel',
            'Google US English',
            'Samantha'
          ],
          genderHint: 'any'
        },
        reindeer: {
          pitch: 1.32,
          rate: 0.88,
          preferNames: [
            'Microsoft Jenny Online (Natural)',
            'Microsoft Aria Online (Natural)',
            'Microsoft Aria',
            'Samantha',
            'Google US English',
            'Microsoft Ava Online (Natural)',
            'Karen'
          ],
          genderHint: 'female'
        }
      };

      this._loadVoices();
      if (this.synth && typeof this.synth.addEventListener === 'function') {
        this.synth.addEventListener('voiceschanged', () => this._loadVoices());
      } else if (this.synth) {
        this.synth.onvoiceschanged = () => this._loadVoices();
      }
    }

    _loadVoices() {
      if (!this.synth) return;
      const list = this.synth.getVoices();
      if (list && list.length > 0) {
        this.voices = list;
      }
    }

    _scoreVoice(voice, profile) {
      const name = (voice.name || '').toLowerCase();
      const lang = (voice.lang || '').toLowerCase();

      // Must be English
      if (!lang.startsWith('en')) return -1000;

      let score = 0;
      if (lang === 'en-us') score += 25;
      else if (lang === 'en-gb') score += 20;
      else score += 10;

      // Strongly boost Natural / Neural / High-quality voices
      if (name.includes('natural')) score += 120;
      if (name.includes('neural')) score += 110;
      if (name.includes('google uk english male')) score += 115;
      if (name.includes('google us english')) score += 95;
      if (name.includes('google uk english')) score += 85;
      if (name.includes('online')) score += 55;

      // Penalize classic metallic/robotic legacy SAPI voices
      if (name.includes('david') || name.includes('zira') || name.includes('mark') || name.includes('hazel')) {
        score -= 45;
      }
      if (name.includes('espeak') || name.includes('compact') || name.includes('robot')) {
        score -= 90;
      }

      // Check character-specific preferred voice list
      for (let i = 0; i < profile.preferNames.length; i++) {
        const pref = profile.preferNames[i].toLowerCase();
        if (name.includes(pref)) {
          score += 180 - i * 12;
          break;
        }
      }

      // Gender affinity bonus for distinct character contrast
      if (profile.genderHint === 'male') {
        if (/(guy|daniel|ryan|andrew|brian|christopher|male|alex|george|arthur|oliver)/.test(name)) {
          score += 40;
        }
        if (/(aria|samantha|jenny|ana|female|emma|ava|victoria|karen|susan|zira)/.test(name)) {
          score -= 25;
        }
      } else if (profile.genderHint === 'female') {
        if (/(aria|samantha|jenny|ana|emma|ava|female|victoria|karen|sonia|libby)/.test(name)) {
          score += 40;
        }
        if (/(guy|daniel|ryan|male|david|mark)/.test(name)) {
          score -= 25;
        }
      }

      return score;
    }

    pickVoice(character) {
      if (!this.voices.length) this._loadVoices();
      if (!this.voices.length) return null;

      const profile = this.profiles[character] || this.profiles.santa;
      let best = null;
      let bestScore = -Infinity;

      for (const v of this.voices) {
        const s = this._scoreVoice(v, profile);
        if (s > bestScore) {
          bestScore = s;
          best = v;
        }
      }
      return bestScore > -500 ? best : this.voices.find(v => (v.lang || '').toLowerCase().startsWith('en')) || this.voices[0];
    }

    unlockAudio() {
      if (this.voiceAudioUnlocked) return;
      this.voiceAudioUnlocked = true;
      if (this.activeAudio) return; // already playing a real MP3
      try {
        const silentWav = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
        this.voiceAudioEl.muted = true;
        this.voiceAudioEl.src = silentWav;
        const p = this.voiceAudioEl.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            if (!this.activeAudio) {
              this.voiceAudioEl.pause();
              this.voiceAudioEl.currentTime = 0;
              this.voiceAudioEl.muted = false;
            }
          }).catch(() => {
            this.voiceAudioEl.muted = false;
          });
        }
      } catch (_) {
        this.voiceAudioEl.muted = false;
      }
    }

    _stopActiveAudio() {
      if (this.activeAudio) {
        try {
          this.activeAudio.onplay = null;
          this.activeAudio.onended = null;
          this.activeAudio.onerror = null;
          this.activeAudio.pause();
          this.activeAudio.currentTime = 0;
        } catch (_) {}
        this.activeAudio = null;
      }
    }

    setMuted(flag) {
      this.muted = !!flag;
      if (this.muted) {
        this.cancel();
      }
    }

    cancel() {
      this.currentToken++;
      this._stopActiveAudio();
      if (this.activeFallbackTimer) {
        clearTimeout(this.activeFallbackTimer);
        this.activeFallbackTimer = null;
      }
      if (this.synth) {
        try {
          this.synth.cancel();
        } catch (_) {}
      }
      if (this.onSpeechEnd) {
        this.onSpeechEnd(null);
      }
    }

    /**
     * Prepare text for English SpeechSynthesisUtterance:
     * - Always lowercase (prevents TTS from spelling words like "HAT" as "H-A-T")
     * - Standalone "hat" is passed simply as "hat" (lowercase, no article)
     * - Warm, measured "Ho! Ho! Ho!" delivery for Santa
     */
    _prepareSpokenText(rawText) {
      let spoken = String(rawText || '').trim().toLowerCase();
      // Deliver Santa's laugh warmly & clearly
      spoken = spoken.replace(/\bho,\s*ho,\s*ho!*/gi, 'ho! ho! ho!');
      // Standalone "hat" / "hat!" -> simply "hat" in lowercase
      if (/^hat[.!?]*$/.test(spoken)) {
        spoken = 'hat';
      } else {
        spoken = spoken.replace(/\bhat!/g, 'hat.');
      }
      return spoken;
    }

    /**
     * Auto-resolve ElevenLabs Santa MP3 filename whenever character === 'santa'.
     * Uses explicit options.mp3 if provided, or matches known Santa phrases cleanly.
     */
    _resolveSantaMp3(text, explicitMp3) {
      if (explicitMp3) return explicitMp3;
      const t = String(text || '').trim().toLowerCase();
      const toyMatchers = [
        { key: 'christmas-tree', pattern: 'christmas\\s+tree' },
        { key: 'candy-cane',     pattern: 'candy\\s+cane' },
        { key: 'tree',           pattern: 'tree' },
        { key: 'star',           pattern: 'star' },
        { key: 'bell',           pattern: 'bell' },
        { key: 'gift',           pattern: 'gift' },
        { key: 'snowman',        pattern: 'snowman' },
        { key: 'reindeer',       pattern: 'reindeer' },
        { key: 'sock',           pattern: 'sock' },
        { key: 'candy',          pattern: 'candy' },
        { key: 'hat',            pattern: 'hat' },
        { key: 'sleigh',         pattern: 'sleigh' }
      ];

      if (t.includes('welcome to my toy factory') || (t.includes('merry christmas') && t.includes("let's play"))) return 'santa-welcome.mp3';
      if (t.includes('tap a toy')) return 'santa-tap-toy.mp3';
      if (t.includes('try again')) return 'santa-try-again.mp3';
      if (t.includes('golden cup')) return 'santa-win-cup.mp3';
      if (t.includes('found all the toys')) return 'santa-win-memory.mp3';
      if (t.includes('merry christmas champion')) return 'santa-win-shadows.mp3';

      for (const toy of toyMatchers) {
        const findRe = new RegExp(`find the[.\\s]+${toy.pattern}\\b`);
        if (findRe.test(t)) return `santa-find-${toy.key}.mp3`;
        const isRe = new RegExp(`it(?:'s|\\s+is) a\\s+${toy.pattern}\\b`);
        if (isRe.test(t)) return `santa-is-${toy.key}.mp3`;
      }
      return null;
    }

    /**
     * Speak as a specific character: 'santa' | 'elf' | 'snowman' | 'reindeer'
     * Automatically plays local ElevenLabs MP3 files for Santa (keeping speech
     * bubble + .speaking animation synced from onplay -> onended), falling back
     * to speechSynthesis only if an MP3 file is missing or cannot play.
     * Returns a Promise that resolves when playback finishes (or is cancelled).
     */
    speakAs(character, text, options = {}) {
      const {
        bubbleText = text,
        interrupt = true,
        mp3 = null,
        autoplayProbe = false
      } = options;
      const myToken = interrupt ? ++this.currentToken : this.currentToken;
      const spokenText = this._prepareSpokenText(text);
      const resolvedMp3 = character === 'santa' ? this._resolveSantaMp3(text, mp3) : mp3;

      if (interrupt) {
        this._stopActiveAudio();
        if (this.activeFallbackTimer) {
          clearTimeout(this.activeFallbackTimer);
          this.activeFallbackTimer = null;
        }
        if (this.synth) {
          try { this.synth.cancel(); } catch (_) {}
        }
      }

      return new Promise(resolve => {
        const startTtsFallback = () => {
          if (myToken !== this.currentToken) {
            resolve(false);
            return;
          }

          // If muted or no speechSynthesis, still show bubble & animation briefly!
          if (this.muted || !this.synth || typeof SpeechSynthesisUtterance === 'undefined') {
            if (autoplayProbe) {
              resolve(false);
              return;
            }
            if (this.onSpeechStart) this.onSpeechStart(character, bubbleText);
            const dur = Math.max(950, Math.min(2600, text.length * 65));
            this.activeFallbackTimer = setTimeout(() => {
              if (myToken === this.currentToken && this.onSpeechEnd) {
                this.onSpeechEnd(character);
              }
              resolve(true);
            }, dur);
            return;
          }

          const profile = this.profiles[character] || this.profiles.santa;
          const utterance = new SpeechSynthesisUtterance(spokenText);
          const voice = this.pickVoice(character);
          if (voice) {
            utterance.voice = voice;
            utterance.lang = voice.lang || 'en-US';
          } else {
            utterance.lang = 'en-US';
          }
          utterance.pitch = profile.pitch;
          utterance.rate = profile.rate;
          utterance.volume = 1.0;

          let started = false;
          let finished = false;
          let startTime = 0;

          const finish = (completed) => {
            if (finished) return;
            finished = true;
            if (this.activeFallbackTimer) {
              clearTimeout(this.activeFallbackTimer);
              this.activeFallbackTimer = null;
            }
            if (myToken === this.currentToken && this.onSpeechEnd) {
              this.onSpeechEnd(character);
            }
            resolve(completed);
          };

          const triggerVisualStart = () => {
            if (started || finished || myToken !== this.currentToken) return;
            started = true;
            startTime = Date.now();
            if (this.onSpeechStart) {
              this.onSpeechStart(character, bubbleText);
            }
          };

          utterance.onstart = () => {
            if (myToken !== this.currentToken) return;
            triggerVisualStart();
          };

          utterance.onend = () => {
            if (myToken !== this.currentToken) {
              finish(false);
              return;
            }
            if (!started) {
              triggerVisualStart();
              const visualMs = Math.max(1300, Math.min(2800, text.length * 60));
              clearTimeout(this.activeFallbackTimer);
              this.activeFallbackTimer = setTimeout(() => finish(true), visualMs);
              return;
            }
            const elapsed = Date.now() - startTime;
            const minVisible = 650;
            if (elapsed < minVisible) {
              clearTimeout(this.activeFallbackTimer);
              this.activeFallbackTimer = setTimeout(() => finish(true), minVisible - elapsed);
            } else {
              finish(true);
            }
          };

          utterance.onerror = () => {
            if (myToken !== this.currentToken) {
              finish(false);
              return;
            }
            if (!started) {
              triggerVisualStart();
              const visualMs = Math.max(1300, Math.min(2800, text.length * 60));
              clearTimeout(this.activeFallbackTimer);
              this.activeFallbackTimer = setTimeout(() => finish(true), visualMs);
            } else {
              finish(false);
            }
          };

          const estimatedMs = Math.max(2400, Math.min(6500, text.length * 105 + 1500));
          this.activeFallbackTimer = setTimeout(() => {
            if (!started && myToken === this.currentToken) {
              triggerVisualStart();
              setTimeout(() => finish(true), 1300);
            } else {
              finish(true);
            }
          }, estimatedMs);

          this._currentUtterance = utterance;
          const dispatchSpeak = () => {
            if (myToken !== this.currentToken || finished) return;
            try {
              this.synth.speak(utterance);
              setTimeout(() => {
                if (!started && !finished && myToken === this.currentToken) {
                  triggerVisualStart();
                }
              }, 160);
            } catch (_) {
              triggerVisualStart();
              setTimeout(() => finish(false), 1400);
            }
          };

          if (interrupt) {
            setTimeout(dispatchSpeak, 35);
          } else {
            dispatchSpeak();
          }
        };

        const startSpeaking = () => {
          if (myToken !== this.currentToken) {
            resolve(false);
            return;
          }

          // Try local MP3 first when resolved (reuses blessed voiceAudioEl for iOS Safari / Android!)
          if (resolvedMp3 && !this.muted && !this.missingMp3s.has(resolvedMp3)) {
            this.voiceAudioUnlocked = true;
            let settled = false;
            let visualStarted = false;
            const audio = this.voiceAudioEl;
            try {
              audio.onplay = null;
              audio.onended = null;
              audio.onerror = null;
              audio.pause();
            } catch (_) {}
            audio.muted = false;
            audio.volume = 1.0;
            audio.src = resolvedMp3;
            audio.currentTime = 0;
            this.activeAudio = audio;

            const cleanupAudio = () => {
              audio.onplay = null;
              audio.onended = null;
              audio.onerror = null;
              if (this.activeAudio === audio) {
                this.activeAudio = null;
              }
            };

            const notifyStart = () => {
              if (visualStarted || settled || myToken !== this.currentToken) return;
              visualStarted = true;
              if (this.onSpeechStart) {
                this.onSpeechStart(character, bubbleText);
              }
            };

            const fallbackFromMp3 = (blockedByAutoplay = false) => {
              if (settled) return;
              settled = true;
              cleanupAudio();
              if (myToken !== this.currentToken) {
                resolve(false);
                return;
              }
              if (autoplayProbe && blockedByAutoplay) {
                resolve(false);
                return;
              }
              startTtsFallback();
            };

            audio.onplay = () => {
              if (settled) return;
              if (myToken !== this.currentToken) {
                settled = true;
                try { audio.pause(); audio.currentTime = 0; } catch (_) {}
                cleanupAudio();
                resolve(false);
                return;
              }
              notifyStart();
            };

            audio.onended = () => {
              if (settled) return;
              settled = true;
              cleanupAudio();
              if (myToken === this.currentToken && this.onSpeechEnd) {
                this.onSpeechEnd(character);
              }
              resolve(true);
            };

            audio.onerror = () => {
              this.missingMp3s.add(resolvedMp3);
              fallbackFromMp3(false);
            };

            const playPromise = audio.play();
            if (playPromise && typeof playPromise.then === 'function') {
              playPromise.then(() => {
                if (settled) return;
                if (myToken !== this.currentToken) {
                  settled = true;
                  try { audio.pause(); audio.currentTime = 0; } catch (_) {}
                  cleanupAudio();
                  resolve(false);
                  return;
                }
                notifyStart();
              }).catch(err => {
                const isAutoplayBlock = err && err.name === 'NotAllowedError';
                if (!isAutoplayBlock && err && err.name === 'NotSupportedError') {
                  this.missingMp3s.add(resolvedMp3);
                }
                fallbackFromMp3(isAutoplayBlock);
              });
            } else {
              notifyStart();
            }
            return;
          }

          startTtsFallback();
        };

        // Reindeer speaks preceded by Web Audio API sleigh-bell jingle!
        if (character === 'reindeer') {
          this.sound.playSleighJingle();
          setTimeout(startSpeaking, 320);
        } else {
          startSpeaking();
        }
      });
    }

    /**
     * Speak a sequence of character lines smoothly without overlapping.
     */
    async speakSequence(items) {
      const seqToken = ++this.currentToken;
      this._stopActiveAudio();
      if (this.activeFallbackTimer) {
        clearTimeout(this.activeFallbackTimer);
        this.activeFallbackTimer = null;
      }
      if (this.synth) {
        try { this.synth.cancel(); } catch (_) {}
      }

      for (const item of items) {
        if (seqToken !== this.currentToken) return false;
        if (item.before) item.before();
        await this.speakAs(item.who, item.text, {
          bubbleText: item.bubbleText || item.text,
          mp3: item.mp3 || null,
          interrupt: false
        });
        if (seqToken !== this.currentToken) return false;
        if (item.pauseAfter) {
          await new Promise(r => setTimeout(r, item.pauseAfter));
        }
      }
      return seqToken === this.currentToken;
    }
  }

  // Expose globally for game.js
  const soundEngine = new SoundEngine();
  const voiceEngine = new VoiceEngine(soundEngine);

  window.SoundEngine = soundEngine;
  window.VoiceEngine = voiceEngine;
  window.speakAs = (character, text, options) => voiceEngine.speakAs(character, text, options);
})();
