# Satellite Sārathiḥ | Automated Orbital Debris Detection & Conjunction Defense System

Inspired by [Orbital Radar](https://orbitalradar.com/), **Satellite Sārathiḥ** is an autonomous 3D Space Situational Awareness (SSA) system engineered to **detect space debris, compute real-time conjunction telemetry, and provide calculated avoidance possibilities to safeguard the target spacecraft**.

The system focuses exclusively on the **International Space Station (ISS)** as the protected flagship asset against **12 detected orbital debris objects** in Low Earth Orbit (LEO).

---

## 🌟 Core System Architecture

### 1. Dedicated Target Protection (ISS Only)
- The detection radar tracks **ISS (Zarya)** as the sole protected asset.
- Procedural 3D model featuring the Integrated Truss Structure, pressurized modules, 8 photovoltaic solar array wings, and navigation strobes.

### 2. 12 Detected Debris Objects (Ascending TCA Sequence)
- **Primary Closest Approach**: Starts at **28 minutes (28m 00s)** (`DEB-001`, Kosmos-2251 Collision Shard #1042).
- **Chronological Sequence**: All 12 detected debris objects are ordered chronologically by Time to Closest Approach (TCA):
  1. `DEB-001`: TCA 28m 00s · Miss Dist: 2.45 km · HIGH RISK
  2. `DEB-002`: TCA 34m 15s · Miss Dist: 3.80 km · HIGH RISK
  3. `DEB-003`: TCA 42m 30s · Miss Dist: 3.20 km · HIGH RISK
  4. `DEB-004`: TCA 56m 10s · Miss Dist: 4.60 km · HIGH RISK
  5. `DEB-005`: TCA 1h 12m · Miss Dist: 5.10 km · MEDIUM RISK
  6. `DEB-006`: TCA 1h 28m · Miss Dist: 6.80 km · MEDIUM RISK
  7. `DEB-007`: TCA 1h 45m · Miss Dist: 1.90 km · HIGH RISK
  8. `DEB-008`: TCA 2h 15m · Miss Dist: 8.70 km · MEDIUM RISK
  9. `DEB-009`: TCA 2h 48m · Miss Dist: 9.40 km · MEDIUM RISK
  10. `DEB-010`: TCA 3h 20m · Miss Dist: 11.20 km · LOW RISK
  11. `DEB-011`: TCA 3h 55m · Miss Dist: 14.50 km · LOW RISK
  12. `DEB-012`: TCA 4h 30m · Miss Dist: 16.90 km · LOW RISK

### 3. Exclusions
- **No Debris-on-Debris Collisions**: All detection calculations strictly evaluate debris relative to the protected target spacecraft (ISS).
- **No Secondary Track Disruptions**: Avoidance burns cleanly elevate the target orbit, neutralizing the threat without introducing secondary debris hazards.

### 4. Comprehensive Telemetry Computation
For every detected debris object, the system computes:
- Real-time 3D Earth-Centered Inertial (ECI) position $(X, Y, Z)$
- Euclidean miss distance to target in kilometers
- Time to Closest Approach (TCA) with dynamic live countdown
- Relative closing velocity vector ($v_{\text{rel}}$ in km/s)
- Current altitude and orbital inclination
- Collision probability ($P_c$) evaluated via covariance ellipsoid overlap
- Conjunction Risk Score (0-100) and hazard classification

### 5. Collision Avoidance Possibilities (Save Target)
When a high-risk conjunction is detected, the system generates computed avoidance options:
- **Option A: Prograde Orbit-Raising Burn** ($\Delta v = +0.68\text{ m/s}$ at $T-18\text{m}$, clearance: $15.4\text{ km}$, 100% target safety)
- **Option B: Retrograde Phasing Burn** ($\Delta v = -0.54\text{ m/s}$, clearance: $12.8\text{ km}$)
- **Option C: Out-of-Plane Cross-Track Trim** ($\Delta v = +0.76\text{ m/s}$, clearance: $11.2\text{ km}$)
- Clicking **"⚡ Execute Avoidance Maneuver"** fires the 3D RCS thruster plume on the ISS model, elevates perigee, neutralizes the conjunction with safe clearance ($15.4\text{ km}$), and secures the target asset.
- The system automatically advances the Next Closest Approach to the next chronological threat in the catalog.

### 6. Photorealistic 3D Earth & Spacecraft Motion
- Embedded NASA Blue Marble satellite textures with custom Day/Night solar terminator shader, ocean specular glint, and drifting clouds.
- 100% CORS-immune and offline-ready via [js/earth-texture-data.js](file:///E:/Kurukshetra%20hackthon/js/earth-texture-data.js).
- Calibrated real-time orbital motion allowing smooth visualization of orbits.
- Clear orbit lines: ISS orbit in glowing cyan, and the selected debris orbit highlighted in red/amber/green.

---

## 🗂️ Project Structure

```
├── index.html               # Main detector interface & console
├── css/
│   └── style.css            # Aerospace HUD styling, avoidance cards & responsive layout
├── js/
│   ├── lib/
│   │   ├── three.min.js     # Three.js 3D WebGL engine (offline local copy)
│   │   └── OrbitControls.js # 3D camera controls
│   ├── earth-texture-data.js# Embedded NASA Blue Marble high-res textures (CORS-immune)
│   ├── data.js              # ISS target & 12 detected debris catalog (28m TCA start)
│   ├── orbit-math.js        # Keplerian orbital mechanics, coordinate propagation & CAM solver
│   ├── globe.js             # Three.js scene, Earth shader, spacecraft models, raycasting
│   ├── ui.js                # Telemetry HUD, avoidance options renderer, and dynamic TCA
│   └── main.js              # Lifecyle orchestrator & keyboard shortcuts
└── assets/
    ├── earth_day.jpg        # NASA Day texture
    ├── earth_night.jpg      # Global night lights map
    └── earth_clouds.png     # Cloud layer
```

---

## 🚀 How to Run

```powershell
python -m http.server 8080
```
Then open **`http://localhost:8080`** in your browser, or double-click [index.html](file:///E:/Kurukshetra%20hackthon/index.html) to open directly.

---

## ⌨️ Keyboard Shortcuts

| Key | Action |
| :--- | :--- |
| `Space` | Pause / Resume Detection Radar Scan |
| `R` | Recenter 3D Globe to Earth Overview |
| `M` | Mute / Unmute Audio HUD Cues |
| Click Debris | Inspect real-time telemetry & display orbit |
