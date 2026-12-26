import {
  add3,
  createFace,
  dot3,
  normalize3,
  scale3,
  sortAroundAxis,
} from "../diceGeometryMath.js";
import { getIcosahedron } from "./icosahedron.js";

const icosahedron = getIcosahedron();
const dodecaVertices = icosahedron.faces.map((face, index) => {
  const center = face.vertexIds.reduce(
    (sum, vertexId) => add3(sum, scale3(icosahedron.vertices[vertexId].position, 1 / 3)),
    [0, 0, 0]
  );
  return { id: `dodeca-${index}`, position: normalize3(center) };
});

const dodecaFaces = icosahedron.vertices.map((vertex, vertexIndex) => {
  const adjacent = icosahedron.faces
    .map((face, index) => ({ face, index }))
    .filter(({ face }) => face.vertexIds.includes(vertexIndex))
    .map(({ index }) => ({ index, vertex: dodecaVertices[index] }));
  const ordered = sortAroundAxis(adjacent.map((entry) => entry.vertex.position), vertex.position)
    .map((position) => adjacent.find((entry) => entry.vertex.position === position).index);
  return createFace(dodecaVertices, ordered, `pentagon-${vertexIndex}`, vertexIndex + 1);
});

export const D12_GEOMETRY = Object.freeze({
  id: "d12",
  reading: "face",
  vertices: Object.freeze(dodecaVertices.map((vertex) => Object.freeze({
    ...vertex,
    position: Object.freeze(vertex.position),
  }))),
  faces: Object.freeze(dodecaFaces),
  values: Object.freeze(dodecaFaces.map((face) => face.value)),
});

for (const face of D12_GEOMETRY.faces) {
  const point = D12_GEOMETRY.vertices[face.vertexIds[0]].position;
  if (Math.abs(dot3(face.normal, point) - dot3(face.normal, face.center)) > 1e-7) {
    throw new Error("La géométrie du d12 doit conserver des faces planes.");
  }
}
