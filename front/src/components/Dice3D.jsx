import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import "../CSS/Dice3D.css";
import {
  DICE_TYPES,
  formatDiceRolls,
  historyDiceType,
  rollDice,
  totalDice,
  visualValueForRoll,
} from "./dice/diceTypes.js";
import { D8_FACES, getD8LandingMatrix, getD8RollingMatrix } from "./dice/d8Geometry.js";
import { settleRotation } from "./dice/diceGeometryMath.js";
import { orientationProgress, ROLL_RESULT_DELAY_MS } from "./dice/newDiceConfig.js";
import D10Die from "./dice/D10Die.jsx";
import D12Die from "./dice/D12Die.jsx";
import D20Die from "./dice/D20Die.jsx";
import D4Die from "./dice/D4Die.jsx";
import D100Die from "./dice/D100Die.jsx";
import DiceSoundToggle from "./dice/audio/DiceSoundToggle.jsx";
import { useDiceRollAudio } from "./dice/audio/useDiceRollAudio.js";

function getDiceHistoryKey(campaignId) {
  return `dice-history:${String(campaignId)}`;
}

function readDiceHistory(campaignId) {
  if (!campaignId) return [];
  try {
    const raw = localStorage.getItem(getDiceHistoryKey(campaignId));
    const parsed = JSON.parse(raw || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveDiceHistory(campaignId, history) {
  if (!campaignId) return;
  try {
    localStorage.setItem(getDiceHistoryKey(campaignId), JSON.stringify(history));
  } catch {
    // rien
  }
}

function formatHour(iso) {
  try {
    return new Date(iso).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

function getFaceRotation(value) {
  switch (value) {
    case 1:
      return { x: 0, y: 0 };
    case 2:
      return { x: -90, y: 0 };
    case 3:
      return { x: 0, y: -90 };
    case 4:
      return { x: 0, y: 90 };
    case 5:
      return { x: 90, y: 0 };
    case 6:
      return { x: 180, y: 0 };
    default:
      return { x: 0, y: 0 };
  }
}

function D6Cube({ value = 1, targetValue = value, rolling = false, small = false }) {
  const safeValue = Math.min(6, Math.max(1, Number(value) || 1));
  const safeTargetValue = Math.min(6, Math.max(1, Number(targetValue) || 1));

  const finalRotation = useMemo(() => getFaceRotation(safeValue), [safeValue]);
  const landingRotation = useMemo(() => getFaceRotation(safeTargetValue), [safeTargetValue]);

  return (
    <div className={`d6-wrap ${small ? "d6-wrap--small" : ""}`}>
      <div className="d6-shadow" />
      <div className="d6-scene">
        <div
          className={`d6-cube ${rolling ? "d6-cube--rolling" : "d6-cube--stopped"}`}
          style={{
            transform: rolling ? undefined : `rotateX(${finalRotation.x}deg) rotateY(${finalRotation.y}deg)`,
            "--d6-end-x": `${landingRotation.x}deg`,
            "--d6-end-y": `${landingRotation.y}deg`,
          }}
        >
          <div className="d6-face d6-face--1">
            <span className="pip center" />
          </div>

          <div className="d6-face d6-face--2">
            <span className="pip top-left" />
            <span className="pip bottom-right" />
          </div>

          <div className="d6-face d6-face--3">
            <span className="pip top-left" />
            <span className="pip center" />
            <span className="pip bottom-right" />
          </div>

          <div className="d6-face d6-face--4">
            <span className="pip top-left" />
            <span className="pip top-right" />
            <span className="pip bottom-left" />
            <span className="pip bottom-right" />
          </div>

          <div className="d6-face d6-face--5">
            <span className="pip top-left" />
            <span className="pip top-right" />
            <span className="pip center" />
            <span className="pip bottom-left" />
            <span className="pip bottom-right" />
          </div>

          <div className="d6-face d6-face--6">
            <span className="pip top-left" />
            <span className="pip top-right" />
            <span className="pip mid-left" />
            <span className="pip mid-right" />
            <span className="pip bottom-left" />
            <span className="pip bottom-right" />
          </div>
        </div>
      </div>
    </div>
  );
}

function multiply3dMatrices(first, second) {
  return Array.from({ length: 9 }, (_, index) => {
    const row = Math.floor(index / 3);
    const column = index % 3;
    return first[row * 3] * second[column]
      + first[row * 3 + 1] * second[3 + column]
      + first[row * 3 + 2] * second[6 + column];
  });
}

function spinMatrix(x, y, z) {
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

function transformD8Point(matrix, point) {
  return [
    matrix[0] * point[0] + matrix[1] * point[1] + matrix[2] * point[2],
    matrix[3] * point[0] + matrix[4] * point[1] + matrix[5] * point[2],
    matrix[6] * point[0] + matrix[7] * point[1] + matrix[8] * point[2],
  ];
}

function drawD8(canvas, rotation, targetValue) {
  const bounds = canvas.getBoundingClientRect();
  const sceneBounds = canvas.parentElement?.getBoundingClientRect() || bounds;
  if (!bounds.width || !bounds.height || !sceneBounds.width || !sceneBounds.height) return;

  const pixelRatio = window.devicePixelRatio || 1;
  const pixelWidth = Math.round(bounds.width * pixelRatio);
  const pixelHeight = Math.round(bounds.height * pixelRatio);
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }

  const context = canvas.getContext("2d");
  if (!context) return;
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  context.clearRect(0, 0, bounds.width, bounds.height);

  const radius = Math.min(sceneBounds.width, sceneBounds.height) * 0.59;
  const cameraDistance = 2.45;
  const focalLength = 2.8;
  const centerX = bounds.width / 2;
  const centerY = bounds.height * 0.52;
  const project = (point) => {
    const depth = cameraDistance - point[2];
    const perspective = focalLength / depth;
    return {
      x: centerX + point[0] * radius * perspective,
      y: centerY - point[1] * radius * perspective,
      z: point[2],
    };
  };

  const transformedFaces = D8_FACES.map((face) => {
    const points = face.vertices.map((vertex) => transformD8Point(rotation, vertex));
    const normal = transformD8Point(rotation, face.normal);
    const center = points.reduce(
      (sum, point) => sum.map((value, index) => value + point[index] / points.length),
      [0, 0, 0]
    );
    const towardCamera = [-center[0], -center[1], cameraDistance - center[2]];
    const facing = normal[0] * towardCamera[0]
      + normal[1] * towardCamera[1]
      + normal[2] * towardCamera[2];

    return { ...face, points: points.map(project), normal, center, facing };
  }).filter((face) => face.facing > 0).sort((first, second) => first.center[2] - second.center[2]);

  const projectedVertices = D8_FACES.flatMap((face) => face.vertices)
    .map((point) => project(transformD8Point(rotation, point)));
  const projectedWidth = Math.max(...projectedVertices.map((point) => point.x))
    - Math.min(...projectedVertices.map((point) => point.x));
  const shadowY = Math.min(bounds.height * 0.88, centerY + radius * 1.02);
  const shadowGradient = context.createRadialGradient(
    centerX, shadowY, radius * 0.08,
    centerX, shadowY, radius * 0.9
  );
  shadowGradient.addColorStop(0, "rgba(3, 7, 18, 0.5)");
  shadowGradient.addColorStop(0.6, "rgba(3, 7, 18, 0.25)");
  shadowGradient.addColorStop(1, "rgba(3, 7, 18, 0)");
  context.fillStyle = shadowGradient;
  context.beginPath();
  context.ellipse(centerX, shadowY, projectedWidth * 0.62, radius * 0.2, 0, 0, Math.PI * 2);
  context.fill();
  context.save();
  context.shadowColor = "rgba(2, 6, 23, 0.72)";
  context.shadowBlur = Math.max(5, radius * 0.2);
  context.fillStyle = "rgba(2, 6, 23, 0.34)";
  context.beginPath();
  context.ellipse(centerX, shadowY - 2, projectedWidth * 0.48, radius * 0.1, 0, 0, Math.PI * 2);
  context.fill();
  context.restore();

  const light = [-0.45, 0.72, 0.9];
  const lightLength = Math.hypot(...light);
  const normalizedLight = light.map((component) => component / lightLength);
  const lineWidth = Math.max(1, Math.min(1.7, radius * 0.045));

  transformedFaces.forEach((face) => {
    const diffuse = Math.max(0, face.normal.reduce(
      (sum, component, index) => sum + component * normalizedLight[index],
      0
    ));
    const brightness = 0.76 + diffuse * 0.24;
    const base = [255, 255, 255];
    const color = base.map((channel) => Math.round(channel * brightness));

    context.beginPath();
    face.points.forEach((point, index) => {
      if (index === 0) context.moveTo(point.x, point.y);
      else context.lineTo(point.x, point.y);
    });
    context.closePath();
    context.fillStyle = `rgb(${color.join(",")})`;
    context.fill();

    context.strokeStyle = "rgba(15, 23, 42, 0.88)";
    context.lineWidth = lineWidth;
    context.lineJoin = "round";
    context.stroke();

    const labelX = face.points.reduce((sum, point) => sum + point.x / 3, 0);
    const labelY = face.points.reduce((sum, point) => sum + point.y / 3, 0);
    const baseAngle = Math.atan2(
      face.points[1].y - face.points[0].y,
      face.points[1].x - face.points[0].x
    );
    const textAngle = baseAngle > Math.PI / 2 || baseAngle < -Math.PI / 2
      ? baseAngle + Math.PI
      : baseAngle;

    context.save();
    context.translate(labelX, labelY);
    context.rotate(textAngle);
    context.font = `700 ${Math.max(7, radius * (face.number === targetValue ? 0.27 : 0.23))}px system-ui, sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = "#111111";
    context.fillText(String(face.number), 0, 0);
    context.restore();
  });
}

function D8Octahedron({ value = 1, targetValue = value, rolling = false, small = false }) {
  const canvasRef = useRef(null);
  const safeValue = Math.min(8, Math.max(1, Number(value) || 1));
  const safeTargetValue = Math.min(8, Math.max(1, Number(targetValue) || 1));
  const landingValue = rolling ? safeTargetValue : safeValue;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const targetRotation = getD8LandingMatrix(landingValue);
    const rollingRotation = getD8RollingMatrix(landingValue);
    let animationFrame = 0;
    let animationStart = 0;
    const redrawStoppedDie = () => drawD8(canvas, targetRotation, landingValue);

    if (!rolling) {
      redrawStoppedDie();
      window.addEventListener("resize", redrawStoppedDie);
      return () => window.removeEventListener("resize", redrawStoppedDie);
    }

    const animate = (timestamp) => {
      if (!animationStart) animationStart = timestamp;
      const progress = Math.min(1, (timestamp - animationStart) / 5000);
      const eased = 1 - ((1 - progress) ** 3);
      const remaining = 1 - eased;
      const spin = spinMatrix(
        remaining * Math.PI * 2 * 3.15,
        remaining * Math.PI * 2 * 2.35,
        remaining * Math.PI * 2 * 1.65
      );
      const frontal = orientationProgress(timestamp - animationStart, ROLL_RESULT_DELAY_MS);
      const rotation = settleRotation(multiply3dMatrices(rollingRotation, spin), targetRotation, frontal);
      drawD8(canvas, rotation, landingValue);
      if (frontal < 1) animationFrame = window.requestAnimationFrame(animate);
    };

    animationFrame = window.requestAnimationFrame(animate);
    return () => window.cancelAnimationFrame(animationFrame);
  }, [landingValue, rolling, small]);

  return (
    <div className={`d8-wrap ${small ? "d8-wrap--small" : ""}`}>
      <div className="d8-scene">
        <canvas
          ref={canvasRef}
          className="d8-canvas"
          role="img"
          aria-label={rolling ? `Lancer du d8, résultat ${safeTargetValue} en cours` : `d8 arrêté sur ${safeValue}`}
        />
      </div>
    </div>
  );
}

const DICE_VISUALS = Object.freeze({
  d6: D6Cube,
  d8: D8Octahedron,
  d10: D10Die,
  d12: D12Die,
  d20: D20Die,
  d4: D4Die,
  d100: D100Die,
});

export default function Dice3D({ campaignId }) {
  const [isOpen, setIsOpen] = useState(false);
  const [diceCount, setDiceCount] = useState(1);
  const [selectedDieType, setSelectedDieType] = useState("d6");
  const [diceHistory, setDiceHistory] = useState(() => readDiceHistory(campaignId));

  const [isRolling, setIsRolling] = useState(false);
  const [rollingTargets, setRollingTargets] = useState([]);
  const [displayedRolls, setDisplayedRolls] = useState([]);
  const [overlayResult, setOverlayResult] = useState(null);
  const { soundEnabled, startSound, stopSound, toggleSound } = useDiceRollAudio({ isOpen, campaignId });

  const fakeIntervalRef = useRef(null);
  const rollTimeoutRef = useRef(null);
  const overlayTimeoutRef = useRef(null);

  useEffect(() => {
    setDiceHistory(readDiceHistory(campaignId));
  }, [campaignId]);

  useEffect(() => {
    return () => {
      clearInterval(fakeIntervalRef.current);
      clearTimeout(rollTimeoutRef.current);
      clearTimeout(overlayTimeoutRef.current);
    };
  }, []);

  const clearDiceHistory = useCallback(() => {
    saveDiceHistory(campaignId, []);
    setDiceHistory([]);
  }, [campaignId]);

  const handleRoll = useCallback(() => {
    if (isRolling) return;

    const count = Math.max(1, Number(diceCount) || 1);
    const dieType = DICE_TYPES[selectedDieType];

    const finalRolls = rollDice(selectedDieType, count);
    const total = totalDice(selectedDieType, finalRolls);

    clearInterval(fakeIntervalRef.current);
    clearTimeout(rollTimeoutRef.current);
    clearTimeout(overlayTimeoutRef.current);

    startSound(ROLL_RESULT_DELAY_MS);
    setIsRolling(true);
    setOverlayResult(null);
    setRollingTargets(finalRolls);
    setDisplayedRolls(Array.from({ length: count }, () => dieType.roll(() => 0)));

    fakeIntervalRef.current = window.setInterval(() => {
      setDisplayedRolls(rollDice(selectedDieType, count));
    }, 95);

    rollTimeoutRef.current = window.setTimeout(() => {
      stopSound();
      clearInterval(fakeIntervalRef.current);

      const entry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        createdAt: new Date().toISOString(),
        count,
        type: selectedDieType,
        faces: dieType.faces,
        rolls: finalRolls,
        total,
      };

      const nextHistory = [entry, ...readDiceHistory(campaignId)].slice(0, 50);
      saveDiceHistory(campaignId, nextHistory);
      setDiceHistory(nextHistory);

      setDisplayedRolls(finalRolls);
      setIsRolling(false);
      setOverlayResult({
        label: `${count}${dieType.label}`,
        value: total,
        type: selectedDieType,
        rolls: finalRolls,
      });

      overlayTimeoutRef.current = window.setTimeout(() => {
        setOverlayResult(null);
        setDisplayedRolls([]);
      }, 1900);
    }, ROLL_RESULT_DELAY_MS);
  }, [campaignId, diceCount, isRolling, selectedDieType, startSound, stopSound]);

  const activeRolls = isRolling ? displayedRolls : overlayResult?.rolls || [];
  const isSmall = activeRolls.length >= 6;
  const activeDieType = isRolling ? selectedDieType : overlayResult?.type || selectedDieType;
  const DiceVisual = DICE_VISUALS[activeDieType];

  return (
    <div className="dice-module">
      <button
        type="button"
        className="dice-toggle-btn"
        onClick={() => setIsOpen((prev) => !prev)}
      >
        {isOpen ? "Fermer les dés" : "Lancer de dés"}
      </button>

      {isOpen && (
        <div className="dice-panel">
          <div className="dice-panel-top">
            <h2 className="dice-panel-title">Lancer de {selectedDieType}</h2>

            <div className="dice-panel-audio-actions">
              <DiceSoundToggle enabled={soundEnabled} onToggle={toggleSound} />
              <button
                type="button"
                className="dice-clear-btn"
                onClick={clearDiceHistory}
              >
                Vider
              </button>
            </div>
          </div>

          <div className="dice-controls">
            <div className="dice-field">
              <label htmlFor="dice-count">Nombre</label>
              <select
                id="dice-count"
                value={diceCount}
                onChange={(e) => setDiceCount(Number(e.target.value))}
              >
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </div>

            <select
              id="dice-type"
              className="dice-fixed-type dice-type-select"
              aria-label="Type de dé"
              value={selectedDieType}
              onChange={(event) => setSelectedDieType(event.target.value)}
              disabled={isRolling}
            >
              {Object.values(DICE_TYPES).map((type) => (
                <option key={type.id} value={type.id}>
                  {type.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              className="dice-roll-btn"
              onClick={handleRoll}
              disabled={isRolling}
            >
              {isRolling ? "Lancement..." : "Lancer"}
            </button>
          </div>

          <div className="dice-history">
            {diceHistory.length === 0 ? (
              <div className="dice-history-empty">Aucun lancer pour le moment.</div>
            ) : (
              diceHistory.map((entry) => {
                const typeId = historyDiceType(entry);
                return (
                  <div key={entry.id} className="dice-history-item">
                    <span className="dice-history-main">
                      {entry.count}{typeId} → {formatDiceRolls(typeId, entry.rolls)}
                    </span>
                    <span className="dice-history-total">Total : {entry.total}</span>
                    <span className="dice-history-time">{formatHour(entry.createdAt)}</span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {(isRolling || overlayResult) && (
        <div className="dice-overlay">
          <div className="dice-overlay-box">
            <div className="dice-overlay-label">
              {isRolling ? `Lancement ${diceCount}${selectedDieType}...` : overlayResult?.label}
            </div>

            <div className="dice-roll-visuals">
              {activeRolls.map((value, index) => (
                <DiceVisual
                  key={`die-${index}`}
                  value={visualValueForRoll(activeDieType, value)}
                  targetValue={visualValueForRoll(
                    activeDieType,
                    isRolling ? rollingTargets[index] : value
                  )}
                  rolling={isRolling}
                  small={isSmall}
                />
              ))}
            </div>

            {!isRolling && overlayResult && (
              <div className="dice-overlay-total">
                <span>Total : {overlayResult.value}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
