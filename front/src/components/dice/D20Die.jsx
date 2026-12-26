import PolyhedronDie from "./PolyhedronDie.jsx";
import { D20_GEOMETRY } from "./geometry/d20Geometry.js";

export default function D20Die(props) {
  return <PolyhedronDie {...props} geometry={D20_GEOMETRY} />;
}
