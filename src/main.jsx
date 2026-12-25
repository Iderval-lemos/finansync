import { SplashScreen } from "./components/SplashScreen";
import React, { useState } from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";


function AppWithSplash() {
  const [showSplash, setShowSplash] = useState(true);
  return (
    <>
      <App />
      {showSplash && <SplashScreen onDone={() => setShowSplash(false)} />}
    </>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <AppWithSplash />
  </React.StrictMode>
);
