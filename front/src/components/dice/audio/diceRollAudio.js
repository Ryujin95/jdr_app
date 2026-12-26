export const DICE_ROLL_SOUND_URL = `${import.meta.env?.BASE_URL ?? "/"}sounds/dice-roll.wav`;

const VOLUME = 0.65;
const FADE_IN_SECONDS = 0.006;
const FADE_OUT_SECONDS = 0.08;
const STOP_FADE_SECONDS = 0.02;

function createBrowserContext() {
  const AudioContext = globalThis.AudioContext || globalThis.webkitAudioContext;
  return AudioContext ? new AudioContext() : null;
}

// One controller per panel, one source per throw, independent of the 3D renderers.
export function createDiceRollAudio({
  url = DICE_ROLL_SOUND_URL,
  createContext = createBrowserContext,
  fetchSound = (...args) => globalThis.fetch(...args),
  now = () => performance.now(),
} = {}) {
  let context;
  let buffer;
  let loading;
  let request;
  let activeVoice;
  let generation = 0;
  let disposed = false;
  const voices = new Set();

  function getContext() {
    if (!context || context.state === "closed") context = createContext();
    return context;
  }

  function closeContext() {
    if (!context || context.state === "closed") return;
    try {
      Promise.resolve(context.close()).catch(() => {});
    } catch {
      // Unsupported or unavailable audio must never interrupt a dice throw.
    }
  }

  function release(voice) {
    voice.source.onended = null;
    voice.source.disconnect();
    voice.gain.disconnect();
    voices.delete(voice);
    if (activeVoice === voice) activeVoice = null;
    if (disposed && voices.size === 0) closeContext();
  }

  async function prepare() {
    if (disposed) return null;
    try {
      const audioContext = getContext();
      if (!audioContext) return null;
      if (buffer) return buffer;
      if (!loading) {
        request = new AbortController();
        loading = (async () => {
          const response = await fetchSound(url, { signal: request.signal });
          if (!response.ok) throw new Error("Dice sound unavailable");
          const decoded = await audioContext.decodeAudioData(await response.arrayBuffer());
          if (!Number.isFinite(decoded.duration) || decoded.duration <= 0) return null;
          if (!disposed) buffer = decoded;
          return disposed ? null : decoded;
        })().catch(() => null).finally(() => {
          loading = null;
        });
      }
      return await loading;
    } catch {
      return null;
    }
  }

  function stop() {
    generation += 1; // Also invalidates playback still waiting for a download/resume.
    const voice = activeVoice;
    activeVoice = null;
    if (!voice) return;
    try {
      const at = context.currentTime;
      const end = Math.min(voice.end, at + STOP_FADE_SECONDS);
      if (end <= at || context.state !== "running") {
        voice.source.stop();
        release(voice);
        return;
      }
      const volume = voice.gain.gain;
      if (volume.cancelAndHoldAtTime) volume.cancelAndHoldAtTime(at);
      else {
        volume.cancelScheduledValues(at);
        volume.setValueAtTime(volume.value, at);
      }
      volume.linearRampToValueAtTime(0, end);
      voice.source.stop(end);
    } catch {
      release(voice);
    }
  }

  async function play(durationMs) {
    if (disposed || !Number.isFinite(durationMs) || durationMs <= 0) return false;
    stop();
    const ticket = generation;
    const startedAt = now();
    let voice;
    try {
      const audioContext = getContext();
      if (!audioContext) return false;
      // Resume synchronously in the click handler, before awaiting preload/decode.
      const resume = audioContext.state === "running" ? undefined : audioContext.resume();
      const [sound] = await Promise.all([prepare(), resume]);
      if (!sound || disposed || ticket !== generation) return false;

      const elapsed = Math.max(0, (now() - startedAt) / 1000);
      const duration = durationMs / 1000;
      const remaining = duration - elapsed;
      if (remaining <= 0) return false;

      const source = audioContext.createBufferSource();
      const gain = audioContext.createGain();
      const start = audioContext.currentTime;
      const end = start + remaining;
      const rate = sound.duration / duration;
      voice = { source, gain, end };
      voices.add(voice);
      activeVoice = voice;
      source.buffer = sound;
      source.loop = false;
      source.playbackRate.setValueAtTime(rate, start);
      source.connect(gain);
      gain.connect(audioContext.destination);

      // Stretch the original once to the existing throw duration; never loop it.
      const attack = Math.min(FADE_IN_SECONDS, remaining / 4);
      const releaseTime = Math.min(FADE_OUT_SECONDS, remaining / 4);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(VOLUME, start + attack);
      gain.gain.setValueAtTime(VOLUME, end - releaseTime);
      gain.gain.linearRampToValueAtTime(0, end);
      source.onended = () => release(voice);
      // A late decode skips the elapsed portion, so it cannot outlast the dice.
      source.start(start, elapsed * rate);
      source.stop(end);
      return true;
    } catch {
      if (voice) {
        try { voice.source.stop(); } catch { /* The source may not have started. */ }
        release(voice);
      }
      return false;
    }
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    stop();
    request?.abort();
    buffer = null;
    // Let the short stop fade finish before releasing the audio device.
    if (voices.size === 0) closeContext();
  }

  return { prepare, play, stop, dispose };
}
