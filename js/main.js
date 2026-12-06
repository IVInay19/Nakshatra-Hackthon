/**
 * Main Application Orchestrator for Satellite Sārathiḥ & Orbital Radar
 */

document.addEventListener("DOMContentLoaded", () => {
  console.log("Initializing Satellite Sārathiḥ 3D Orbital Situational Awareness Console...");

  // 1. Initialize 3D WebGL Globe
  const globe = new OrbitalGlobe("orbitalGlobeCanvas");

  // 2. Initialize UI & Telemetry HUD Controller
  const ui = new UIController(globe);

  // 3. Setup Fullscreen Toggle for 3D Viewport
  const fullscreenBtn = document.getElementById("fullscreenBtn");
  const orbitWrap = document.getElementById("orbitWrap");

  if (fullscreenBtn && orbitWrap) {
    fullscreenBtn.addEventListener("click", () => {
      if (!document.fullscreenElement) {
        orbitWrap.requestFullscreen().catch(err => {
          console.warn(`Error attempting to enable fullscreen: ${err.message}`);
        });
        fullscreenBtn.textContent = "⤓ Exit Fullscreen";
      } else {
        document.exitFullscreen();
        fullscreenBtn.textContent = "⛶ Fullscreen";
      }
    });

    document.addEventListener("fullscreenchange", () => {
      if (!document.fullscreenElement && fullscreenBtn) {
        fullscreenBtn.textContent = "⛶ Fullscreen";
      }
      setTimeout(() => globe.onWindowResize(), 150);
    });
  }

  // 4. Global Keyboard Shortcuts
  window.addEventListener("keydown", (e) => {
    // Avoid interfering when typing in search input
    if (e.target.tagName === "INPUT" || e.target.tagName === "SELECT") return;

    if (e.key === " " || e.code === "Space") {
      e.preventDefault();
      document.getElementById("pauseBtn")?.click();
    } else if (e.key === "r" || e.key === "R") {
      document.getElementById("centerBtn")?.click();
    } else if (e.key === "m" || e.key === "M") {
      document.getElementById("soundBtn")?.click();
    }
  });

  console.log("Satellite Sārathiḥ 3D Orbital Console Ready.");
});
