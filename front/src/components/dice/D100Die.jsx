import PolyhedronDie from "./PolyhedronDie.jsx";
import { D10_GEOMETRY } from "./geometry/d10Geometry.js";
import { D100_LABELS } from "./newDiceConfig.js";

export default function D100Die(props) {
  return (
    <PolyhedronDie {...props} geometry={D10_GEOMETRY} labels={D100_LABELS} typeLabel="d100" />
  );
}
