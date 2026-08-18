/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

class AudioSynthesizer {
  private ctx: AudioContext | null = null;

  private initCtx() {
    if (!this.ctx) {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContextClass) {
        this.ctx = new AudioContextClass();
      }
    }
    // Resume context if it was suspended (browser autoplay policies)
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  // Sweet short bubble pop for buttons/checkboxes
  playClick() {
    try {
      this.initCtx();
      if (!this.ctx) return;
      
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(400, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1200, this.ctx.currentTime + 0.08);
      
      gain.gain.setValueAtTime(0.08, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.08);
      
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      
      osc.start();
      osc.stop(this.ctx.currentTime + 0.1);
    } catch (e) {
      console.warn('Audio Synth Error:', e);
    }
  }

  // Smooth slide-whoosh for sending messages
  playSend() {
    try {
      this.initCtx();
      if (!this.ctx) return;
      
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(150, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(800, this.ctx.currentTime + 0.15);
      
      gain.gain.setValueAtTime(0, this.ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.05, this.ctx.currentTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.15);
      
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      
      osc.start();
      osc.stop(this.ctx.currentTime + 0.16);
    } catch (e) {
      console.warn('Audio Synth Error:', e);
    }
  }

  // Friendly descending chime for receiving a message
  playReceive() {
    try {
      this.initCtx();
      if (!this.ctx) return;
      
      const now = this.ctx.currentTime;
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc1.frequency.setValueAtTime(600, now);
      osc1.frequency.exponentialRampToValueAtTime(300, now + 0.2);
      
      osc2.frequency.setValueAtTime(450, now);
      osc2.frequency.exponentialRampToValueAtTime(225, now + 0.22);
      
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      
      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(this.ctx.destination);
      
      osc1.start();
      osc2.start();
      osc1.stop(now + 0.25);
      osc2.stop(now + 0.25);
    } catch (e) {
      console.warn('Audio Synth Error:', e);
    }
  }

  // Play magical sparkle sound on healthy habit success
  playSuccess() {
    try {
      this.initCtx();
      if (!this.ctx) return;
      
      const now = this.ctx.currentTime;
      const freqs = [523.25, 659.25, 783.99, 1046.5]; // C, E, G, C arpeggio
      
      freqs.forEach((freq, idx) => {
        if (!this.ctx) return;
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(freq, now + idx * 0.07);
        
        g.gain.setValueAtTime(0.04, now + idx * 0.07);
        g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.25);
        
        o.connect(g);
        g.connect(this.ctx.destination);
        
        o.start(now + idx * 0.07);
        o.stop(now + idx * 0.07 + 0.3);
      });
    } catch (e) {
      console.warn('Audio Synth Error:', e);
    }
  }

  // Dial tone simulation (Dual Tone Multi-Frequency: 350Hz + 440Hz standard)
  private dialToneOsc1: OscillatorNode | null = null;
  private dialToneOsc2: OscillatorNode | null = null;
  private dialToneGain: GainNode | null = null;

  startRinging() {
    try {
      this.initCtx();
      if (!this.ctx) return;
      this.stopRinging();

      const now = this.ctx.currentTime;
      this.dialToneOsc1 = this.ctx.createOscillator();
      this.dialToneOsc2 = this.ctx.createOscillator();
      this.dialToneGain = this.ctx.createGain();

      // standard telecom ring frequencies combined: 440Hz & 480Hz
      this.dialToneOsc1.frequency.setValueAtTime(440, now);
      this.dialToneOsc2.frequency.setValueAtTime(480, now);
      
      this.dialToneGain.gain.setValueAtTime(0.05, now);
      
      this.dialToneOsc1.connect(this.dialToneGain);
      this.dialToneOsc2.connect(this.dialToneGain);
      this.dialToneGain.connect(this.ctx.destination);

      this.dialToneOsc1.start();
      this.dialToneOsc2.start();

      // Create a modulated ring interval: 2 seconds on, 4 seconds off
      let ringCount = 0;
      const interval = setInterval(() => {
        if (!this.dialToneGain || !this.ctx) {
          clearInterval(interval);
          return;
        }
        const time = this.ctx.currentTime;
        if (ringCount % 2 === 0) {
          this.dialToneGain.gain.setTargetAtTime(0.06, time, 0.1);
        } else {
          this.dialToneGain.gain.setTargetAtTime(0.001, time, 0.1);
        }
        ringCount++;
      }, 1500);

      (this as any).ringInterval = interval;
    } catch (e) {
      console.warn('Audio Synth Error:', e);
    }
  }

  stopRinging() {
    if ((this as any).ringInterval) {
      clearInterval((this as any).ringInterval);
      (this as any).ringInterval = null;
    }

    try {
      if (this.dialToneOsc1) {
        this.dialToneOsc1.stop();
        this.dialToneOsc1.disconnect();
        this.dialToneOsc1 = null;
      }
      if (this.dialToneOsc2) {
        this.dialToneOsc2.stop();
        this.dialToneOsc2.disconnect();
        this.dialToneOsc2 = null;
      }
      if (this.dialToneGain) {
        this.dialToneGain.disconnect();
        this.dialToneGain = null;
      }
    } catch (e) {}
  }

  // Connected chimes
  playCallConnected() {
    try {
      this.initCtx();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.setValueAtTime(554.37, now + 0.1); // C#
      osc.frequency.setValueAtTime(659.25, now + 0.2); // E
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.4);
      
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(now + 0.55);
    } catch (e) {}
  }

  // Classic three busy-beeps on hanging up
  playCallDisconnected() {
    try {
      this.initCtx();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const t = [0, 0.2, 0.4];
      t.forEach((delay) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.frequency.setValueAtTime(425, now + delay);
        gain.gain.setValueAtTime(0.05, now + delay);
        gain.gain.setValueAtTime(0.05, now + delay + 0.1);
        gain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.12);
        
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now + delay);
        osc.stop(now + delay + 0.15);
      });
    } catch (e) {}
  }
}

export const synths = new AudioSynthesizer();
