import test from "node:test";
import assert from "node:assert/strict";
import {
  DICE_TYPES,
  formatDiceRolls,
  historyDiceType,
  randomFace,
  rollDice,
  totalDice,
  visualValueForRoll,
} from "../src/components/dice/diceTypes.js";
import { D10_GEOMETRY } from "../src/components/dice/geometry/d10Geometry.js";
import { D12_GEOMETRY } from "../src/components/dice/geometry/d12Geometry.js";
import { D20_GEOMETRY } from "../src/components/dice/geometry/d20Geometry.js";
import { D4_GEOMETRY } from "../src/components/dice/geometry/d4Geometry.js";
import { dot3, normalize3, settleRotation, spinMatrix, subtract3, transformPoint } from "../src/components/dice/diceGeometryMath.js";
import { drawPolyhedron, interpolateSpin, landingMatrixFor, rollingMatrixFor } from "../src/components/dice/polyhedronRenderer.js";
import { D100_LABELS, NEW_DICE_CONFIG, orientationProgress } from "../src/components/dice/newDiceConfig.js";
import {
  D8_FACES,
  getD8LandingMatrix,
  getD8OrientationMatrix,
} from "../src/components/dice/d8Geometry.js";

test("the common dice registry exposes the current d6 definition", () => {
  assert.deepEqual(Object.keys(DICE_TYPES), ["d4", "d6", "d8", "d10", "d12", "d20", "d100"]);
  assert.equal(DICE_TYPES.d6.faces, 6);
  assert.equal(DICE_TYPES.d8.faces, 8);
});

test("each added die supports every face and the existing 1, 5, and 10 dice counts", () => {
  for (const [typeId, faceCount] of [["d10", 10], ["d12", 12], ["d20", 20], ["d4", 4]]) {
    const possibleRolls = Array.from(
      { length: faceCount }, (_, index) => DICE_TYPES[typeId].roll(() => index / faceCount),
    );
    assert.deepEqual(possibleRolls, Array.from({ length: faceCount }, (_, index) => index + 1));
    assert.deepEqual(possibleRolls.map((roll) => visualValueForRoll(typeId, roll)), possibleRolls);
    for (const count of [1, 5, 10]) {
      const rolls = rollDice(typeId, count, () => 0.5);
      assert.equal(rolls.length, count);
      assert.equal(totalDice(typeId, rolls), rolls.reduce((sum, value) => sum + value, 0));
      assert.equal(formatDiceRolls(typeId, rolls), `[${rolls.join(", ")}]`);
      assert.deepEqual(rolls.map((roll) => visualValueForRoll(typeId, roll)), rolls);
    }
  }
});

test("d100 has ten equally selectable faces labelled 10 through 100", () => {
  assert.equal(DICE_TYPES.d100.faces, 10);
  for (let index = 0; index < 10; index += 1) {
    const result = rollDice("d100", 1, () => index / 10)[0];
    assert.equal(result, (index + 1) * 10);
    const face = visualValueForRoll("d100", result);
    assert.equal(face, index + 1);
    assert.equal(D100_LABELS[face], String(result));
    const matrix = landingMatrixFor(D10_GEOMETRY, face);
    assert.ok(Math.abs(transformPoint(matrix, D10_GEOMETRY.faces.find((item) => item.value === face).normal)[2] - 1) < 1e-9);
  }
  for (const count of [1, 5, 10]) {
    let index = 0;
    const rolls = rollDice("d100", count, () => index++ / 10);
    const expected = Array.from({ length: count }, (_, position) => (position + 1) * 10);
    assert.deepEqual(rolls, expected);
    assert.equal(totalDice("d100", rolls), count * (count + 1) * 5);
    assert.equal(formatDiceRolls("d100", rolls), `[${expected.join(", ")}]`);
  }
  for (const invalid of [0, 1, 7, 99, 110, 10.5]) assert.throws(() => visualValueForRoll("d100", invalid), RangeError);
  assert.equal(historyDiceType({ type: "d100" }), "d100");
  // Previously recorded percentile results remain unchanged and readable.
  assert.equal(formatDiceRolls("d100", [7, 99, 100]), "[7, 99, 100]");
  assert.equal(totalDice("d100", [7, 99, 100]), 206);
});

