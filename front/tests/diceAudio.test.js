import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { createDiceRollAudio, DICE_ROLL_SOUND_URL } from "../src/components/dice/audio/diceRollAudio.js";
import { ROLL_RESULT_DELAY_MS } from "../src/components/dice/newDiceConfig.js";
import { createAudioFixture, deferredAudio } from "./helpers/diceAudioFixture.js";

function controller(fixture) {
  return createDiceRollAudio({ createContext: fixture.createContext, fetchSound: fixture.fetchSound, now: fixture.now });
}

test("the shipped asset is the unchanged Freesound 629982 stereo 24-bit original", () => {
  const bytes = readFileSync(new URL("../public/sounds/dice-roll.wav", import.meta.url));
  assert.equal(bytes.length, 296884);
  assert.equal(createHash("sha256").update(bytes).digest("hex"), "98578e3708208ffe7f562641fa131d0ee0192f786bc31e3075cbabf4ce0e387e");
  assert.equal(bytes.toString("ascii", 0, 4), "RIFF");
  assert.equal(bytes.toString("ascii", 8, 12), "WAVE");
  let dataSize;
  let bytesPerSecond;
  for (let offset = 12; offset + 8 <= bytes.length;) {
    const type = bytes.toString("ascii", offset, offset + 4);
    const size = bytes.readUInt32LE(offset + 4);
    if (type === "fmt ") {
      assert.equal(bytes.readUInt16LE(offset + 10), 2);
      assert.equal(bytes.readUInt32LE(offset + 12), 44100);
      assert.equal(bytes.readUInt16LE(offset + 22), 24);
      bytesPerSecond = bytes.readUInt32LE(offset + 16);
    }
    if (type === "data") dataSize = size;
    offset += 8 + size + size % 2;
  }
  assert.equal(dataSize / bytesPerSecond, 293394 / 264600);
});

test("one non-looping source covers the existing throw, with a smooth envelope ending at its deadline", async () => {
  const f = createAudioFixture();
  const audio = controller(f);
  await audio.prepare();
  assert.equal(await audio.play(ROLL_RESULT_DELAY_MS), true);
  assert.equal(f.requests.length, 1);
  assert.equal(f.requests[0].url, DICE_ROLL_SOUND_URL);
  assert.equal(f.context.decodeCalls, 1);
  assert.equal(f.sources.length, 1);
  const source = f.sources[0];
  const duration = ROLL_RESULT_DELAY_MS / 1000;
  assert.equal(source.loop, false);
  assert.equal(source.playbackRate.value, f.duration / duration);
  assert.deepEqual(source.startCalls, [[10, 0]]);
  assert.equal(source.stopAt, 10 + duration);
  const events = f.gains[0].gain.events;
  assert.deepEqual(events[0], ["set", 0, 10]);
  assert.ok(events[1][1] > 0 && events[1][1] < 1);
  assert.ok(events[1][2] > 10);
  assert.ok(events[2][2] < source.stopAt);
  assert.deepEqual(events.at(-1), ["ramp", 0, source.stopAt]);
  assert.deepEqual(source.connections, [f.gains[0]]);
  assert.deepEqual(f.gains[0].connections, [f.context.destination]);
  f.advance(1350);
  assert.equal(source.disconnected, true);
  assert.equal(f.gains[0].disconnected, true);
  audio.dispose();
  assert.equal(f.context.closeCalls, 1);
});

test("a delayed decode skips elapsed audio and cannot extend the throw", async () => {
  const f = createAudioFixture();
  const delayed = deferredAudio();
  f.response = delayed.promise;
  const audio = controller(f);
  const playing = audio.play(1350);
  f.advance(250);
  delayed.resolve({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) });
  assert.equal(await playing, true);
  assert.equal(f.sources[0].startCalls[0][0], 10.25);
  assert.equal(f.sources[0].startCalls[0][1], 0.25 * f.duration / 1.35);
  assert.equal(f.sources[0].stopAt, 11.35);
  audio.dispose();
  f.advance(20);
});

