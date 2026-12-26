import { createFace, dot3, subtract3 } from "../diceGeometryMath.js";

const PHI = (1 + Math.sqrt(5)) / 2;

export function getIcosahedron() {
  const positions = [
    [0, 1, PHI], [0, -1, PHI], [0, 1, -PHI], [0, -1, -PHI],
    [1, PHI, 0], [-1, PHI, 0], [1, -PHI, 0], [-1, -PHI, 0],
    [PHI, 0, 1], [-PHI, 0, 1], [PHI, 0, -1], [-PHI, 0, -1],
  ];
  const vertices = positions.map((position, index) => ({
    id: `ico-${index}`,
    position: position.map((value) => value / PHI),
  }));
  let edgeLengthSquared = Infinity;

  for (let first = 0; first < vertices.length; first += 1) {
    for (let second = first + 1; second < vertices.length; second += 1) {
      const difference = subtract3(vertices[first].position, vertices[second].position);
      edgeLengthSquared = Math.min(edgeLengthSquared, dot3(difference, difference));
    }
  }

  const faces = [];
  for (let first = 0; first < vertices.length; first += 1) {
    for (let second = first + 1; second < vertices.length; second += 1) {
      for (let third = second + 1; third < vertices.length; third += 1) {
        const ids = [first, second, third];
        const pairLengths = [
          [first, second], [second, third], [third, first],
        ].map(([a, b]) => {
          const difference = subtract3(vertices[a].position, vertices[b].position);
          return dot3(difference, difference);
        });

        if (pairLengths.every((length) => Math.abs(length - edgeLengthSquared) < 1e-8)) {
          faces.push(createFace(vertices, ids, `ico-face-${faces.length}`, faces.length + 1));
        }
      }
    }
  }

  return {
    vertices,
    faces,
  };
}
