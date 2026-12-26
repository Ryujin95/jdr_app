import { cameraFacingMatrix, dot3, normalize3, subtract3, transformPoint } from "./diceGeometryMath.js";

export function landingMatrixFor(geometry, value) {
  if (geometry.reading === "vertex") {
    const vertex = geometry.vertices.find((candidate) => candidate.value === value);
    if (!vertex) throw new RangeError(`Résultat de ${geometry.id} invalide : ${value}`);
    const other = geometry.vertices.find((candidate) => candidate !== vertex);
    return cameraFacingMatrix(vertex.position, subtract3(other.position, vertex.position));
  }
  const face = geometry.faces.find((candidate) => candidate.value === value);
  if (!face) throw new RangeError(`Résultat de ${geometry.id} invalide : ${value}`);
  const topCandidates = face.vertexIds.map((id) => geometry.vertices[id])
    .filter((vertex) => geometry.id !== "d10" || vertex.id === "top" || vertex.id === "bottom");
  const top = topCandidates.map((vertex) => vertex.position)
    .reduce((first, second) => first[1] >= second[1] ? first : second);
  return cameraFacingMatrix(face.normal, subtract3(top, face.center));
}

export function rollingMatrixFor(geometry, value) {
  if (geometry.reading === "vertex") {
    const vertex = geometry.vertices.find((candidate) => candidate.value === value);
    if (!vertex) throw new RangeError(`Résultat de ${geometry.id} invalide : ${value}`);
    return rotationBetween(vertex.position, [0, 0.82, 0.572]);
  }

  const face = geometry.faces.find((candidate) => candidate.value === value);
  if (!face) throw new RangeError(`Résultat de ${geometry.id} invalide : ${value}`);
  return rotationBetween(face.normal, [0, -0.34, 0.941]);
}

export function rotationBetween(source, destination) {
  const from = normalize3(source);
  const to = normalize3(destination);
  const cosine = Math.max(-1, Math.min(1, dot3(from, to)));
  if (cosine > 1 - 1e-10) return [1, 0, 0, 0, 1, 0, 0, 0, 1];
  if (cosine < -1 + 1e-10) return [-1, 0, 0, 0, 1, 0, 0, 0, -1];

  const [x, y, z] = [
    from[1] * to[2] - from[2] * to[1],
    from[2] * to[0] - from[0] * to[2],
    from[0] * to[1] - from[1] * to[0],
  ];
  const sine = Math.hypot(x, y, z);
  const skew = [0, -z, y, z, 0, -x, -y, x, 0];
  const squared = skew.map((_, index) => {
    const row = Math.floor(index / 3);
    const column = index % 3;
    return skew[row * 3] * skew[column]
      + skew[row * 3 + 1] * skew[3 + column]
      + skew[row * 3 + 2] * skew[6 + column];
  });
  const factor = (1 - cosine) / (sine * sine);
  return [1, 0, 0, 0, 1, 0, 0, 0, 1].map((identity, index) => (
    identity + skew[index] + squared[index] * factor
  ));
}

