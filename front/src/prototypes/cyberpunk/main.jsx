import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import CyberpunkPrototype from "./CyberpunkPrototype.jsx";

createRoot(document.getElementById("prototype-root")).render(
  <StrictMode><CyberpunkPrototype /></StrictMode>
);