test("a decode finishing after the dice stop never plays late", async () => {
  const f = createAudioFixture();
  const delayed = deferredAudio();
  f.response = delayed.promise;
  const audio = controller(f);
  const playing = audio.play(1350);
  f.advance(1400);
  delayed.resolve({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) });
  assert.equal(await playing, false);
  assert.equal(f.sources.length, 0);
  audio.dispose();
});

test("stopping while loading cancels playback even if the request later succeeds", async () => {
  const f = createAudioFixture();
  const delayed = deferredAudio();
  f.response = delayed.promise;
  const audio = controller(f);
  const playing = audio.play(1350);
  audio.stop();
  delayed.resolve({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) });
  assert.equal(await playing, false);
  assert.equal(f.sources.length, 0);
  audio.dispose();
});

test("successive throws reuse the decoded asset and release the previous voice with a short fade", async () => {
  const f = createAudioFixture();
  const audio = controller(f);
  assert.equal(await audio.play(1350), true);
  f.advance(400);
  assert.equal(await audio.play(1350), true);
  assert.equal(f.sources.length, 2);
  assert.equal(f.requests.length, 1);
  assert.equal(f.context.decodeCalls, 1);
  assert.ok(f.sources[0].stopAt > 10.4 && f.sources[0].stopAt <= 10.42);
  assert.deepEqual(f.gains[0].gain.events.at(-1), ["ramp", 0, f.sources[0].stopAt]);
  f.advance(21);
  assert.equal(f.sources[0].disconnected, true);
  assert.equal(f.sources[1].disconnected, false);
  audio.dispose();
  f.advance(21);
  assert.equal(f.sources[1].disconnected, true);
  assert.equal(f.context.closeCalls, 1);
});

test("resume is invoked during the user gesture, before asynchronous loading", async () => {
  const f = createAudioFixture();
  f.context.state = "suspended";
  const resume = deferredAudio();
  f.resumePending = resume.promise;
  const audio = controller(f);
  const playing = audio.play(1350);
  assert.equal(f.context.resumeCalls, 1);
  assert.equal(f.sources.length, 0);
  resume.resolve();
  assert.equal(await playing, true);
  audio.dispose();
  f.advance(21);
});

test("dispose aborts preload, prevents later playback and closes the unused context", async () => {
  const f = createAudioFixture();
  const delayed = deferredAudio();
  f.response = delayed.promise;
  const audio = controller(f);
  const loading = audio.prepare();
  audio.dispose();
  assert.equal(f.requests[0].options.signal.aborted, true);
  delayed.resolve({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) });
  assert.equal(await loading, null);
  assert.equal(await audio.play(1350), false);
  assert.equal(f.sources.length, 0);
  assert.equal(f.context.closeCalls, 1);
});

for (const failure of ["network", "HTTP", "decode", "resume", "start", "unsupported"]) {
  test(`audio ${failure} failure is contained and never rejects a throw`, async () => {
    const f = createAudioFixture();
    if (failure === "network") f.fetchError = new Error("Offline");
    if (failure === "HTTP") f.response = { ok: false };
    if (failure === "decode") f.decodeError = new Error("Bad WAV");
    if (failure === "resume") { f.context.state = "suspended"; f.resumeError = new Error("Not allowed"); }
    if (failure === "start") f.startError = new Error("Device unavailable");
    if (failure === "unsupported") f.createContext = () => null;
    const audio = controller(f);
    assert.equal(await audio.play(1350), false);
    audio.dispose();
    if (failure === "start") {
      assert.equal(f.sources[0].disconnected, true);
      assert.equal(f.gains[0].disconnected, true);
    }
  });
}

test("a failed preload can recover on the next throw", async () => {
  const f = createAudioFixture();
  f.response = { ok: false };
  const audio = controller(f);
  assert.equal(await audio.prepare(), null);
  f.response = { ok: true, arrayBuffer: async () => new ArrayBuffer(8) };
  assert.equal(await audio.play(1350), true);
  assert.equal(f.requests.length, 2);
  audio.dispose();
  f.advance(21);
});
