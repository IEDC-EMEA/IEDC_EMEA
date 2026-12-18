import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "@/assets/styles/index.css";
import { Toaster } from "@/components2/ui/sonner";
import { AuthProvider } from "@/lib/useAuth";
import { SettingsProvider } from "@/lib/siteSettings";

// Pictures cannot be picked up and dragged around the page (they left a ghost image behind).
document.addEventListener("dragstart", (e) => {
  if (e.target instanceof HTMLImageElement) e.preventDefault();
});

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <AuthProvider>
      <SettingsProvider>
        <App />
        <Toaster />
      </SettingsProvider>
    </AuthProvider>
  </React.StrictMode>,
);
