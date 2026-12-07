const clips = {
  bell: { url: '/assets/ours/bell.wav', gain: 0.46 },
  cream: { url: '/assets/ours/cream-cue.m4a', gain: 1.2 },
};

// Resume inside the tap. Once unlocked, Safari can play the cue on the animation timeline.
export class BakerySounds {
  private context?: AudioContext;
  private buffers = new Map<keyof typeof clips, Promise<AudioBuffer>>();
  private active?: AudioBufferSourceNode;
  private generation = 0;

  async play(name: keyof typeof clips, delay = 0) {
    this.stop();
    const generation = this.generation;
    try {
      const context = this.context ??= new AudioContext();
      const ready = context.resume();
      const start = context.currentTime + delay;
      const bufferFor = (id: keyof typeof clips) => {
        let buffer = this.buffers.get(id);
        if (!buffer) {
          buffer = fetch(clips[id].url).then(r => r.arrayBuffer()).then(bytes => context.decodeAudioData(bytes));
          this.buffers.set(id, buffer);
          void buffer.catch(() => this.buffers.delete(id));
        }
        return buffer;
      };
      if (name === 'bell') void bufferFor('cream');
      const [buffer] = await Promise.all([bufferFor(name), ready]);
      if (generation !== this.generation || document.hidden) return;
      const source = context.createBufferSource();
      const gain = context.createGain();
      source.buffer = buffer;
      gain.gain.value = clips[name].gain;
      source.connect(gain).connect(context.destination);
      source.onended = () => { source.disconnect(); gain.disconnect(); };
      source.start(Math.max(context.currentTime, start));
      this.active = source;
    } catch { /* Visual interactions also work without audio output. */ }
  }

  stop() {
    this.generation++;
    this.active?.stop();
    this.active = undefined;
  }

  close() {
    this.stop();
    if (this.context) void this.context.close().catch(() => {});
    this.context = undefined;
    this.buffers.clear();
  }
}
