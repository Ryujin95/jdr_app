import { StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Dice3D from "../../src/components/Dice3D.jsx";
import { DICE_SOUND_STORAGE_KEY } from "../../src/components/dice/audio/useDiceRollAudio.js";
import { ROLL_RESULT_DELAY_MS } from "../../src/components/dice/newDiceConfig.js";
import { createAudioFixture, deferredAudio } from "../helpers/diceAudioFixture.js";

const types = ["d4", "d6", "d8", "d10", "d12", "d20", "d100"];
let audio;

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
  audio = createAudioFixture({ now: () => performance.now() });
  vi.stubGlobal("AudioContext", function AudioContext() { return audio.context; });
  vi.stubGlobal("fetch", vi.fn(audio.fetchSound));
  vi.stubGlobal("requestAnimationFrame", (callback) => setTimeout(() => callback(performance.now()), 16));
  vi.stubGlobal("cancelAnimationFrame", (id) => clearTimeout(id));
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
});

afterEach(() => {
  cleanup();
  act(() => vi.advanceTimersByTime(25));
  audio.finishDue();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
});

async function openPanel(type = "d6", count = 1) {
  fireEvent.click(screen.getByRole("button", { name: "Lancer de dés", exact: true }));
  fireEvent.change(screen.getByLabelText("Type de dé"), { target: { value: type } });
  fireEvent.change(screen.getByLabelText("Nombre"), { target: { value: String(count) } });
  await act(async () => {});
}

async function throwDice() {
  fireEvent.click(screen.getByRole("button", { name: "Lancer", exact: true }));
  await act(async () => {});
}

function advance(ms) {
  act(() => vi.advanceTimersByTime(ms));
  audio.finishDue();
}

function history(campaignId = "dice-sound") {
  return JSON.parse(localStorage.getItem(`dice-history:${campaignId}`) || "[]");
}

describe.each(types)("%s audio integration", (type) => {
  it.each([1, 5, 10])("plays one sound immediately for %i dice and ends at the unchanged result deadline", async (count) => {
    const { container } = render(<Dice3D campaignId="dice-sound" />);
    await openPanel(type, count);
    expect(audio.requests).toHaveLength(1);
    expect(audio.sources).toHaveLength(0);
    expect(screen.getByRole("button", { name: "Désactiver le son des dés" }).getAttribute("aria-pressed")).toBe("true");
    const clickTime = audio.context.currentTime;
    await throwDice();
    expect(audio.sources).toHaveLength(1);
    const source = audio.sources[0];
    expect(source.startCalls[0]).toEqual([clickTime, 0]);
    expect(source.loop).toBe(false);
    expect(source.stopAt).toBeCloseTo(clickTime + ROLL_RESULT_DELAY_MS / 1000, 10);
    expect(container.querySelector(".dice-overlay-label").textContent).toBe(`Lancement ${count}${type}...`);
    advance(ROLL_RESULT_DELAY_MS - 1);
    expect(history()).toHaveLength(0);
    expect(source.disconnected).toBe(false);
    advance(1);
    const [saved] = history();
    expect(saved).toMatchObject({ type, count });
    expect(saved.rolls).toHaveLength(count);
    expect(saved.total).toBe(saved.rolls.reduce((sum, value) => sum + value, 0));
    expect(container.querySelector(".dice-history-total").textContent).toBe(`Total : ${saved.total}`);
    expect(source.stopAt).toBeCloseTo(clickTime + ROLL_RESULT_DELAY_MS / 1000, 10);
    expect(source.disconnected).toBe(true);
    expect(audio.sources).toHaveLength(1);
    expect(audio.requests).toHaveLength(1);
  });
});

it("persists mute across a remount and restores sound when enabled again", async () => {
  const first = render(<Dice3D campaignId="dice-sound" />);
  await openPanel();
  fireEvent.click(screen.getByRole("button", { name: "Désactiver le son des dés" }));
  expect(localStorage.getItem(DICE_SOUND_STORAGE_KEY)).toBe("false");
  await throwDice();
  expect(audio.sources).toHaveLength(0);
  advance(ROLL_RESULT_DELAY_MS);
  expect(history()).toHaveLength(1);
  first.unmount();

  audio = createAudioFixture({ now: () => performance.now() });
  vi.stubGlobal("fetch", vi.fn(audio.fetchSound));
  render(<Dice3D campaignId="dice-sound" />);
  await openPanel();
  expect(screen.getByRole("button", { name: "Activer le son des dés" }).getAttribute("aria-pressed")).toBe("false");
  expect(audio.requests).toHaveLength(0);
  fireEvent.click(screen.getByRole("button", { name: "Activer le son des dés" }));
  expect(localStorage.getItem(DICE_SOUND_STORAGE_KEY)).toBe("true");
  await act(async () => {});
  await throwDice();
  expect(audio.sources).toHaveLength(1);
  advance(ROLL_RESULT_DELAY_MS);
  expect(history()).toHaveLength(2);
});

it("fades the active sound immediately when muted and does not restart that throw on unmute", async () => {
  render(<Dice3D campaignId="dice-sound" />);
  await openPanel();
  await throwDice();
  advance(300);
  const at = audio.context.currentTime;
  fireEvent.click(screen.getByRole("button", { name: "Désactiver le son des dés" }));
  expect(audio.sources[0].stopAt).toBeCloseTo(at + 0.02, 10);
  expect(audio.gains[0].gain.events.at(-1)).toEqual(["ramp", 0, audio.sources[0].stopAt]);
  advance(21);
  expect(audio.sources[0].disconnected).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "Activer le son des dés" }));
  await act(async () => {});
  expect(audio.sources).toHaveLength(1);
  advance(ROLL_RESULT_DELAY_MS - 321);
  expect(history()).toHaveLength(1);
});

