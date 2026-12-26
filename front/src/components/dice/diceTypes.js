const d6Type = Object.freeze({
  id: "d6",
  label: "d6",
  faces: 6,
  roll: (random) => randomFace(6, random),
  visualValue: (roll) => roll,
  total: (rolls) => rolls.reduce((sum, roll) => sum + roll, 0),
  formatRolls: (rolls) => `[${rolls.join(", ")}]`,
});

const d8Type = Object.freeze({
  id: "d8",
  label: "d8",
  faces: 8,
  roll: (random) => randomFace(8, random),
  visualValue: (roll) => roll,
  total: (rolls) => rolls.reduce((sum, roll) => sum + roll, 0),
  formatRolls: (rolls) => `[${rolls.join(", ")}]`,
});

const d10Type = Object.freeze({
  id: "d10", label: "d10", faces: 10,
  roll: (random) => randomFace(10, random),
  visualValue: (roll) => roll,
  total: (rolls) => rolls.reduce((sum, roll) => sum + roll, 0),
  formatRolls: (rolls) => `[${rolls.join(", ")}]`,
});

const d12Type = Object.freeze({
  id: "d12", label: "d12", faces: 12,
  roll: (random) => randomFace(12, random),
  visualValue: (roll) => roll,
  total: (rolls) => rolls.reduce((sum, roll) => sum + roll, 0),
  formatRolls: (rolls) => `[${rolls.join(", ")}]`,
});

const d20Type = Object.freeze({
  id: "d20", label: "d20", faces: 20,
  roll: (random) => randomFace(20, random),
  visualValue: (roll) => roll,
  total: (rolls) => rolls.reduce((sum, roll) => sum + roll, 0),
  formatRolls: (rolls) => `[${rolls.join(", ")}]`,
});

const d4Type = Object.freeze({
  id: "d4", label: "d4", faces: 4,
  roll: (random) => randomFace(4, random),
  visualValue: (roll) => roll,
  total: (rolls) => rolls.reduce((sum, roll) => sum + roll, 0),
  formatRolls: (rolls) => `[${rolls.join(", ")}]`,
});

const d100Type = Object.freeze({
  id: "d100", label: "d100", faces: 10,
  roll: (random) => randomFace(10, random) * 10,
  visualValue: (roll) => {
    if (!Number.isInteger(roll) || roll < 10 || roll > 100 || roll % 10 !== 0) {
      throw new RangeError("Le résultat du d100 doit être un multiple de 10 entre 10 et 100.");
    }
    return roll / 10;
  },
  total: (rolls) => rolls.reduce((sum, roll) => sum + roll, 0),
  formatRolls: (rolls) => `[${rolls.join(", ")}]`,
});

export const DICE_TYPES = Object.freeze({
  d4: d4Type,
  d6: d6Type,
  d8: d8Type,
  d10: d10Type,
  d12: d12Type,
  d20: d20Type,
  d100: d100Type,
});

export function randomFace(faceCount, random = Math.random) {
  if (!Number.isInteger(faceCount) || faceCount < 1) {
    throw new RangeError("Le nombre de faces doit être un entier positif.");
  }

  const sample = Math.min(1 - Number.EPSILON, Math.max(0, random()));
  return Math.floor(sample * faceCount) + 1;
}

export function rollDice(typeId, count, random = Math.random) {
  const type = DICE_TYPES[typeId];
  if (!type) throw new RangeError(`Type de dé inconnu : ${typeId}`);
  if (!Number.isInteger(count) || count < 1 || count > 10) {
    throw new RangeError("Le nombre de dés doit être compris entre 1 et 10.");
  }

  return Array.from({ length: count }, () => type.roll(random));
}

export function totalDice(typeId, rolls) {
  const type = DICE_TYPES[typeId];
  if (!type) throw new RangeError(`Type de dé inconnu : ${typeId}`);
  return type.total(rolls);
}

export function formatDiceRolls(typeId, rolls) {
  const type = DICE_TYPES[typeId];
  if (!type) throw new RangeError(`Type de dé inconnu : ${typeId}`);
  return type.formatRolls(rolls);
}

export function historyDiceType(entry) {
  return DICE_TYPES[entry?.type] ? entry.type : "d6";
}

export function visualValueForRoll(typeId, roll) {
  const type = DICE_TYPES[typeId];
  if (!type) throw new RangeError(`Type de dé inconnu : ${typeId}`);
  return type.visualValue(roll);
}
