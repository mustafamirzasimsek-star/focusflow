/** One audio context for all short cues. Unlock it on an actual user gesture. */
export function createWebSoundPlayer(
  createContext: () => AudioContext | undefined,
  loadBytes: (source: number) => Promise<ArrayBuffer>,
) {
  let context: AudioContext | undefined;
  let active: AudioBufferSourceNode | undefined;
  const buffers = new Map<number, Promise<AudioBuffer>>();

  function getContext() {
    if (!context || context.state === 'closed') {
      buffers.clear();
      context = createContext();
    }
    return context;
  }

  function unlock() {
    const ctx = getContext();
    if (!ctx || ctx.state === 'running') return Promise.resolve();
    // Call resume now, before storage, network or React continuations.
    try { return ctx.resume().catch(() => {}); } catch { return Promise.resolve(); }
  }

  function load(ctx: AudioContext, source: number) {
    let result = buffers.get(source);
    if (!result) {
      result = loadBytes(source).then((bytes) => ctx.decodeAudioData(bytes)).catch((error: unknown) => {
        if (buffers.get(source) === result) buffers.delete(source);
        throw error;
      });
      buffers.set(source, result);
    }
    return result;
  }

  function prepare(sources: number[]) {
    const ctx = getContext();
    if (ctx) for (const source of sources) void load(ctx, source).catch(() => {});
  }

  function stop() {
    if (!active) return;
    const previous = active;
    active = undefined;
    try { previous.stop(); } catch { /* Already ended. */ }
    previous.disconnect();
  }

  async function play(source: number, allowed: () => boolean) {
    const ctx = context;
    if (!ctx || ctx.state === 'closed' || !allowed()) return false;
    let candidate: AudioBufferSourceNode | undefined;
    try {
      const buffer = await load(ctx, source);
      if (ctx !== context || ctx.state !== 'running' || !allowed()) return false;
      const node = ctx.createBufferSource();
      candidate = node;
      node.buffer = buffer;
      stop();
      node.connect(ctx.destination);
      node.onended = () => {
        if (active === node) active = undefined;
        node.disconnect();
      };
      active = node;
      node.start();
      return true;
    } catch {
      // A slow, failed tap must not stop a newer timer alert.
      if (candidate && active === candidate) stop();
      else candidate?.disconnect();
      return false;
    }
  }

  return { unlock, prepare, play, stop };
}
