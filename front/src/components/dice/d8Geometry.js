import { cameraFacingMatrix, subtract3 } from "./diceGeometryMath.js";

const EQUATOR_RADIUS = 1 / Math.sqrt(2);
const TOP = [0, EQUATOR_RADIUS, 0];
const BOTTOM = [0, -EQUATOR_RADIUS, 0];
const RING = Array.from({ length: 4 }, (_, index) => {
  const angle = (index * Math.PI) / 2;
  return [EQUATOR_RADIUS * Math.cos(angle), 0, EQUATOR_RADIUS * Math.sin(angle)];
});

function subtract(a, b) {
  return a.map((value, index) => value - b[index]);
}

function add(a, b) {
  return a.map((value, index) => value + b[index]);
}

function scale(vector, amount) {
  return vector.map((value) => value * amount);
}

function normalize(vector) {
  const magnitude = Math.hypot(...vector);
  return scale(vector, 1 / magnitude);
}

function cross(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function dot(a, b) {
  return a.reduce((sum, value, index) => sum + value * b[index], 0);
}

function multiplyMatrices(first, second) {
  return Array.from({ length: 9 }, (_, index) => {
    const row = Math.floor(index / 3);
    const column = index % 3;
    return first[row * 3] * second[column]
      + first[row * 3 + 1] * second[3 + column]
      + first[row * 3 + 2] * second[6 + column];
  });
}

function makeFace(number, leftBase, rightBase, apex) {
  const vertices = [leftBase, rightBase, apex];
  const base = subtract(rightBase, leftBase);
  const candidateNormal = normalize(cross(base, subtract(apex, leftBase)));
  const center = scale(add(add(leftBase, rightBase), apex), 1 / 3);
  const normal = dot(candidateNormal, center) >= 0
    ? candidateNormal
    : scale(candidateNormal, -1);
  return {
    number,
    vertices,
    normal,
    center,
  };
}

export const D8_FACES = Object.freeze([
  ...RING.map((vertex, index) => makeFace(index + 1, vertex, RING[(index + 1) % 4], TOP)),
  ...RING.map((vertex, index) => makeFace(index + 5, vertex, RING[(index + 1) % 4], BOTTOM)),
]);

function rotationBetween(source, target) {
  const targetMagnitude = Math.hypot(...target);
  const targetNormal = target.map((component) => component / targetMagnitude);
  const vector = cross(source, targetNormal);
  const scalar = 1 + dot(source, targetNormal);
  const norm = Math.hypot(...vector, scalar);
  const [x, y, z, w] = [...vector, scalar].map((component) => component / norm);

  return [
    1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w),
    2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w),
    2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y),
  ];
}

export function getD8OrientationMatrix(value) {
  const face = D8_FACES[value - 1];
  if (!face) throw new RangeError("La valeur du d8 doit être comprise entre 1 et 8.");
  return rotationBetween(face.normal, [0, 0, 1]);
}

export function getD8LandingMatrix(value) {
  const face = D8_FACES[value - 1];
  if (!face) throw new RangeError("La valeur du d8 doit être comprise entre 1 et 8.");
  return cameraFacingMatrix(face.normal, subtract3(face.vertices[2], face.center));
}

export function getD8RollingMatrix(value) {
  const selectedFace = D8_FACES[value - 1];
  if (!selectedFace) throw new RangeError("La valeur du d8 doit être comprise entre 1 et 8.");

  const adjacentFaces = D8_FACES.filter((face) => (
    face !== selectedFace
    && selectedFace.vertices.filter((vertex) => face.vertices.includes(vertex)).length === 2
  )).slice(0, 2);
  const cameraDirection = normalize(add(
    add(selectedFace.normal, scale(adjacentFaces[0].normal, 1.2)),
    scale(adjacentFaces[1].normal, 0.7)
  ));
  const faceTowardCamera = rotationBetween(cameraDirection, [0, 0, 1]);
  const projectedSelectedNormal = [
    faceTowardCamera[0] * selectedFace.normal[0]
      + faceTowardCamera[1] * selectedFace.normal[1]
      + faceTowardCamera[2] * selectedFace.normal[2],
    faceTowardCamera[3] * selectedFace.normal[0]
      + faceTowardCamera[4] * selectedFace.normal[1]
      + faceTowardCamera[5] * selectedFace.normal[2],
  ];
  const screenRollAngle = Math.PI / 2 - Math.atan2(
    projectedSelectedNormal[1],
    projectedSelectedNormal[0]
  );
  const cosRoll = Math.cos(screenRollAngle);
  const sinRoll = Math.sin(screenRollAngle);
  const screenRoll = [cosRoll, -sinRoll, 0, sinRoll, cosRoll, 0, 0, 0, 1];

  return multiplyMatrices(screenRoll, faceTowardCamera);
}

