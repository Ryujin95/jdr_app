import PolyhedronDie from "./PolyhedronDie.jsx";
import { D4_GEOMETRY } from "./geometry/d4Geometry.js";
import { drawD4 } from "./d4Renderer.js";
import "./d4.css";

export default function D4Die(props) {
  return <PolyhedronDie {...props} geometry={D4_GEOMETRY} renderer={drawD4} className={`d4-die ${props.className || ""}`} />;
}
