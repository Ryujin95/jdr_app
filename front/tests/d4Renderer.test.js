import test from "node:test";
import assert from "node:assert/strict";
import { drawD4 } from "../src/components/dice/d4Renderer.js";
import { D4_GEOMETRY } from "../src/components/dice/geometry/d4Geometry.js";
import { interpolateSpin, landingMatrixFor, rollingMatrixFor } from "../src/components/dice/polyhedronRenderer.js";
import { orientationProgress, NEW_DICE_CONFIG } from "../src/components/dice/newDiceConfig.js";
import { settleRotation } from "../src/components/dice/diceGeometryMath.js";

function renderFrame(value, milliseconds, slotSize = 88) {
  const polygons = [];
  const texts = [];
  const materials = [];
  const cleared = [];
  let path = [];
  const context = {
    setTransform() {},
    clearRect(...bounds) { cleared.push(bounds); },
    beginPath() { path = []; },
    moveTo(x, y) { path.push({ x, y }); },
    lineTo(x, y) { path.push({ x, y }); },
    closePath() {}, fill() {},
    stroke() {
      const points = path.map((point) => ({ ...point }));
      if (JSON.stringify(polygons.at(-1)) !== JSON.stringify(points)) polygons.push(points);
    },
    save() {}, restore() {}, clip() {},
    createLinearGradient() {
      const stops = [];
      materials.push(stops);
      return { addColorStop: (position, color) => stops.push({ position, color }) };
    },
    fillText(text, x, y) { texts.push({ text, x, y, font: this.font, color: this.fillStyle }); },
  };
  const canvas = {
    width: slotSize * 1.5, height: slotSize * 1.5,
    getBoundingClientRect: () => ({ width: slotSize * 1.5, height: slotSize * 1.5 }),
    parentElement: { getBoundingClientRect: () => ({ width: slotSize, height: slotSize }) },
    getContext: () => context,
  };
  const progress = milliseconds / NEW_DICE_CONFIG.animationDurationMs;
  const frontal = orientationProgress(milliseconds, NEW_DICE_CONFIG.animationDurationMs);
  const matrix = settleRotation(interpolateSpin(rollingMatrixFor(D4_GEOMETRY, value), progress), landingMatrixFor(D4_GEOMETRY, value), frontal);
  drawD4(canvas, D4_GEOMETRY, matrix, value, { frontal, shadow: false });
  return { canvas, polygons, texts, materials, cleared, matrix };
}

test("d4 keeps its permanent three vertex inscriptions on every visible face throughout the throw", () => {
  const previousWindow = globalThis.window;
  globalThis.window = { devicePixelRatio: 1 };
  try {
    for (const value of D4_GEOMETRY.values) {
      for (let milliseconds = 0; milliseconds <= 1320; milliseconds += 20) {
        const { polygons, texts } = renderFrame(value, milliseconds);
        assert.ok(polygons.length >= 1 && polygons.length <= 3);
        assert.equal(texts.length, polygons.length * 3);
        for (let index = 0; index < texts.length; index += 3) {
          const faceNumbers = texts.slice(index, index + 3).map(({ text }) => text);
          assert.equal(new Set(faceNumbers).size, 3);
          assert.ok(faceNumbers.every((text) => ["1", "2", "3", "4"].includes(text)));
        }
        assert.ok(texts.every(({ color }) => color === "#111111"));
      }
      const { texts, canvas } = renderFrame(value, 1320);
      const selected = texts.filter(({ text }) => text === String(value));
      assert.equal(selected.length, 3, "the result vertex is labelled on all three adjacent faces");
      assert.equal(texts.length, 9);
      const centerX = selected.reduce((sum, label) => sum + label.x / 3, 0);
      const centerY = selected.reduce((sum, label) => sum + label.y / 3, 0);
      assert.ok(Math.abs(centerX - canvas.width / 2) < 1e-8);
      assert.ok(Math.abs(centerY - canvas.height / 2) < 1e-8);
    }
  } finally { if (previousWindow === undefined) delete globalThis.window; else globalThis.window = previousWindow; }
});

test("normal and small d4 silhouettes remain complete inside a transparent canvas at every sampled rotation", () => {
  const previousWindow = globalThis.window;
  try {
    for (const ratio of [1, 2]) {
      globalThis.window = { devicePixelRatio: ratio };
      for (const size of [88, 68]) {
        for (const value of D4_GEOMETRY.values) {
          for (let milliseconds = 0; milliseconds <= 1320; milliseconds += 20) {
            const { canvas, polygons, cleared } = renderFrame(value, milliseconds, size);
            assert.deepEqual(cleared, [[0, 0, size * 1.5, size * 1.5]]);
            assert.equal(canvas.width, size * 1.5 * ratio);
            for (const points of polygons) {
              assert.equal(points.length, 3, "the body consists exclusively of triangular faces");
              for (const { x, y } of points) {
                assert.ok(x > 1 && x < size * 1.5 - 1, `d4 ${value}, ${milliseconds}ms, x=${x}`);
                assert.ok(y > 1 && y < size * 1.5 - 1, `d4 ${value}, ${milliseconds}ms, y=${y}`);
              }
            }
          }
        }
      }
    }
  } finally { if (previousWindow === undefined) delete globalThis.window; else globalThis.window = previousWindow; }
});

test("d4 reduces the projected solid by ten percent without changing the tetrahedron or its camera", () => {
  const previousWindow = globalThis.window;
  globalThis.window = { devicePixelRatio: 1 };
  try {
    const { polygons, matrix } = renderFrame(1, 1320);
    const referencePoints = D4_GEOMETRY.vertices.map(({ position }) => {
      const transformed = [0, 1, 2].map((row) => matrix[row * 3] * position[0] + matrix[row * 3 + 1] * position[1] + matrix[row * 3 + 2] * position[2]);
      return transformed[0] * 88 * 0.43 * 2.75 / (3.4 - transformed[2]);
    });
    const projected = polygons.flat().map(({ x }) => x);
    const actualWidth = Math.max(...projected) - Math.min(...projected);
    const previousWidth = Math.max(...referencePoints) - Math.min(...referencePoints);
    assert.ok(Math.abs(actualWidth / previousWidth - 0.9) < 1e-9);
    assert.deepEqual(D4_GEOMETRY.vertices.map(({ position }) => [...position]), [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]]);
    const { materials } = renderFrame(1, 1320);
    assert.ok(new Set(materials.filter((_, index) => index % 2 === 0).map((stops) => stops[1].color)).size > 1, "visible faces receive distinct lighting");
  } finally { if (previousWindow === undefined) delete globalThis.window; else globalThis.window = previousWindow; }
});
