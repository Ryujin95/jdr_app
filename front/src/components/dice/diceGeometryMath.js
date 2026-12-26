export const IDENTITY_MATRIX = Object.freeze([
  1, 0, 0,
  0, 1, 0,
  0, 0, 1,
]);

export function add3(first, second) {
  return first.map((value, index) => value + second[index]);
}

export function subtract3(first, second) {
  return first.map((value, index) => value - second[index]);
}

export function scale3(vector, amount) {
  return vector.map((value) => value * amount);
}

export function dot3(first, second) {
  return first.reduce((sum, value, index) => sum + value * second[index], 0);
}

export function cross3(first, second) {
  return [
    first[1] * second[2] - first[2] * second[1],
    first[2] * second[0] - first[0] * second[2],
    first[0] * second[1] - first[1] * second[0],
  ];
}

export function length3(vector) {
  return Math.hypot(...vector);
}

export function normalize3(vector) {
  const length = length3(vector);
  if (!length) throw new RangeError("Un vecteur nul ne peut pas être normalisé.");
  return scale3(vector, 1 / length);
}

export function transformPoint(matrix, point) {
  return [
    matrix[0] * point[0] + matrix[1] * point[1] + matrix[2] * point[2],
    matrix[3] * point[0] + matrix[4] * point[1] + matrix[5] * point[2],
    matrix[6] * point[0] + matrix[7] * point[1] + matrix[8] * point[2],
  ];
}

// Rows form a camera basis: the selected normal faces +Z and its top faces +Y.
export function cameraFacingMatrix(normal, topDirection) {
  const forward = normalize3(normal);
  const up = normalize3(subtract3(topDirection, scale3(forward, dot3(topDirection, forward))));
  const right = normalize3(cross3(up, forward));
  return [...right, ...up, ...forward];
}

// Rotate only the terminal part of a throw, along the shortest arc, without scaling the solid.
export function settleRotation(current, target, progress) {
  if (progress <= 0) return current;
  if (progress >= 1) return target;
  const transpose = [current[0], current[3], current[6], current[1], current[4], current[7], current[2], current[5], current[8]];
  const relative = multiplyMatrices(target, transpose);
  const angle = Math.acos(Math.max(-1, Math.min(1, (relative[0] + relative[4] + relative[8] - 1) / 2)));
  if (angle < 1e-8) return target;
  let axis = [relative[7] - relative[5], relative[2] - relative[6], relative[3] - relative[1]];
  if (length3(axis) < 1e-7) {
    const diagonal = [relative[0], relative[4], relative[8]];
    const column = diagonal.indexOf(Math.max(...diagonal));
    axis = [0, 1, 2].map((row) => relative[row * 3 + column] + (row === column ? 1 : 0));
  }
  const [x, y, z] = normalize3(axis);
  const cosine = Math.cos(angle * progress);
  const sine = Math.sin(angle * progress);
  const rest = 1 - cosine;
  return multiplyMatrices([
    cosine + x * x * rest, x * y * rest - z * sine, x * z * rest + y * sine,
    y * x * rest + z * sine, cosine + y * y * rest, y * z * rest - x * sine,
    z * x * rest - y * sine, z * y * rest + x * sine, cosine + z * z * rest,
  ], current);
}

export function multiplyMatrices(first, second) {
  return Array.from({ length: 9 }, (_, index) => {
    const row = Math.floor(index / 3);
    const column = index % 3;
    return first[row * 3] * second[column]
      + first[row * 3 + 1] * second[3 + column]
      + first[row * 3 + 2] * second[6 + column];
  });
}

export function rotationBetween(source, target) {
  const from = normalize3(source);
  const to = normalize3(target);
  const cosine = Math.max(-1, Math.min(1, dot3(from, to)));

  if (cosine > 1 - 1e-10) return [...IDENTITY_MATRIX];

  if (cosine < -1 + 1e-10) {
    const reference = Math.abs(from[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0];
    const axis = normalize3(cross3(from, reference));
    return [
      2 * axis[0] * axis[0] - 1, 2 * axis[0] * axis[1], 2 * axis[0] * axis[2],
      2 * axis[1] * axis[0], 2 * axis[1] * axis[1] - 1, 2 * axis[1] * axis[2],
      2 * axis[2] * axis[0], 2 * axis[2] * axis[1], 2 * axis[2] * axis[2] - 1,
    ];
  }

  const axisVector = cross3(from, to);
  const sine = length3(axisVector);
  const [x, y, z] = axisVector;
  const skew = [
    0, -z, y,
    z, 0, -x,
    -y, x, 0,
  ];
  const skewSquared = multiplyMatrices(skew, skew);
  const factor = (1 - cosine) / (sine * sine);

  return IDENTITY_MATRIX.map((value, index) => (
    value + skew[index] + skewSquared[index] * factor
  ));
}

export function spinMatrix(x, y, z) {
  const sinX = Math.sin(x);
  const cosX = Math.cos(x);
  const sinY = Math.sin(y);
  const cosY = Math.cos(y);
  const sinZ = Math.sin(z);
  const cosZ = Math.cos(z);

  return [
    cosZ * cosY,
    cosZ * sinY * sinX - sinZ * cosX,
    cosZ * sinY * cosX + sinZ * sinX,
    sinZ * cosY,
    sinZ * sinY * sinX + cosZ * cosX,
    sinZ * sinY * cosX - cosZ * sinX,
    -sinY,
    cosY * sinX,
    cosY * cosX,
  ];
}

export function createFace(vertices, vertexIds, id, value) {
  const center = vertexIds.reduce(
    (sum, vertexId) => add3(sum, scale3(vertices[vertexId].position, 1 / vertexIds.length)),
    [0, 0, 0]
  );
  const first = vertices[vertexIds[0]].position;
  const second = vertices[vertexIds[1]].position;
  const third = vertices[vertexIds[2]].position;
  let orderedIds = [...vertexIds];
  let normal = normalize3(cross3(subtract3(second, first), subtract3(third, first)));

  if (dot3(normal, center) < 0) {
    orderedIds.reverse();
    normal = scale3(normal, -1);
  }

  return Object.freeze({
    id,
    value,
    vertexIds: Object.freeze(orderedIds),
    normal: Object.freeze(normal),
    center: Object.freeze(center),
  });
}

export function sortAroundAxis(points, axis) {
  const unitAxis = normalize3(axis);
  const reference = Math.abs(unitAxis[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0];
  const tangent = normalize3(cross3(unitAxis, reference));
  const bitangent = cross3(unitAxis, tangent);

  return [...points].sort((first, second) => {
    const angle = (point) => Math.atan2(dot3(point, bitangent), dot3(point, tangent));
    return angle(first) - angle(second);
  });
}
