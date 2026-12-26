import PolyhedronDie from "./PolyhedronDie.jsx";
import { D12_GEOMETRY } from "./geometry/d12Geometry.js";

export default function D12Die(props) {
  return <PolyhedronDie {...props} geometry={D12_GEOMETRY} />;
}
