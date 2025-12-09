import { useCallback, useEffect, useMemo, useState } from "react";
import { LoadingScreen, LoginScreen, MainScreen } from "./components/screens";
import { CRTEffect } from "./components/effects/CRTEffect";
import { WindowProvider } from "./contexts/WindowContext";
import { initializeDesktopConfig } from "./config/desktopConfig";
import "./App.css";
import "./styles/utils/crtEffect.css";

type Stage = "loading" | "login" | "welcome" | "main";

const LOADING_DURATION = 3500;
const WELCOME_DURATION = 2000;

function App() {
  const [stage, setStage] = useState<Stage>("loading");

  // Initialize Sanity config on app mount
  useEffect(() => {
    initializeDesktopConfig().catch((error) => {
      console.error("Failed to initialize desktop config:", error);
    });
  }, []);

  useEffect(() => {
    if (stage !== "loading") return;
    const timer = window.setTimeout(() => setStage("login"), LOADING_DURATION);
    return () => window.clearTimeout(timer);
  }, [stage]);

  useEffect(() => {
    if (stage !== "welcome") return;
    const timer = window.setTimeout(() => setStage("main"), WELCOME_DURATION);
    return () => window.clearTimeout(timer);
  }, [stage]);

  useEffect(() => {
    if (stage !== "welcome") return;
    const soundTimer = window.setTimeout(() => {
      const audio = new Audio("/assets/sounds/windows-xp-startup.mp3");
      audio.play().catch((error) => {
        console.error("Failed to play startup sound:", error);
      });
    }, 1000); // Play after 1 second
    return () => window.clearTimeout(soundTimer);
  }, [stage]);

  const handleRestart = useCallback(() => {
    setStage("loading");
  }, []);

  const handleLogoff = useCallback(() => {
    setStage("login");
  }, []);

  const screen = useMemo(() => {
    if (stage === "loading") return <LoadingScreen />;
    if (stage === "login")
      return <LoginScreen onLogin={() => setStage("welcome")} onRestart={handleRestart} />;
    if (stage === "welcome") return <LoginScreen mode="welcome" />;
    return <MainScreen onRestart={handleRestart} onLogoff={handleLogoff} />;
  }, [stage, handleRestart, handleLogoff]);

  return (
    <WindowProvider>
      <div className={`app-shell stage-${stage}`}>
        {screen}
        <CRTEffect />
      </div>
    </WindowProvider>
  );
}

export default App;
