export function deferredAudio() {
  let resolve;
  let reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}

function audioParam() {
  return {
    value: 0,
    events: [],
    setValueAtTime(value, at) { this.value = value; this.events.push(["set", value, at]); },
    linearRampToValueAtTime(value, at) { this.events.push(["ramp", value, at]); },
    cancelAndHoldAtTime(at) { this.events.push(["hold", at]); },
    cancelScheduledValues(at) { this.events.push(["cancel", at]); },
  };
}

// Models the Web Audio clock and records public API calls, not controller internals.
export function createAudioFixture({ now } = {}) {
  let milliseconds = 0;
  const clock = now || (() => milliseconds);
  const sources = [];
  const gains = [];
  const requests = [];
  const fixture = {
    duration: 293394 / 264600,
    sources,
    gains,
    requests,
    response: { ok: true, arrayBuffer: async () => new ArrayBuffer(8) },
    advance(ms) { milliseconds += ms; this.finishDue(); },
    finishDue() {
      for (const source of sources) {
        if (!source.finished && source.stopAt <= context.currentTime) {
          source.finished = true;
          source.onended?.();
        }
      }
    },
  };
  const context = {
    state: "running",
    get currentTime() { return 10 + clock() / 1000; },
    destination: {},
    resumeCalls: 0,
    closeCalls: 0,
    decodeCalls: 0,
    async resume() {
      this.resumeCalls += 1;
      if (fixture.resumeError) throw fixture.resumeError;
      if (fixture.resumePending) await fixture.resumePending;
      this.state = "running";
    },
    async close() { this.closeCalls += 1; this.state = "closed"; },
    async decodeAudioData(bytes) {
      this.decodeCalls += 1;
      if (!(bytes instanceof ArrayBuffer)) throw new Error("Expected audio bytes");
      if (fixture.decodeError) throw fixture.decodeError;
      return { duration: fixture.duration };
    },
    createBufferSource() {
      const source = {
        playbackRate: audioParam(),
        loop: true,
        connections: [],
        startCalls: [],
        stopCalls: [],
        stopAt: Infinity,
        disconnected: false,
        connect(node) { this.connections.push(node); },
        disconnect() { this.disconnected = true; },
        start(...args) {
          if (fixture.startError) throw fixture.startError;
          this.startCalls.push(args);
        },
        stop(at = context.currentTime) { this.stopAt = at; this.stopCalls.push(at); },
      };
      sources.push(source);
      return source;
    },
    createGain() {
      const gain = {
        gain: audioParam(),
        connections: [],
        disconnected: false,
        connect(node) { this.connections.push(node); },
        disconnect() { this.disconnected = true; },
      };
      gains.push(gain);
      return gain;
    },
  };
  fixture.context = context;
  fixture.now = clock;
  fixture.createContext = () => context;
  fixture.fetchSound = async (url, options) => {
    requests.push({ url, options });
    if (fixture.fetchError) throw fixture.fetchError;
    return await fixture.response;
  };
  return fixture;
}
