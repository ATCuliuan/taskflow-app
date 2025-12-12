import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";   // <-- Tailwind / base styles
import "./styles.css";  // <-- your custom variables & helpers
import "./App.css";     // <-- app-specific rules (logo animation, login styles)

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
