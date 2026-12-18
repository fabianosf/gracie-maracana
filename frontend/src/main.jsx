import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { ConfirmHost } from "./components/Confirmar";
import { Avisos } from "./components/avisos";
import "./style.css";

createRoot(document.getElementById("root")).render(
  <>
    <App />
    <ConfirmHost />
    <Avisos />
  </>,
);
if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("/sw.js").catch(() => {});
