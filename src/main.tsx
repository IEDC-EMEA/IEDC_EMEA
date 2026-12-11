import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "@/assets/styles/index.css";
import { Toaster } from "@/components2/ui/sonner";
import { AuthProvider } from "@/lib/useAuth";
import { SettingsProvider } from "@/lib/siteSettings";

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