it("stops sound on closing the panel while preserving the original throw and history", async () => {
  render(<Dice3D campaignId="dice-sound" />);
  await openPanel("d20", 10);
  await throwDice();
  advance(200);
  const at = audio.context.currentTime;
  fireEvent.click(screen.getByRole("button", { name: "Fermer les dés" }));
  expect(audio.sources[0].stopAt).toBeCloseTo(at + 0.02, 10);
  advance(21);
  expect(audio.sources[0].disconnected).toBe(true);
  advance(ROLL_RESULT_DELAY_MS - 221);
  expect(history()[0]).toMatchObject({ type: "d20", count: 10 });
});

it("reuses the decoded sound for successive throws without overlapping sources", async () => {
  render(<Dice3D campaignId="dice-sound" />);
  await openPanel("d8", 5);
  await throwDice();
  advance(ROLL_RESULT_DELAY_MS);
  expect(audio.sources[0].disconnected).toBe(true);
  await throwDice();
  expect(audio.sources).toHaveLength(2);
  expect(audio.requests).toHaveLength(1);
  expect(audio.sources[1].startCalls[0][0]).toBeGreaterThanOrEqual(audio.sources[0].stopAt);
  advance(ROLL_RESULT_DELAY_MS);
  expect(history()).toHaveLength(2);
});

it("stops audio when changing campaign context", async () => {
  const view = render(<Dice3D campaignId="dice-sound" />);
  await openPanel();
  await throwDice();
  advance(400);
  const at = audio.context.currentTime;
  view.rerender(<Dice3D campaignId="other-campaign" />);
  expect(audio.sources[0].stopAt).toBeCloseTo(at + 0.02, 10);
  advance(21);
  expect(audio.sources[0].disconnected).toBe(true);
});

it("cancels a pending sound on unmount and never plays it after loading completes", async () => {
  const loading = deferredAudio();
  audio.response = loading.promise;
  const view = render(<Dice3D campaignId="dice-sound" />);
  await openPanel();
  await throwDice();
  view.unmount();
  expect(audio.requests[0].options.signal.aborted).toBe(true);
  await act(async () => loading.resolve({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) }));
  expect(audio.sources).toHaveLength(0);
  advance(ROLL_RESULT_DELAY_MS);
  expect(history()).toEqual([]);
  expect(audio.context.closeCalls).toBe(1);
});

it("finishes the short fade before releasing the audio device on unmount", async () => {
  const view = render(<Dice3D campaignId="dice-sound" />);
  await openPanel();
  await throwDice();
  advance(400);
  view.unmount();
  expect(audio.context.closeCalls).toBe(0);
  advance(21);
  expect(audio.sources[0].disconnected).toBe(true);
  expect(audio.context.closeCalls).toBe(1);
});

it.each(["network", "HTTP", "decode", "resume", "start", "unsupported"])("keeps dice results and history working after an audio %s failure", async (failure) => {
  if (failure === "network") audio.fetchError = new Error("Offline");
  if (failure === "HTTP") audio.response = { ok: false };
  if (failure === "decode") audio.decodeError = new Error("Invalid WAV");
  if (failure === "resume") { audio.context.state = "suspended"; audio.resumeError = new Error("Audio blocked"); }
  if (failure === "start") audio.startError = new Error("Device unavailable");
  if (failure === "unsupported") vi.stubGlobal("AudioContext", undefined);
  render(<Dice3D campaignId="dice-sound" />);
  await openPanel("d100", 10);
  await throwDice();
  advance(ROLL_RESULT_DELAY_MS);
  expect(history()[0]).toMatchObject({ type: "d100", count: 10 });
  expect(history()[0].rolls.every((value) => value >= 10 && value <= 100 && value % 10 === 0)).toBe(true);
  expect(history()[0].total).toBe(history()[0].rolls.reduce((sum, value) => sum + value, 0));
  expect(screen.getByRole("button", { name: "Lancer", exact: true }).disabled).toBe(false);
  if (failure === "unsupported") expect(audio.requests).toHaveLength(0);
});

it("still rolls and toggles sound if localStorage is unavailable", async () => {
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("Storage denied"); });
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("Storage denied"); });
  const { container } = render(<Dice3D campaignId="dice-sound" />);
  await openPanel();
  fireEvent.click(screen.getByRole("button", { name: "Désactiver le son des dés" }));
  expect(screen.getByRole("button", { name: "Activer le son des dés" })).toBeTruthy();
  await throwDice();
  advance(ROLL_RESULT_DELAY_MS);
  expect(container.querySelectorAll(".dice-history-item")).toHaveLength(1);
  expect(audio.sources).toHaveLength(0);
});

it("keeps the audio lifecycle usable under React StrictMode", async () => {
  const view = render(<StrictMode><Dice3D campaignId="dice-sound" /></StrictMode>);
  await openPanel();
  await throwDice();
  expect(audio.sources).toHaveLength(1);
  advance(ROLL_RESULT_DELAY_MS);
  expect(history()).toHaveLength(1);
  view.unmount();
  expect(audio.context.closeCalls).toBe(1);
});
