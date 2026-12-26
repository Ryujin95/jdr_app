import { useEffect, useRef } from "react";
import "./newDice.css";
import { NEW_DICE_CONFIG, orientationProgress } from "./newDiceConfig.js";
import { drawPolyhedron, interpolateSpin, landingMatrixFor, rollingMatrixFor } from "./polyhedronRenderer.js";
import { settleRotation } from "./diceGeometryMath.js";

export default function PolyhedronDie({
  geometry,
  value = 1,
  targetValue = value,
  rolling = false,
  small = false,
  labels,
  typeLabel = geometry.id,
  className = "",
  renderer = drawPolyhedron,
}) {
  const canvasRef = useRef(null);
  const shownValue = Number(value) || 1;
  const destinationValue = Number(targetValue) || shownValue;
  const finalValue = rolling ? destinationValue : shownValue;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const landing = landingMatrixFor(geometry, finalValue);
    const rollingLanding = rollingMatrixFor(geometry, finalValue);
    let frame = 0;
    let start = 0;
    const redraw = () => renderer(canvas, geometry, landing, finalValue, {
      labels,
      highlightValue: finalValue,
    });

    if (!rolling) {
      redraw();
      window.addEventListener("resize", redraw);
      return () => window.removeEventListener("resize", redraw);
    }

    const animate = (timestamp) => {
      if (!start) start = timestamp;
      const progress = Math.min(1, (timestamp - start) / NEW_DICE_CONFIG.animationDurationMs);
      const frontal = orientationProgress(timestamp - start, NEW_DICE_CONFIG.animationDurationMs);
      const rotation = settleRotation(interpolateSpin(rollingLanding, progress), landing, frontal);
      renderer(canvas, geometry, rotation, finalValue, {
        labels,
        highlightValue: finalValue,
        frontal,
      });
      if (progress < 1) frame = window.requestAnimationFrame(animate);
    };
    frame = window.requestAnimationFrame(animate);
    return () => window.cancelAnimationFrame(frame);
  }, [destinationValue, finalValue, geometry, labels, renderer, rolling]);

  return (
    <div className={`new-die-wrap ${small ? "new-die-wrap--small" : ""} ${className}`}>
      <canvas
        ref={canvasRef}
        className="new-die-canvas"
        role="img"
        aria-label={rolling
          ? `Lancer du ${typeLabel}, résultat ${labels?.[destinationValue] ?? destinationValue} en cours`
          : `${typeLabel} arrêté sur ${labels?.[shownValue] ?? shownValue}`}
      />
    </div>
  );
}
