import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { readUrlFlags } from "./store";
import "@fontsource-variable/nunito";
import "./styles.css";

readUrlFlags();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
