// Both clinic arrangements share an audio clock. Switching their gains leaves
// their playheads aligned, even if a question opens halfway through a bar.
export class BackgroundMusic {
  constructor(enabled) {
    this.enabled = enabled;
    this.scene = null;
    this.voices = [];
    this.focus = false;
    this.voiceActive = false;
    this.held = false;
    this.load = null;
  }

  activate() {
    if (!this.scene || !this.enabled) return;
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    if (!this.ctx) {
      try { this.ctx = new Audio(); } catch { return; }
    }
    if (!this.held && this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
    if (!this.load && !this.voices.length) this.start();
  }

  setScene(scene) {
    if (scene === this.scene) return;
    this.load?.abort();
    this.load = null;
    const now = this.ctx?.currentTime || 0;
    for (const { source, gain } of this.voices) {
      this.fade(gain, 0, .65);
      source.stop(this.ctx.state === 'running' ? now + .7 : now);
    }
    this.voices = [];
    this.scene = scene;
    this.focus = false;
    this.activate();
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    if (enabled) this.activate();
    this.mix();
  }

  setHeld(held) {
    if (this.held === held) return;
    this.held = held;
    if (!this.ctx) return;
    if (held) this.ctx.suspend().catch(() => {});
    else this.activate();
  }

  setFocus(focus) {
    if (focus === this.focus) return;
    this.focus = focus;
    this.mix();
  }

  setVoiceActive(active) {
    if (active === this.voiceActive) return;
    this.voiceActive = active;
    this.mix();
  }

  fade(node, value, duration) {
    const p = node.gain, now = this.ctx.currentTime;
    if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(now);
    else {
      p.cancelScheduledValues(now);
      p.setValueAtTime(p.value, now);
    }
    p.linearRampToValueAtTime(value, now + duration);
  }

  mix() {
    for (const { id, gain } of this.voices) {
      const active = this.scene !== 'clinic' || id === (this.focus ? 'focus' : 'clinic');
      const volume = this.scene === 'clinic' ? .63 : this.scene === 'story' ? .23 : .36;
      this.fade(gain, active && this.enabled ? volume * (this.voiceActive ? .45 : 1) : 0, .35);
    }
  }

  async buffer(id, signal) {
    // Keep the lossless audition track as a fallback for AAC-less browsers.
    const paths = ['playback/' + id + '.m4a', id + '.wav'];
    for (const path of paths) {
      try {
        const response = await fetch(new URL('./music/' + path, import.meta.url), { signal });
        if (!response.ok) throw new Error('Audio file unavailable');
        return await this.ctx.decodeAudioData(await response.arrayBuffer());
      } catch (err) {
        if (signal.aborted || path === paths[1]) throw err;
      }
    }
  }

  async start() {
    const job = new AbortController();
    this.load = job;
    const ids = this.scene === 'clinic' ? ['clinic', 'focus'] : [this.scene];
    try {
      const buffers = await Promise.all(ids.map(id => this.buffer(id, job.signal)));
      if (job.signal.aborted) return;
      const when = this.ctx.currentTime + .025;
      // AAC decoders may retain encoder padding. Loop at the musical downbeat.
      const duration = this.scene === 'clinic' ? Math.min(96 * 60 / 88, ...buffers.map(b => b.duration)) : buffers[0].duration;
      this.voices = buffers.map((buffer, i) => {
        const source = this.ctx.createBufferSource(), gain = this.ctx.createGain();
        source.buffer = buffer;
        source.loop = true;
        source.loopEnd = duration;
        gain.gain.value = 0;
        source.connect(gain);
        gain.connect(this.ctx.destination);
        source.onended = () => { source.disconnect(); gain.disconnect(); };
        source.start(when);
        return { id: ids[i], source, gain };
      });
      this.mix();
    } catch (err) {
      if (!job.signal.aborted) console.warn('BGM을 불러오지 못했습니다.', err);
    } finally {
      if (this.load === job) this.load = null;
    }
  }
}
