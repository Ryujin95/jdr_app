import { createFace } from "../diceGeometryMath.js";

const RING_COUNT = 5;
const HALF_STEP = Math.PI / RING_COUNT;
const ringHeight = (1 - Math.cos(HALF_STEP)) / (1 + Math.cos(HALF_STEP));

const vertices = [
  { id: "top", position: [0, 1, 0] },
  { id: "bottom", position: [0, -1, 0] },
  ...Array.from({ length: RING_COUNT }, (_, index) => {
    const angle = (index * 2 * Math.PI) / RING_COUNT;
    return { id: `upper-${index}`, position: [Math.cos(angle), ringHeight, Math.sin(angle)] };
  }),
  ...Array.from({ length: RING_COUNT }, (_, index) => {
    const angle = ((index + 0.5) * 2 * Math.PI) / RING_COUNT;
    return { id: `lower-${index}`, position: [Math.cos(angle), -ringHeight, Math.sin(angle)] };
  }),
];

const faces = [];
for (let index = 0; index < RING_COUNT; index += 1) {
  const next = (index + 1) % RING_COUNT;
  faces.push(createFace(vertices, [0, 2 + index, 7 + index, 2 + next], `upper-${index}`, index + 1));
  faces.push(createFace(vertices, [1, 7 + index, 2 + next, 7 + next], `lower-${index}`, index + 6));
}

export const D10_GEOMETRY = Object.freeze({
  id: "d10",
  reading: "face",
  vertices: Object.freeze(vertices.map((vertex) => Object.freeze({
    ...vertex,
    position: Object.freeze(vertex.position),
  }))),
  faces: Object.freeze(faces),
  values: Object.freeze(faces.map((face) => face.value)),
});