export function drawPolyhedron(canvas, geometry, matrix, displayValue, config = {}) {
  const bounds = canvas.getBoundingClientRect();
  if (!bounds.width || !bounds.height) return;
  const ratio = window.devicePixelRatio || 1;
  const width = Math.round(bounds.width * ratio);
  const height = Math.round(bounds.height * ratio);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const context = canvas.getContext("2d");
  if (!context) return;
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.clearRect(0, 0, bounds.width, bounds.height);

  const radius = Math.min(bounds.width, bounds.height) * 0.43;
  const cameraDistance = 3.4;
  const frontal = config.frontal ?? 1;
  const selectedFace = geometry.faces.find((face) => face.value === displayValue);
  const center = geometry.reading === "vertex" ? [0, 0, 0] : transformPoint(matrix, selectedFace.center);
  const offsetX = center[0] * frontal;
  const offsetY = center[1] * frontal;
  const project = (source) => {
    const point = transformPoint(matrix, source);
    const perspective = 2.75 / (cameraDistance - point[2]);
    return {
      x: bounds.width / 2 + (point[0] - offsetX) * radius * perspective,
      y: bounds.height / 2 - (point[1] - offsetY) * radius * perspective,
      z: point[2],
    };
  };

  const faces = geometry.faces.map((face) => {
    const center = transformPoint(matrix, face.center);
    const normal = transformPoint(matrix, face.normal);
    const towardCamera = [-center[0], -center[1], cameraDistance - center[2]];
    return {
      face,
      center,
      normal,
      facing: dot3(normal, towardCamera),
      points: face.vertexIds.map((id) => project(geometry.vertices[id].position)),
    };
  }).filter((face) => face.facing > 0).sort((a, b) => a.center[2] - b.center[2]);

  const light = normalize3([-0.48, 0.7, 0.9]);
  for (const { face, normal, points } of faces) {
    const diffuse = Math.max(0, dot3(normal, light));
    const brightness = 0.73 + diffuse * 0.27;
    const channel = Math.round(255 * brightness);
    context.beginPath();
    points.forEach((point, index) => {
      if (index === 0) context.moveTo(point.x, point.y);
      else context.lineTo(point.x, point.y);
    });
    context.closePath();
    context.fillStyle = `rgb(${channel},${channel},${channel})`;
    context.fill();
    context.strokeStyle = "rgba(15, 23, 42, 0.88)";
    context.lineWidth = Math.max(1, bounds.width * 0.009);
    context.lineJoin = "round";
    context.stroke();

    let labelPoint;
    let label = config.labels?.[face.value] ?? String(face.value);
    if (geometry.reading === "vertex") {
      if (frontal === 1) continue;
      const vertex = geometry.vertices.find((candidate) => candidate.value === displayValue);
      const vertexIndex = face.vertexIds.findIndex((id) => id === geometry.vertices.indexOf(vertex));
      if (vertexIndex < 0) continue;
      const projectedVertex = points[vertexIndex];
      const otherPoints = points.filter((_, index) => index !== vertexIndex);
      labelPoint = {
        x: projectedVertex.x * 0.68 + otherPoints.reduce((sum, point) => sum + point.x * 0.16, 0),
        y: projectedVertex.y * 0.68 + otherPoints.reduce((sum, point) => sum + point.y * 0.16, 0),
      };
      label = String(displayValue);
    } else {
      const originalLabelPoint = points.reduce((sum, point) => ({
        x: sum.x + point.x / points.length,
        y: sum.y + point.y / points.length,
      }), { x: 0, y: 0 });
      const faceCenter = project(face.center);
      labelPoint = {
        x: originalLabelPoint.x * (1 - frontal) + faceCenter.x * frontal,
        y: originalLabelPoint.y * (1 - frontal) + faceCenter.y * frontal,
      };
    }

    const emphasized = (config.highlightValue ?? displayValue) === face.value;
    let fontSize = Math.max(9, bounds.width * (emphasized ? 0.19 : 0.16));
    context.font = `700 ${fontSize}px system-ui, sans-serif`;
    context.save();
    if (frontal > 0) {
      // Camera-facing labels must stay inside their own face, including three-digit d100 labels.
      const crossings = points.flatMap((first, index) => {
        const second = points[(index + 1) % points.length];
        if ((first.y <= labelPoint.y && second.y > labelPoint.y) || (second.y <= labelPoint.y && first.y > labelPoint.y)) {
          return [first.x + (labelPoint.y - first.y) * (second.x - first.x) / (second.y - first.y)];
        }
        return [];
      });
      if (crossings.length >= 2) {
        const available = Math.max(0, 2 * Math.min(labelPoint.x - Math.min(...crossings), Math.max(...crossings) - labelPoint.x) - 2);
        const measured = context.measureText(label).width;
        if (measured > available && available > 0) {
          fontSize *= available / measured;
          context.font = `700 ${fontSize}px system-ui, sans-serif`;
        }
      }
      context.clip();
    }
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = "#111111";
    context.fillText(label, labelPoint.x, labelPoint.y);
    context.restore();
  }

  if (geometry.reading === "vertex" && frontal === 1) {
    context.font = `700 ${Math.max(9, bounds.width * 0.19)}px system-ui, sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = "#111111";
    context.fillText(String(displayValue), bounds.width / 2, bounds.height / 2);
  }

  if (config.shadow !== false) {
    const gradient = context.createRadialGradient(
      bounds.width / 2, bounds.height * 0.85, radius * 0.04,
      bounds.width / 2, bounds.height * 0.85, radius * 0.55
    );
    gradient.addColorStop(0, "rgba(3, 7, 18, 0.22)");
    gradient.addColorStop(1, "rgba(3, 7, 18, 0)");
    context.fillStyle = gradient;
    context.beginPath();
    context.ellipse(bounds.width / 2, bounds.height * 0.85, radius * 0.55, radius * 0.12, 0, 0, Math.PI * 2);
    context.fill();
  }
}

export function spinMatrix(x, y, z) {
  const sx = Math.sin(x); const cx = Math.cos(x);
  const sy = Math.sin(y); const cy = Math.cos(y);
  const sz = Math.sin(z); const cz = Math.cos(z);
  return [
    cz * cy, cz * sy * sx - sz * cx, cz * sy * cx + sz * sx,
    sz * cy, sz * sy * sx + cz * cx, sz * sy * cx - cz * sx,
    -sy, cy * sx, cy * cx,
  ];
}

export function multiply3Matrices(first, second) {
  return Array.from({ length: 9 }, (_, index) => {
    const row = Math.floor(index / 3); const column = index % 3;
    return first[row * 3] * second[column]
      + first[row * 3 + 1] * second[3 + column]
      + first[row * 3 + 2] * second[6 + column];
  });
}

export function interpolateSpin(landing, progress) {
  // One deceleration curve; the initial angular speed is close to the validated d8.
  const remaining = (1 - progress) ** 1.5;
  const spin = spinMatrix(remaining * Math.PI * 2 * 1.65, remaining * Math.PI * 2 * 1.35, remaining * Math.PI * 2);
  return multiply3Matrices(landing, spin);
}