test("new polyhedral geometries have the expected solid topology and readable landing values", () => {
  const cases = [
    [D10_GEOMETRY, 12, 20, 10, 4],
    [D12_GEOMETRY, 20, 30, 12, 5],
    [D20_GEOMETRY, 12, 30, 20, 3],
    [D4_GEOMETRY, 4, 6, 4, 3],
  ];
  for (const [geometry, vertexCount, edgeCount, faceCount, verticesPerFace] of cases) {
    assert.equal(geometry.vertices.length, vertexCount, geometry.id);
    assert.equal(geometry.faces.length, faceCount, geometry.id);
    assert.ok(geometry.faces.every((face) => face.vertexIds.length === verticesPerFace), geometry.id);
    const edges = new Set();
    for (const face of geometry.faces) {
      assert.ok(dot3(face.normal, face.center) > 0, `${geometry.id} outward face ${face.value}`);
      for (let index = 0; index < face.vertexIds.length; index += 1) {
        const a = face.vertexIds[index];
        const b = face.vertexIds[(index + 1) % face.vertexIds.length];
        edges.add([Math.min(a, b), Math.max(a, b)].join(":"));
      }
    }
    assert.equal(edges.size, edgeCount, geometry.id);
    for (const face of geometry.faces) {
      const landing = landingMatrixFor(geometry, face.value);
      const facing = landing[6] * face.normal[0]
        + landing[7] * face.normal[1] + landing[8] * face.normal[2];
      if (geometry.reading === "face") {
        assert.ok(Math.abs(facing - 1) < 1e-9, `${geometry.id} face ${face.value}`);
        const top = face.vertexIds.map((id) => geometry.vertices[id])
          .filter((vertex) => geometry.id !== "d10" || vertex.id === "top" || vertex.id === "bottom")
          .map((vertex) => vertex.position)
          .reduce((first, second) => first[1] >= second[1] ? first : second);
        const screenTop = transformPoint(landing, subtract3(top, face.center));
        assert.ok(Math.abs(screenTop[0]) < 1e-9 && screenTop[1] > 0, `${geometry.id} upright face ${face.value}`);
      }
    }
    if (geometry === D4_GEOMETRY) {
      for (const vertex of geometry.vertices) {
        const result = transformPoint(landingMatrixFor(geometry, vertex.value), normalize3(vertex.position));
        assert.ok(Math.abs(result[0]) < 1e-9 && Math.abs(result[1]) < 1e-9 && Math.abs(result[2] - 1) < 1e-9);
      }
    }
  }
});

test("d10 quadrilateral faces are planar", () => {
  for (const face of D10_GEOMETRY.faces) {
    const [a, , c, d] = face.vertexIds.map((id) => D10_GEOMETRY.vertices[id].position);
    assert.ok(Math.abs(dot3(face.normal, subtract3(d, a))) < 1e-8, `face ${face.value}`);
    assert.ok(Math.abs(dot3(face.normal, subtract3(c, a))) < 1e-8, `face ${face.value}`);
  }
});

test("d6 roll generation can produce each face from 1 through 6", () => {
  const outcomes = Array.from({ length: 6 }, (_, index) => randomFace(6, () => index / 6));

  assert.deepEqual(outcomes, [1, 2, 3, 4, 5, 6]);
});

test("the shared helpers preserve d6 values, history formatting, and totals", () => {
  const rolls = rollDice("d6", 3, (() => {
    const values = [0, 0.5, 0.999];
    return () => values.shift();
  })());

  assert.deepEqual(rolls, [1, 4, 6]);
  assert.deepEqual(rolls.map((roll) => visualValueForRoll("d6", roll)), [1, 4, 6]);
  assert.equal(formatDiceRolls("d6", rolls), "[1, 4, 6]");
  assert.equal(totalDice("d6", rolls), 11);
});

test("history records without a type remain readable as legacy d6 rolls", () => {
  assert.equal(historyDiceType({ count: 2, rolls: [2, 5] }), "d6");
  assert.equal(historyDiceType({ type: "d6", count: 1, rolls: [4] }), "d6");
});

test("shared roll generation enforces the existing 1 to 10 dice limit", () => {
  assert.throws(() => rollDice("d6", 0), RangeError);
  assert.throws(() => rollDice("d6", 11), RangeError);
});

test("d8 roll generation can produce each face from 1 through 8", () => {
  const outcomes = Array.from({ length: 8 }, (_, index) => randomFace(8, () => index / 8));

  assert.deepEqual(outcomes, [1, 2, 3, 4, 5, 6, 7, 8]);
});

test("d8 totals, visual values, and history formatting match stored results", () => {
  const rolls = rollDice("d8", 5, (() => {
    const values = [0, 0.125, 0.25, 0.75, 0.999];
    return () => values.shift();
  })());

  assert.deepEqual(rolls, [1, 2, 3, 7, 8]);
  assert.deepEqual(rolls.map((roll) => visualValueForRoll("d8", roll)), rolls);
  assert.equal(formatDiceRolls("d8", rolls), "[1, 2, 3, 7, 8]");
  assert.equal(totalDice("d8", rolls), 21);
});

test("d8 geometry has eight equilateral faces and lands the selected face toward the viewer", () => {
  assert.equal(D8_FACES.length, 8);

  for (const face of D8_FACES) {
    const [first, second, third] = face.vertices;
    const edgeLengths = [
      Math.hypot(...first.map((value, index) => value - second[index])),
      Math.hypot(...second.map((value, index) => value - third[index])),
      Math.hypot(...third.map((value, index) => value - first[index])),
    ];
    edgeLengths.forEach((length) => assert.ok(Math.abs(length - 1) < 1e-9));

    const matrix = getD8OrientationMatrix(face.number);
    const normal = face.normal;
    const facingViewer = matrix[6] * normal[0] + matrix[7] * normal[1] + matrix[8] * normal[2];
    assert.ok(Math.abs(facingViewer - 1) < 1e-9);
  }
});

