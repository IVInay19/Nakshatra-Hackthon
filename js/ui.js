/**
 * User Interface & Telemetry HUD Controller
 * Synchronizes 3D globe telemetry, mission clock, conjunction watchlist,
 * response planning advisor, secondary conjunction alerts, sound effects, and filtering tools.
 */

class UIController {
  constructor(globe) {
    this.globe = globe;
    this.selectedObject = SSA_CATALOG.debrisWatchlist[0];
    this.reviewedObjects = new Set();
    this.soundEnabled = true;
    this.audioCtx = null;
    this.selectedAvoidanceIndex = 0;

    // Active Next Closest Approach tracker (Starts at 28 minutes: 1680 seconds)
    this.activeClosestDebris = SSA_CATALOG.debrisWatchlist[0];
    this.countdownSeconds = 1680;

    // Cache DOM Elements
    this.dom = {
      // Topbar
      utcClock: document.getElementById("utcClock"),
      systemStatus: document.getElementById("systemStatus"),
      soundBtn: document.getElementById("soundBtn"),
      pauseBtn: document.getElementById("pauseBtn"),
      refreshBtn: document.getElementById("refreshBtn"),

      // Metrics
      trackedCount: document.getElementById("trackedCount"),
      highCount: document.getElementById("highCount"),
      nextApproach: document.getElementById("nextApproach"),
      nextApproachFoot: document.getElementById("nextApproachFoot"),
      spacecraftStatus: document.getElementById("spacecraftStatus"),

      // 3D Viewport Controls
      cameraModeSelect: document.getElementById("cameraModeSelect"),
      centerBtn: document.getElementById("centerBtn"),
      speedSelect: document.getElementById("speedSelect"),
      toggleOrbits: document.getElementById("toggleOrbits"),
      toggleDebris: document.getElementById("toggleDebris"),
      toggleConjunction: document.getElementById("toggleConjunction"),

      // Avoidance Strategies Container
      avoidanceOptionsContainer: document.getElementById("avoidanceOptionsContainer"),

      // Object Telemetry
      selectedIndex: document.getElementById("selectedIndex"),
      detailId: document.getElementById("detailId"),
      detailName: document.getElementById("detailName"),
      detailRisk: document.getElementById("detailRisk"),
      detailDistance: document.getElementById("detailDistance"),
      detailTime: document.getElementById("detailTime"),
      detailVelocity: document.getElementById("detailVelocity"),
      detailAltitude: document.getElementById("detailAltitude"),
      detailInclination: document.getElementById("detailInclination"),
      detailProb: document.getElementById("detailProb"),
      detailScore: document.getElementById("detailScore"),
      riskBar: document.getElementById("riskBar"),

      // Response Planning
      actionBadge: document.getElementById("actionBadge"),
      recommendTitle: document.getElementById("recommendTitle"),
      recommendText: document.getElementById("recommendText"),
      suggestedDeltaV: document.getElementById("suggestedDeltaV"),
      avoidanceBurnBtn: document.getElementById("avoidanceBurnBtn"),
      reviewBtn: document.getElementById("reviewBtn"),

      // Table & Screening
      searchInput: document.getElementById("searchInput"),
      riskFilter: document.getElementById("riskFilter"),
      sortSelect: document.getElementById("sortSelect"),
      debrisTable: document.getElementById("debrisTable"),
      resultCount: document.getElementById("resultCount"),
      tableRefreshBtn: document.getElementById("tableRefreshBtn"),

      // Chart
      riskChart: document.getElementById("riskChart"),
      toast: document.getElementById("toast")
    };

    this.init();
  }

  init() {
    this.initAudio();
    this.bindEvents();
    this.startMissionClock();
    this.updateNextClosestApproach();
    this.startCountdownTimer();

    // Connect Globe selection callback
    this.globe.onSelectCallback = (data) => {
      this.selectObject(data.id || data.code, false);
    };

    // Render initial views
    this.renderAll();
    this.selectObject(this.selectedObject.id, true);
  }

