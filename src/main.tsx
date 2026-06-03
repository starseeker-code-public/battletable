import React from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router-dom";
import { router } from "./routes";
import { registerServiceWorker } from "./pwa";
import { initSavedBoardsStore } from "./store/savedBoardsStore";
import { initAutoSave } from "./lib/autoSave";
import { initThemeSync } from "./lib/uiTheme";
import { ErrorBoundary } from "./components/ErrorBoundary";
import "./index.css";

const rootEl = document.getElementById("root");
if (!rootEl) {
  throw new Error("Root element #root not found");
}

createRoot(rootEl).render(
  <React.StrictMode>
    <ErrorBoundary>
      <RouterProvider router={router} />
    </ErrorBoundary>
  </React.StrictMode>,
);

registerServiceWorker();
void initSavedBoardsStore();
initAutoSave();
initThemeSync();
