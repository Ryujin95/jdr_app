import PolyhedronDie from "./PolyhedronDie.jsx";
import { D10_GEOMETRY } from "./geometry/d10Geometry.js";

export default function D10Die(props) {
  return <PolyhedronDie {...props} geometry={D10_GEOMETRY} />;
}
