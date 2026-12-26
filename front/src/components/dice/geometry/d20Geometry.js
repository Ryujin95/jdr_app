import { getIcosahedron } from "./icosahedron.js";

const icosahedron = getIcosahedron();

export const D20_GEOMETRY = Object.freeze({
  id: "d20",
  reading: "face",
  vertices: Object.freeze(icosahedron.vertices.map((vertex) => Object.freeze({
    ...vertex,
    position: Object.freeze(vertex.position),
  }))),
  faces: Object.freeze(icosahedron.faces),
  values: Object.freeze(icosahedron.faces.map((face) => face.value)),
});
