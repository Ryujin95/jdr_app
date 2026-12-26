import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Dice3D from "../../src/components/Dice3D.jsx";
import D10Die from "../../src/components/dice/D10Die.jsx";
import D100Die from "../../src/components/dice/D100Die.jsx";
import D4Die from "../../src/components/dice/D4Die.jsx";
import * as polyhedronRenderer from "../../src/components/dice/polyhedronRenderer.js";

const cases = [["d4", 4], ["d6", 6], ["d8", 8], ["d10", 10], ["d12", 12], ["d20", 20], ["d100", 10]];
const d6Rotations = ["rotateX(0deg) rotateY(0deg)", "rotateX(-90deg) rotateY(0deg)", "rotateX(0deg) rotateY(-90deg)", "rotateX(0deg) rotateY(90deg)", "rotateX(90deg) rotateY(0deg)", "rotateX(180deg) rotateY(0deg)"];
let contexts;

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  contexts = new WeakMap();
  vi.useFakeTimers();
  vi.stubGlobal("requestAnimationFrame", (callback) => setTimeout(() => callback(performance.now()), 16));
  vi.stubGlobal("cancelAnimationFrame", (id) => clearTimeout(id));
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ width: 116, height: 116, x: 0, y: 0, top: 0, left: 0, right: 116, bottom: 116 });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(function () {
    if (!contexts.has(this)) {
      let translation = [0, 0];
      const stack = [];
      const context = {
        texts: [],
        setTransform() { translation = [0, 0]; },
        clearRect() { this.texts = []; },
        beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, fill() {}, stroke() {}, ellipse() {}, rotate() {}, clip() {},
        measureText: (text) => ({ width: text.length * 9 }),
        save() { stack.push([...translation]); },
        restore() { translation = stack.pop(); },
        translate(x, y) { translation = [translation[0] + x, translation[1] + y]; },
        createRadialGradient: () => ({ addColorStop() {} }),
        createLinearGradient: () => ({ addColorStop() {} }),
        fillText(text, x, y) { this.texts.push({ text, x: x + translation[0], y: y + translation[1] }); },
      };
      contexts.set(this, context);
    }
    return contexts.get(this);
  });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
  sessionStorage.clear();
});

function roll(type, count, samples) {
  const { container } = render(<Dice3D campaignId="dice-audit" />);
  fireEvent.click(screen.getByRole("button", { name: "Lancer de dés" }));
  fireEvent.change(screen.getByLabelText("Type de dé"), { target: { value: type } });
  fireEvent.change(screen.getByLabelText("Nombre"), { target: { value: String(count) } });
  const random = vi.spyOn(Math, "random").mockReturnValue(0.37);
  samples.forEach((value) => random.mockReturnValueOnce(value));
  fireEvent.click(screen.getByRole("button", { name: "Lancer", exact: true }));
  act(() => vi.advanceTimersByTime(1350));
  return container;
}

it("lists dice in the requested order while retaining d6 as the default", () => {
  render(<Dice3D campaignId="dice-audit" />);
  fireEvent.click(screen.getByRole("button", { name: "Lancer de dés" }));
  const selector = screen.getByLabelText("Type de dé");
  expect(Array.from(selector.options, (option) => option.value)).toEqual(cases.map(([type]) => type));
  expect(selector.value).toBe("d6");
});

describe.each(cases)("%s dice results (%i faces)", (type, faces) => {
  it.each([1, 5, 10])("keeps every die, total, and saved history consistent for %i simultaneous dice", (count) => {
    const samples = Array.from({ length: count }, (_, index) => ((index * 3 + faces - 1) % faces) / faces);
    const expected = samples.map((value) => (Math.floor(value * faces) + 1) * (type === "d100" ? 10 : 1));
    const container = roll(type, count, samples);
    const entry = JSON.parse(localStorage.getItem("dice-history:dice-audit"))[0];
    expect(entry).toMatchObject({ type, count, faces, rolls: expected, total: expected.reduce((sum, value) => sum + value, 0) });
    expect(container.querySelector(".dice-history-main").textContent).toBe(`${count}${type} → [${expected.join(", ")}]`);
    expect(container.querySelector(".dice-overlay-total").textContent).toBe(`Total : ${entry.total}`);
    if (type === "d6") {
      const cubes = container.querySelectorAll(".d6-cube");
      expect(cubes.length).toBe(count);
      cubes.forEach((cube, index) => expect(cube.style.transform).toBe(d6Rotations[expected[index] - 1]));
    } else {
      const canvases = screen.getAllByRole("img");
      expect(canvases.length).toBe(count);
      canvases.forEach((canvas, index) => {
        expect(canvas.getAttribute("aria-label")).toBe(`${type} arrêté sur ${expected[index]}`);
        const selected = contexts.get(canvas).texts.filter(({ text }) => text === String(expected[index]));
        expect(selected.length).toBe(type === "d4" ? 3 : 1);
        const centerX = selected.reduce((sum, label) => sum + label.x, 0) / selected.length;
        const centerY = selected.reduce((sum, label) => sum + label.y, 0) / selected.length;
        expect(centerX).toBeCloseTo(58, 8);
        expect(centerY).toBeCloseTo(type === "d8" ? 60.32 : 58, 8);
        if (type === "d4") {
          expect(contexts.get(canvas).texts).toHaveLength(9);
          expect(new Set(contexts.get(canvas).texts.map(({ text }) => text))).toEqual(new Set(["1", "2", "3", "4"]));
        }
      });
    }
    expect(container.querySelectorAll(".d100-pair").length).toBe(0);
    if (count === 10) expect(container.querySelectorAll(".new-die-wrap--small,.d8-wrap--small,.d6-wrap--small").length).toBe(count);
  });
});

