import { createFace } from "../diceGeometryMath.js";

const vertices = [
  { id: "vertex-1", value: 1, position: [1, 1, 1] },
  { id: "vertex-2", value: 2, position: [1, -1, -1] },
  { id: "vertex-3", value: 3, position: [-1, 1, -1] },
  { id: "vertex-4", value: 4, position: [-1, -1, 1] },
];

const faces = [];
for (let omitted = 0; omitted < vertices.length; omitted += 1) {
  const ids = vertices.map((_, index) => index).filter((index) => index !== omitted);
  faces.push(createFace(vertices, ids, `opposite-${vertices[omitted].id}`, vertices[omitted].value));
}

export const D4_GEOMETRY = Object.freeze({
  id: "d4",
  reading: "vertex",
  vertices: Object.freeze(vertices.map((vertex) => Object.freeze({
    ...vertex,
    position: Object.freeze(vertex.position),
  }))),
  faces: Object.freeze(faces),
  values: Object.freeze(vertices.map((vertex) => vertex.value)),
});
