import { useEffect, useRef } from "react";

function LoadingScreen() {
  const bootScreenRef = useRef<HTMLElement>(null);

  useEffect(() => {
    // Add fade-in class after mount to trigger opacity transitions
    const timer = setTimeout(() => {
      if (bootScreenRef.current) {
        bootScreenRef.current.classList.add("boot-fade-in");
      }
    }, 50);

    return () => clearTimeout(timer);
  }, []);

  return (
    <section
      id="boot-screen"
      ref={bootScreenRef}
      className="boot-screen"
      aria-live="polite"
    >
      <div className="loading-container">
        <img
          id="boot-logo"
          src="/assets/gui/boot/loading.png"
          alt="Windows XP Loading"
          draggable="false"
        />
        <div className="container">
          <div className="box"></div>
          <div className="box"></div>
          <div className="box"></div>
        </div>
      </div>
      <div className="boot-bottom-container">
        <div className="boot-bottom-left">
          <span>For the best experience</span>
          <span>Enter Full Screen (F11)</span>
        </div>
        <div className="boot-bottom-right">
          <img
            alt="Boot Wordmark"
            src="/assets/gui/boot/boot-wordmark.webp"
            draggable="false"
            decoding="async"
          />
        </div>
      </div>
    </section>
  );
}

export default LoadingScreen;