it("renders each d6 face with the inverse of its CSS face orientation", () => {
  // Repeat actual throws, rather than testing an unused rotation table.
  for (let value = 1; value <= 6; value += 1) {
    const container = roll("d6", 1, [(value - 1) / 6]);
    expect(container.querySelector(".d6-cube").style.transform).toBe(d6Rotations[value - 1]);
    // Let this overlay disappear before the next component is mounted.
    act(() => vi.advanceTimersByTime(1900));
    container.remove();
  }
});

it("uses the same single-die dimensions and rendering classes for d10 and d100", () => {
  const { container } = render(<><D10Die value={10} /><D100Die value={10} /><D10Die value={10} small /><D100Die value={10} small /></>);
  const wrappers = container.querySelectorAll(".new-die-wrap");
  expect(wrappers).toHaveLength(4);
  expect(wrappers[0].className).toBe(wrappers[1].className);
  expect(wrappers[2].className).toBe(wrappers[3].className);
  expect(screen.getAllByRole("img")).toHaveLength(4);
  expect(screen.getAllByRole("img")[1].getAttribute("aria-label")).toBe("d100 arrêté sur 100");
});

it("applies the polyhedral deceleration once without accelerating the animation clock", () => {
  const spin = vi.spyOn(polyhedronRenderer, "interpolateSpin");
  const { unmount } = render(<D10Die value={1} targetValue={10} rolling />);
  act(() => vi.advanceTimersByTime(660));
  const progress = spin.mock.calls.at(-1)[1];
  expect(progress).toBeGreaterThan(0.45);
  expect(progress).toBeLessThan(0.51);
  act(() => vi.advanceTimersByTime(700));
  expect(spin.mock.calls.at(-1)[1]).toBe(1);
  unmount();
});

it("keeps d4's animation clock identical to the validated d10 while using its own renderer", () => {
  const spin = vi.spyOn(polyhedronRenderer, "interpolateSpin");
  const sharedDraw = vi.spyOn(polyhedronRenderer, "drawPolyhedron");
  const first = render(<D4Die value={1} targetValue={4} rolling />);
  act(() => vi.advanceTimersByTime(1360));
  const d4Progress = spin.mock.calls.map((call) => call[1]);
  expect(d4Progress.length).toBeGreaterThan(60);
  expect(d4Progress.at(-1)).toBe(1);
  expect(sharedDraw).not.toHaveBeenCalled();
  first.unmount();
  spin.mockClear();
  const second = render(<D10Die value={1} targetValue={4} rolling />);
  act(() => vi.advanceTimersByTime(1360));
  expect(spin.mock.calls.map((call) => call[1])).toEqual(d4Progress);
  expect(sharedDraw).toHaveBeenCalledTimes(d4Progress.length);
  second.unmount();
});

it("preserves legacy d6 and percentile history, reloads it, and clears only the current campaign", () => {
  const legacy = [
    { id: "old-d6", count: 2, rolls: [2, 6], total: 8, createdAt: "2026-01-01T10:00:00Z" },
    { id: "old-percentile", type: "d100", faces: 100, count: 2, rolls: [7, 99], total: 106, createdAt: "2026-01-01T10:00:00Z" },
  ];
  localStorage.setItem("dice-history:dice-audit", JSON.stringify(legacy));
  localStorage.setItem("dice-history:other-campaign", JSON.stringify(legacy));
  const { unmount } = render(<Dice3D campaignId="dice-audit" />);
  fireEvent.click(screen.getByRole("button", { name: "Lancer de dés" }));
  expect(screen.getByText("2d6 → [2, 6]")).toBeTruthy();
  expect(screen.getByText("2d100 → [7, 99]")).toBeTruthy();
  unmount();
  render(<Dice3D campaignId="dice-audit" />);
  fireEvent.click(screen.getByRole("button", { name: "Lancer de dés" }));
  expect(screen.getByText("2d100 → [7, 99]")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Vider" }));
  expect(JSON.parse(localStorage.getItem("dice-history:dice-audit"))).toEqual([]);
  expect(JSON.parse(localStorage.getItem("dice-history:other-campaign"))).toEqual(legacy);
});