test("all eight d8 result faces land centered, normal to camera, and upright", () => {
  for (let value = 1; value <= 8; value += 1) {
    const matrix = getD8LandingMatrix(value);
    const facingValues = D8_FACES.map((face) => (
      matrix[6] * face.normal[0] + matrix[7] * face.normal[1] + matrix[8] * face.normal[2]
    ));

    assert.ok(Math.abs(facingValues[value - 1] - 1) < 1e-9);
    assert.equal(facingValues.filter((facing) => facing > 0.6).length, 1);
    const face = D8_FACES[value - 1];
    const center = transformPoint(matrix, face.center);
    const apex = transformPoint(matrix, subtract3(face.vertices[2], face.center));
    assert.ok(Math.abs(center[0]) < 1e-9 && Math.abs(center[1]) < 1e-9);
    assert.ok(Math.abs(apex[0]) < 1e-9 && apex[1] > 0);
  }
});

test("the terminal correction preserves early rotations and reaches the exact target without deforming dice", () => {
  assert.equal(NEW_DICE_CONFIG.animationDurationMs, 1320);
  assert.equal(orientationProgress(1100, 1320), 0);
  for (const geometry of [D4_GEOMETRY, D10_GEOMETRY, D12_GEOMETRY, D20_GEOMETRY]) {
    for (const value of geometry.values) {
      const current = interpolateSpin(rollingMatrixFor(geometry, value), 0.75);
      const target = landingMatrixFor(geometry, value);
      assert.deepEqual(settleRotation(current, target, 0), current);
      assert.deepEqual(settleRotation(current, target, 1), target);
      for (const amount of [0.1, 0.5, 0.9, 0.99999]) {
        const rotation = settleRotation(current, target, amount);
        for (const vertex of geometry.vertices) {
          assert.ok(Math.abs(Math.hypot(...transformPoint(rotation, vertex.position)) - Math.hypot(...vertex.position)) < 1e-8);
        }
      }
    }
  }
  // Include a half-turn, whose skew axis is zero.
  const halfway = settleRotation(spinMatrix(Math.PI, 0, 0), spinMatrix(0, 0, 0), 0.5);
  assert.ok(Math.abs(Math.hypot(...transformPoint(halfway, [0, 1, 0])) - 1) < 1e-8);
});

test("polyhedral rotation stays readable and decelerates smoothly before the final orientation", () => {
  const identity = spinMatrix(0, 0, 0);
  const duration = NEW_DICE_CONFIG.animationDurationMs / 1000;
  const sampleSeconds = 0.005;
  const angularSpeedAt = (seconds) => {
    const first = interpolateSpin(identity, seconds / duration);
    const next = interpolateSpin(identity, Math.min(1, (seconds + sampleSeconds) / duration));
    const trace = first.reduce((sum, component, index) => sum + component * next[index], 0);
    return Math.acos(Math.max(-1, Math.min(1, (trace - 1) / 2))) / sampleSeconds;
  };
  const speeds = Array.from({ length: Math.floor(duration / sampleSeconds) }, (_, index) => angularSpeedAt(index * sampleSeconds));
  // The previous stacked easings produced a burst far above the d8's roughly 12 rad/s X rotation.
  assert.ok(speeds[0] > 8 && speeds[0] < 16, `initial speed ${speeds[0]}`);
  assert.ok(Math.max(...speeds) < 20, `peak speed ${Math.max(...speeds)}`);
  const terminal = speeds.slice(-40);
  terminal.slice(1).forEach((speed, index) => assert.ok(speed < terminal[index], "rotation must slow progressively before stopping"));
  assert.ok(terminal.at(-1) < speeds[0] / 10);
  interpolateSpin(identity, 1).forEach((value, index) => assert.ok(Math.abs(value - identity[index]) < 1e-12));
});

test("every face-reading polyhedral result is drawn at the canvas center", () => {
  const previousWindow = globalThis.window;
  globalThis.window = { devicePixelRatio: 1 };
  try {
    for (const geometry of [D10_GEOMETRY, D12_GEOMETRY, D20_GEOMETRY]) {
      for (const value of geometry.values) {
        const texts = [];
        const context = {
          setTransform() {}, clearRect() {}, beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, fill() {}, stroke() {},
          save() {}, restore() {}, clip() {}, measureText: (text) => ({ width: text.length * 9 }),
          fillText(text, x, y) { texts.push({ text, x, y }); },
        };
        const canvas = { width: 88, height: 88, getBoundingClientRect: () => ({ width: 88, height: 88 }), getContext: () => context };
        drawPolyhedron(canvas, geometry, landingMatrixFor(geometry, value), value, { shadow: false });
        const selected = texts.filter((text) => text.text === String(value));
        assert.equal(selected.length, 1, `${geometry.id} ${value}`);
        assert.ok(Math.abs(selected[0].x - 44) < 1e-8 && Math.abs(selected[0].y - 44) < 1e-8, `${geometry.id} centered ${value}`);
      }
    }
  } finally {
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  }
});