  initAudio() {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) {
        this.audioCtx = new AudioContext();
      }
    } catch (e) {
      console.warn("Web Audio API not supported");
    }
  }

  playBeep(freq = 880, type = "sine", duration = 0.08) {
    if (!this.soundEnabled || !this.audioCtx) return;
    try {
      if (this.audioCtx.state === "suspended") {
        this.audioCtx.resume();
      }
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.audioCtx.currentTime);
      gain.gain.setValueAtTime(0.06, this.audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.audioCtx.currentTime + duration);
      osc.connect(gain);
      gain.connect(this.audioCtx.destination);
      osc.start();
      osc.stop(this.audioCtx.currentTime + duration);
    } catch (e) {}
  }

  playAlertSound() {
    if (!this.soundEnabled || !this.audioCtx) return;
    this.playBeep(480, "sawtooth", 0.14);
    setTimeout(() => this.playBeep(720, "sine", 0.2), 120);
  }

  playSuccessSound() {
    if (!this.soundEnabled || !this.audioCtx) return;
    this.playBeep(440, "sine", 0.09);
    setTimeout(() => this.playBeep(660, "sine", 0.09), 90);
    setTimeout(() => this.playBeep(880, "sine", 0.2), 180);
  }

  startMissionClock() {
    const update = () => {
      const now = new Date();
      if (this.dom.utcClock) {
        this.dom.utcClock.textContent = now.toUTCString().replace("GMT", "UTC");
      }
    };
    update();
    setInterval(update, 1000);
  }

  /**
   * Dynamically recalculates the Next Closest Approach among all active debris!
   * If the closest debris has been resolved via avoidance burn or reviewed,
   * it shifts to the next remaining closest threat!
   */
  updateNextClosestApproach() {
    const watchlist = SSA_CATALOG.debrisWatchlist;
    // Find debris with smallest distance that has not been successfully avoided
    let closest = null;
    let minDistance = Infinity;

    watchlist.forEach(deb => {
      if (!this.reviewedObjects.has(deb.id) && deb.distance < minDistance) {
        minDistance = deb.distance;
        closest = deb;
      }
    });

    // Fallback if all reviewed
    if (!closest) {
      closest = watchlist.reduce((prev, curr) => (curr.distance < prev.distance ? curr : prev), watchlist[0]);
    }

    this.activeClosestDebris = closest;
    this.countdownSeconds = closest.time || 754;

    if (this.dom.nextApproach) {
      this.dom.nextApproach.textContent = this.formatTime(this.countdownSeconds);
    }
    if (this.dom.nextApproachFoot) {
      this.dom.nextApproachFoot.innerHTML = `Object: <strong>${closest.id} (${closest.distance.toFixed(2)} km)</strong>`;
    }
  }

  startCountdownTimer() {
    setInterval(() => {
      if (!this.globe.isPaused && this.countdownSeconds > 0) {
        this.countdownSeconds = Math.max(0, this.countdownSeconds - 1);
        if (this.dom.nextApproach) {
          this.dom.nextApproach.textContent = this.formatTime(this.countdownSeconds);
        }
        if (this.selectedObject && this.selectedObject.id === this.activeClosestDebris?.id) {
          if (this.dom.detailTime) {
            this.dom.detailTime.textContent = this.formatTime(this.countdownSeconds);
          }
        }
      }
    }, 1000);
  }

  formatTime(seconds) {
    const s = Math.max(0, Math.floor(seconds));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return h ? `${h}h ${m}m ${sec}s` : `${m}m ${String(sec).padStart(2, "0")}s`;
  }

  toast(message) {
    if (!this.dom.toast) return;
    this.dom.toast.textContent = message;
    this.dom.toast.classList.add("show");
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.dom.toast.classList.remove("show");
    }, 3400);
  }

  bindEvents() {
    // Sound Toggle
    this.dom.soundBtn?.addEventListener("click", () => {
      this.soundEnabled = !this.soundEnabled;
      this.dom.soundBtn.textContent = this.soundEnabled ? "🔊 Sound: ON" : "🔇 Sound: OFF";
      this.toast(`Audio cues ${this.soundEnabled ? "enabled" : "muted"}`);
      if (this.soundEnabled) this.playBeep(700);
    });

    // Pause / Play Detector Scanner
    this.dom.pauseBtn?.addEventListener("click", () => {
      this.globe.isPaused = !this.globe.isPaused;
      this.dom.pauseBtn.textContent = this.globe.isPaused ? "▶ Resume detection scan" : "Ⅱ Pause detection scan";
      this.dom.systemStatus.textContent = this.globe.isPaused ? "RADAR SCAN PAUSED" : "DETECTION RADAR ONLINE";
      this.toast(this.globe.isPaused ? "Detection radar scan paused." : "Detection radar scan resumed.");
      this.playBeep(450);
    });

    // Refresh Data Buttons (both topbar and table toolbar)
    const handleRefresh = () => {
      this.resetAndRefreshData();
    };
    this.dom.refreshBtn?.addEventListener("click", handleRefresh);
    this.dom.tableRefreshBtn?.addEventListener("click", handleRefresh);

    // Camera Mode Select
    this.dom.cameraModeSelect?.addEventListener("change", (e) => {
      this.globe.setCameraMode(e.target.value);
      this.toast(`Camera perspective: ${e.target.options[e.target.selectedIndex].text}`);
      this.playBeep(600);
    });

    // Recenter
    this.dom.centerBtn?.addEventListener("click", () => {
      this.globe.setCameraMode("earth");
      if (this.dom.cameraModeSelect) this.dom.cameraModeSelect.value = "earth";
      this.toast("3D Globe centered on Earth.");
      this.playBeep(650);
    });

    // Speed Multiplier
    this.dom.speedSelect?.addEventListener("change", (e) => {
      const speed = parseFloat(e.target.value);
      this.globe.speedMultiplier = speed;
      this.toast(`Motion speed: ${speed}x`);
      this.playBeep(550);
    });

    // Visual Layer Toggles
    this.dom.toggleOrbits?.addEventListener("change", (e) => this.globe.toggleLayer("orbits", e.target.checked));
    this.dom.toggleDebris?.addEventListener("change", (e) => this.globe.toggleLayer("debris", e.target.checked));
    this.dom.toggleConjunction?.addEventListener("change", (e) => this.globe.toggleLayer("conjunction", e.target.checked));

    // Avoidance Maneuver Button (Saves Target Spacecraft)
    this.dom.avoidanceBurnBtn?.addEventListener("click", () => {
      this.executeAvoidanceBurn();
    });

    // Mark as Reviewed Button
    this.dom.reviewBtn?.addEventListener("click", () => {
      const id = this.selectedObject.id;
      if (this.reviewedObjects.has(id)) {
        this.reviewedObjects.delete(id);
        this.toast(`${id} review status cleared.`);
      } else {
        this.reviewedObjects.add(id);
        this.toast(`${id} marked as OPERATOR REVIEWED.`);
        this.playSuccessSound();
      }
      this.updateNextClosestApproach();
      this.selectObject(id, false);
    });

    // Filters and Search
    this.dom.searchInput?.addEventListener("input", () => this.renderTable());
    this.dom.riskFilter?.addEventListener("change", () => this.renderTable());
    this.dom.sortSelect?.addEventListener("change", () => this.renderTable());
  }

  /**
   * Resets detection system, ephemeris data, and starts TCA at 28 minutes
   */
  resetAndRefreshData() {
    this.reviewedObjects.clear();
    this.selectedAvoidanceIndex = 0;
    this.globe.resetSimulation();

    // Reset countdown to starting 28 minutes (1680s)
    this.countdownSeconds = 1680;

    // Reset Avoidance Burn Button state
    if (this.dom.avoidanceBurnBtn) {
      this.dom.avoidanceBurnBtn.disabled = false;
      this.dom.avoidanceBurnBtn.textContent = "⚡ Execute Avoidance Maneuver (Save Target)";
    }
    if (this.dom.spacecraftStatus) {
      this.dom.spacecraftStatus.textContent = "NOMINAL · MONITORED";
      this.dom.spacecraftStatus.style.color = "var(--green)";
    }

    this.updateNextClosestApproach();
    this.renderAll();
    this.selectObject("DEB-001", true);
    this.playSuccessSound();
    this.toast("Orbital debris detection radar refreshed. Active scan online.");
  }

  /**
   * Execute Avoidance Maneuver: Alters trajectory, averts collision, and saves target asset.
   * Completely excludes secondary track disruptions.
   */
  executeAvoidanceBurn() {
    if (this.globe.avoidanceBurnActive) return;

    const opt = (this.selectedObject.avoidanceOptions && this.selectedObject.avoidanceOptions[this.selectedAvoidanceIndex]) || {
      name: "Option A: Prograde Orbit-Raising Burn",
      deltaV: "+0.68 m/s",
      clearanceResult: "15.4 km clearance"
    };

    this.dom.avoidanceBurnBtn.disabled = true;
    this.dom.avoidanceBurnBtn.textContent = `⚡ Executing ${opt.name} (${opt.deltaV})...`;
    this.dom.spacecraftStatus.textContent = "AVOIDANCE BURN IN PROGRESS";
    this.dom.spacecraftStatus.style.color = "var(--amber)";
    this.toast(`Firing RCS thrusters (${opt.deltaV}). Elevating target orbit...`);
    this.playAlertSound();

    this.globe.executeAvoidanceManeuver(() => {
      // 1. Target asset successfully secured and collision safely averted
      this.selectedObject.distance = 15.40;
      this.selectedObject.score = 10;
      this.selectedObject.risk = "LOW";
      this.selectedObject.hazardLevel = "COLLISION AVERTED · SAFE";
      this.selectedObject.collisionProb = "< 1.0 × 10⁻⁸";
      this.reviewedObjects.add(this.selectedObject.id);

      this.dom.avoidanceBurnBtn.disabled = false;
      this.dom.avoidanceBurnBtn.textContent = `✓ Maneuver Complete · Target Safe (${opt.clearanceResult})`;
      this.dom.spacecraftStatus.textContent = "TARGET SECURED · COLLISION AVERTED";
      this.dom.spacecraftStatus.style.color = "var(--green)";

      // 2. Advance the Next Closest Approach to the next chronological threat in the catalog!
      this.updateNextClosestApproach();
      this.renderAll();
      this.selectObject(this.selectedObject.id, false);

      this.playSuccessSound();
      this.toast(`Target protected! Conjunction successfully neutralized with ${opt.clearanceResult}.`);
    });
  }

  getFilteredWatchlist() {
    const q = (this.dom.searchInput?.value || "").trim().toLowerCase();
    const risk = this.dom.riskFilter?.value || "ALL";
    const sort = this.dom.sortSelect?.value || "risk";

    let rows = SSA_CATALOG.debrisWatchlist.filter(o => {
      const matchesQ = o.id.toLowerCase().includes(q) ||
                       (o.name && o.name.toLowerCase().includes(q)) ||
                       (o.type && o.type.toLowerCase().includes(q));
      const matchesRisk = risk === "ALL" || o.risk === risk;
      return matchesQ && matchesRisk;
    });

    const riskRank = { HIGH: 3, MEDIUM: 2, LOW: 1 };
    rows.sort((a, b) => {
      if (sort === "distance") return a.distance - b.distance;
      if (sort === "time") return a.time - b.time;
      if (sort === "score") return b.score - a.score;
      return (riskRank[b.risk] - riskRank[a.risk]) || (a.distance - b.distance);
    });

    return rows;
  }

  renderTable() {
    const rows = this.getFilteredWatchlist();
    if (this.dom.resultCount) {
      this.dom.resultCount.textContent = `${rows.length} object${rows.length === 1 ? "" : "s"}`;
    }

    if (!rows.length) {
      this.dom.debrisTable.innerHTML = `<tr><td colspan="7" class="empty">No tracked debris match your filters.</td></tr>`;
      return;
    }

    this.dom.debrisTable.innerHTML = rows.map(o => {
      const isSelected = o.id === this.selectedObject.id;
      const riskClass = o.risk === "HIGH" ? "risk-high" : o.risk === "MEDIUM" ? "risk-medium" : "risk-low";
      const isReviewed = this.reviewedObjects.has(o.id);

      return `
        <tr data-id="${o.id}" class="${isSelected ? "selected" : ""}" tabindex="0" role="button" aria-label="Select ${o.id}">
          <td class="object-id">${o.id}</td>
          <td><span class="sub-text">${o.name || o.type}</span></td>
          <td><strong>${o.distance.toFixed(2)} km</strong></td>
          <td>${this.formatTime(o.time)}</td>
          <td>${o.velocity.toFixed(1)} km/s</td>
          <td><strong>${o.score}</strong>/100</td>
          <td>
            <span class="risk-label ${riskClass}">
              ● ${o.risk} ${isReviewed ? "✓" : ""}
            </span>
          </td>
        </tr>
      `;
    }).join("");

    this.dom.debrisTable.querySelectorAll("tr[data-id]").forEach(tr => {
      const clickHandler = () => {
        this.selectObject(tr.dataset.id, true);
      };
      tr.addEventListener("click", clickHandler);
      tr.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          clickHandler();
        }
      });
    });
  }

  renderRiskChart() {
    if (!this.dom.riskChart) return;
    const items = SSA_CATALOG.debrisWatchlist;
    const counts = {
      HIGH: items.filter(o => o.risk === "HIGH").length,
      MEDIUM: items.filter(o => o.risk === "MEDIUM").length,
      LOW: items.filter(o => o.risk === "LOW").length
    };
    const maxVal = Math.max(...Object.values(counts), 1);
    const bars = [
      { name: "HIGH", color: "#ff647c", count: counts.HIGH },
      { name: "MEDIUM", color: "#ffc65a", count: counts.MEDIUM },
      { name: "LOW", color: "#49e0a0", count: counts.LOW }
    ];

    this.dom.riskChart.innerHTML = bars.map((b, i) => {
      const y = 24 + i * 50;
      const width = Math.max(6, (200 * b.count) / maxVal);
      return `
        <text x="0" y="${y + 14}" fill="#8ea1bc" font-size="10" font-weight="700">${b.name}</text>
        <rect x="74" y="${y}" width="200" height="20" rx="5" fill="#132135"/>
        <rect x="74" y="${y}" width="${width}" height="20" rx="5" fill="${b.color}" opacity="0.9"/>
        <text x="284" y="${y + 15}" fill="#e9f1ff" font-size="11" font-weight="800">${b.count}</text>
      `;
    }).join("") + `<text x="0" y="176" fill="#6f829c" font-size="9">TOTAL CATALOGED DEBRIS: ${items.length}</text>`;
  }

  /**
   * Selects a debris object and updates telemetry panel
   */
  selectObject(id, triggerGlobe = true) {
    let obj = SSA_CATALOG.debrisWatchlist.find(x => x.id === id);
    if (!obj && (id === "ISS" || id === "ISS (ZARYA)")) {
      obj = SSA_CATALOG.target;
    }
    if (!obj) return;

    this.selectedObject = obj;

    // Index counter (e.g. 01 / 12)
    const idx = SSA_CATALOG.debrisWatchlist.findIndex(x => x.id === id);
    if (this.dom.selectedIndex) {
      this.dom.selectedIndex.textContent = idx >= 0
        ? `${String(idx + 1).padStart(2, "0")} / ${String(SSA_CATALOG.debrisWatchlist.length).padStart(2, "0")}`
        : "PRIMARY ASSET";
    }

    // Telemetry details
    this.dom.detailId.textContent = obj.id || obj.code;
    if (this.dom.detailName) this.dom.detailName.textContent = obj.name || obj.type;

    const risk = obj.risk || "LOW";
    const riskClass = risk === "HIGH" ? "risk-high" : risk === "MEDIUM" ? "risk-medium" : "risk-low";
    const riskColor = risk === "HIGH" ? "var(--red)" : risk === "MEDIUM" ? "var(--amber)" : "var(--green)";

    this.dom.detailRisk.className = `risk-label ${riskClass}`;
    this.dom.detailRisk.textContent = `● ${risk}`;

    this.dom.detailDistance.textContent = obj.distance ? `${obj.distance.toFixed(2)} km` : "Target Asset (ISS)";
    this.dom.detailTime.textContent = obj.time ? this.formatTime(obj.time) : "Continuously Tracked";
    this.dom.detailVelocity.textContent = `${(obj.velocity || 7.6).toFixed(1)} km/s`;
    this.dom.detailAltitude.textContent = `${(obj.altitude || 418).toFixed(0)} km`;
    if (this.dom.detailInclination) this.dom.detailInclination.textContent = `${(obj.inclination || 51.6).toFixed(1)}°`;
    if (this.dom.detailProb) this.dom.detailProb.textContent = obj.collisionProb || "< 1.0 × 10⁻⁸";

    const score = obj.score || 10;
    this.dom.detailScore.textContent = `${score} / 100`;
    this.dom.detailScore.style.color = riskColor;

    this.dom.riskBar.style.width = `${Math.min(100, Math.max(8, score))}%`;
    this.dom.riskBar.style.background = risk === "LOW"
      ? "var(--green)"
      : risk === "MEDIUM"
        ? "var(--amber)"
        : "linear-gradient(90deg, var(--amber), var(--red))";

    // Response Planning Card
    const isReviewed = this.reviewedObjects.has(id);
    this.dom.actionBadge.className = `risk-label ${riskClass}`;
    this.dom.actionBadge.textContent = isReviewed
      ? "REVIEWED"
      : risk === "HIGH"
        ? "ACTION REQD"
        : risk === "MEDIUM"
          ? "MONITOR"
          : "ROUTINE";

    this.dom.recommendTitle.textContent = risk === "HIGH"
      ? "Computed Avoidance Strategies (Save Target)"
      : risk === "MEDIUM"
        ? "Preventative Tracking & Maneuver Options"
        : "Safe Clearance Monitoring";

    this.dom.recommendText.textContent = obj.detectionNote ||
      (risk === "HIGH"
        ? "Predicted trajectory breaches the 5.0 km safety perimeter. Select a calculated avoidance possibility below to execute thruster burn and secure the target asset."
        : "Orbital separation exceeds critical thresholds. Continuous radar tracking active.");

    // Render Computed Avoidance Possibilities
    if (this.dom.avoidanceOptionsContainer) {
      if (obj.avoidanceOptions && obj.avoidanceOptions.length > 0) {
        this.dom.avoidanceOptionsContainer.innerHTML = obj.avoidanceOptions.map((opt, i) => `
          <div class="avoidance-card ${i === this.selectedAvoidanceIndex ? "selected" : ""}" data-idx="${i}" title="Click to select this avoidance strategy">
            <div class="avoidance-card-top">
              <span>${opt.name}</span>
              <span style="color:var(--cyan);font-family:var(--font-mono)">${opt.deltaV}</span>
            </div>
            <div class="avoidance-card-meta">
              <span>Clearance: <strong>${opt.clearanceResult}</strong></span>
              <span>Fuel: <strong>${opt.fuelCost}</strong></span>
              <span>Lead: <strong>${opt.burnTime}</strong></span>
            </div>
          </div>
        `).join("");

        this.dom.avoidanceOptionsContainer.querySelectorAll(".avoidance-card").forEach(card => {
          card.addEventListener("click", () => {
            this.selectedAvoidanceIndex = parseInt(card.dataset.idx);
            this.dom.avoidanceOptionsContainer.querySelectorAll(".avoidance-card").forEach(c => c.classList.remove("selected"));
            card.classList.add("selected");
            this.playBeep(700);
          });
        });
      } else {
        this.dom.avoidanceOptionsContainer.innerHTML = `
          <div class="chart-note" style="margin:6px 0;color:var(--green)">
            ● Orbital separation is nominal (${obj.distance ? obj.distance.toFixed(1) + " km" : "safe"}). No avoidance burn needed.
          </div>
        `;
      }
    }

    if (this.dom.avoidanceBurnBtn) {
      this.dom.avoidanceBurnBtn.style.display = (risk === "HIGH" && !isReviewed) ? "inline-flex" : "none";
    }

    this.dom.reviewBtn.textContent = isReviewed ? "↶ Undo Review Status" : "✓ Mark Conjunction as Reviewed";

    // Audio cue
    if (risk === "HIGH") {
      this.playAlertSound();
    } else {
      this.playBeep(650);
    }

    // Inform Globe to highlight ISS orbit and this debris orbit
    if (triggerGlobe && this.globe) {
      this.globe.selectObject(id);
    }

    this.renderTable();
  }

  renderAll() {
    this.renderTable();
    this.renderRiskChart();
    if (this.dom.trackedCount) {
      this.dom.trackedCount.textContent = SSA_CATALOG.debrisWatchlist.length;
    }
    if (this.dom.highCount) {
      this.dom.highCount.textContent = SSA_CATALOG.debrisWatchlist.filter(o => o.risk === "HIGH" && !this.reviewedObjects.has(o.id)).length;
    }
  }
}
