import { add3, dot3, normalize3, scale3, transformPoint } from "./diceGeometryMath.js";

const LIGHT = normalize3([-0.5, 0.8, 1]);
const SIZE_SCALE = 0.9;

function facePath(context, points) {
  context.beginPath();
  points.forEach((point, index) => {
    if (index === 0) context.moveTo(point.x, point.y);
    else context.lineTo(point.x, point.y);
  });
  context.closePath();
}

// Rendering only: the existing tetrahedron, orientation matrices, and animation clock are reused.
export function drawD4(canvas, geometry, matrix, displayValue, config = {}) {
  const bounds = canvas.getBoundingClientRect();
  const slot = canvas.parentElement?.getBoundingClientRect() || bounds;
  if (!bounds.width || !bounds.height || !slot.width || !slot.height) return;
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

  // The slot and spacing stay unchanged. Extra transparent canvas space prevents square clipping.
  const size = Math.min(slot.width, slot.height) * SIZE_SCALE;
  const radius = size * 0.43;
  const cameraDistance = 3.4;
  const project = (point) => {
    const perspective = 2.75 / (cameraDistance - point[2]);
    return {
      x: bounds.width / 2 + point[0] * radius * perspective,
      y: bounds.height / 2 - point[1] * radius * perspective,
    };
  };
  const vertices = geometry.vertices.map((vertex) => transformPoint(matrix, vertex.position));
  const projectedVertices = vertices.map(project);
  const faces = geometry.faces.map((face) => {
    const center = transformPoint(matrix, face.center);
    const normal = transformPoint(matrix, face.normal);
    return { face, center, normal, points: face.vertexIds.map((id) => projectedVertices[id]) };
  }).filter(({ normal, center }) => dot3(normal, [-center[0], -center[1], cameraDistance - center[2]]) > 0)
    .sort((first, second) => first.center[2] - second.center[2]);

  if (config.shadow !== false) {
    const span = Math.max(...projectedVertices.map((point) => point.x)) - Math.min(...projectedVertices.map((point) => point.x));
    const shadowY = bounds.height / 2 + size * 0.43;
    const shadowWidth = Math.min(size * 0.6, span * 0.65);
    const shadow = context.createRadialGradient(bounds.width / 2, shadowY, 0, bounds.width / 2, shadowY, shadowWidth);
    shadow.addColorStop(0, "rgba(2, 6, 23, 0.42)");
    shadow.addColorStop(0.55, "rgba(2, 6, 23, 0.18)");
    shadow.addColorStop(1, "rgba(2, 6, 23, 0)");
    context.fillStyle = shadow;
    context.beginPath();
    context.ellipse(bounds.width / 2, shadowY, shadowWidth, size * 0.09, 0, 0, Math.PI * 2);
    context.fill();
  }

  for (const { face, normal, points } of faces) {
    const diffuse = Math.max(0, dot3(normal, LIGHT));
    const brightness = 0.66 + diffuse * 0.3;
    const channel = Math.round(255 * brightness);
    const material = context.createLinearGradient(
      Math.min(...points.map((point) => point.x)), Math.min(...points.map((point) => point.y)),
      Math.max(...points.map((point) => point.x)), Math.max(...points.map((point) => point.y))
    );
    material.addColorStop(0, `rgb(${Math.min(255, channel + 17)},${Math.min(255, channel + 17)},${Math.min(255, channel + 17)})`);
    material.addColorStop(0.55, `rgb(${channel},${channel},${channel})`);
    material.addColorStop(1, `rgb(${channel - 9},${channel - 9},${channel - 9})`);
    facePath(context, points);
    context.fillStyle = material;
    context.fill();
    context.strokeStyle = "rgba(30, 41, 59, 0.78)";
    context.lineWidth = Math.max(0.65, size * 0.009);
    context.lineJoin = "round";
    context.stroke();

    context.save();
    context.clip();
    // Narrow inset bands give the edges a moulded, solid rim without changing the tetrahedron.
    context.strokeStyle = "rgba(15, 23, 42, 0.2)";
    context.lineWidth = size * 0.045;
    context.stroke();
    context.strokeStyle = "rgba(255, 255, 255, 0.55)";
    context.lineWidth = size * 0.018;
    context.stroke();
    const sheen = context.createLinearGradient(0, bounds.height * 0.25, bounds.width, bounds.height * 0.75);
    sheen.addColorStop(0, `rgba(255,255,255,${(0.12 + diffuse * 0.15).toFixed(3)})`);
    sheen.addColorStop(0.45, "rgba(255,255,255,0)");
    sheen.addColorStop(1, "rgba(255,255,255,0)");
    context.fillStyle = sheen;
    context.fill();

    // Every face always carries its three vertex numbers, independent of the rolled result.
    for (const vertexId of face.vertexIds) {
      const vertex = geometry.vertices[vertexId];
      const labelPosition = add3(scale3(vertex.position, 0.4), scale3(face.center, 0.6));
      const label = project(transformPoint(matrix, labelPosition));
      const frontal = config.frontal ?? 1;
      const emphasized = vertex.value === displayValue;
      const fontSize = Math.max(6, size * (emphasized ? 0.12 + frontal * 0.015 : 0.11));
      context.font = `700 ${fontSize}px system-ui, sans-serif`;
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillStyle = "#111111";
      context.fillText(String(vertex.value), label.x, label.y);
    }
    context.restore();
  }
}
