import { useCallback, useEffect, useMemo, useState } from "react";
import { LoadingScreen, LoginScreen, MainScreen } from "./components/screens";
import { CRTEffect } from "./components/effects/CRTEffect";
import { WindowProvider } from "./contexts/WindowContext";
import { initializeDesktopConfig } from "./config/desktopConfig";
import "./App.css";
import "./styles/utils/crtEffect.css";

type Stage = "loading" | "login" | "welcome" | "main" | "shutdown";

const LOADING_DURATION = 3500;
const WELCOME_DURATION = 2000;
const SHUTDOWN_BLACK_DURATION = 5000;

function App() {
  const [stage, setStage] = useState<Stage>("loading");
  const [mainScreenSession, setMainScreenSession] = useState(0);
  const [isCRTEffectsEnabled, setIsCRTEffectsEnabled] = useState(true);

  // Initialize Sanity config on app mount
  useEffect(() => {
    initializeDesktopConfig().catch(() => {
      // console.error("Failed to initialize desktop config:", error);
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
      audio.play().catch(() => {
        // console.error("Failed to play startup sound:", error);
      });
    }, 1000); // Play after 1 second
    return () => window.clearTimeout(soundTimer);
  }, [stage]);

  const resetMainScreen = useCallback(() => {
    setMainScreenSession((prev) => prev + 1);
  }, []);

  const handleToggleCRT = useCallback(() => {
    setIsCRTEffectsEnabled((prev) => !prev);
  }, []);

  const handleRestart = useCallback(() => {
    resetMainScreen();
    setStage("loading");
  }, [resetMainScreen]);

  const handleLogoff = useCallback(() => {
    resetMainScreen();
    setStage("login");
  }, [resetMainScreen]);

  const handleShutdown = useCallback(() => {
    resetMainScreen();
    setStage("shutdown");
    window.setTimeout(() => {
      setStage("loading");
    }, SHUTDOWN_BLACK_DURATION);
  }, [resetMainScreen]);

  const overlayScreen = useMemo(() => {
    if (stage === "main") return null;
    if (stage === "loading") return <LoadingScreen />;
    if (stage === "shutdown") {
      return <div className="shutdown-black-screen" />;
    }
    if (stage === "login")
      return <LoginScreen onLogin={() => setStage("welcome")} onRestart={handleRestart} />;
    return <LoginScreen mode="welcome" />;
  }, [stage, handleRestart]);

  return (
    <WindowProvider>
      <div className={`app-shell stage-${stage}`}>
        <div
          className={`main-screen-layer ${stage === "main" ? "is-active" : "is-preload"}`}
          aria-hidden={stage !== "main"}
        >
          <MainScreen
            key={mainScreenSession}
            onRestart={handleRestart}
            onLogoff={handleLogoff}
            onShutdown={handleShutdown}
            isVisible={stage === "main"}
            onToggleCRT={handleToggleCRT}
            isCRTEffectsEnabled={isCRTEffectsEnabled}
          />
        </div>

        {overlayScreen ? <div className="overlay-layer">{overlayScreen}</div> : null}
        <CRTEffect enabled={isCRTEffectsEnabled} />
      </div>
    </WindowProvider>
  );
}

export default App;
