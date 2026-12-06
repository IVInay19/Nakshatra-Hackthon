/**
 * Orbital Mechanics & Conjunction Analytics Engine
 * Implements Keplerian 2-body orbital propagation, ECI coordinate transformations,
 * close-approach geometry, collision probability estimation, and avoidance maneuver calculus.
 */

const OrbitMath = {
  // Standard Gravitational Parameter of Earth (km^3 / s^2)
  MU: 398600.4418,
  // Earth Equator Mean Radius (km)
  EARTH_RADIUS_KM: 6371.0,
  // Three.js world scale: 1 unit = 1,000 km (so Earth radius = 6.371 units)
  WORLD_SCALE: 1 / 1000.0,

  /**
   * Convert degrees to radians
   */
  degToRad: function(deg) {
    return deg * (Math.PI / 180.0);
  },

  /**
   * Convert radians to degrees
   */
  radToDeg: function(rad) {
    return rad * (180.0 / Math.PI);
  },

  /**
   * Solve Kepler's equation: M = E - e * sin(E)
   * Using Newton-Raphson iteration
   */
  solveKepler: function(M, e) {
    let E = M;
    const tol = 1e-6;
    let delta = 1.0;
    let iters = 0;
    while (Math.abs(delta) > tol && iters < 30) {
      delta = (E - e * Math.sin(E) - M) / (1.0 - e * Math.cos(E));
      E -= delta;
      iters++;
    }
    return E;
  },

  /**
   * Compute 3D Position and Velocity in Earth-Centered Inertial (ECI) coordinates (km)
   * at time t (seconds from epoch)
   */
  propagateKepler: function(elem, timeSeconds) {
    const a = elem.semiMajorAxis || (this.EARTH_RADIUS_KM + elem.altitude);
    const e = elem.eccentricity || 0.0001;
    const i = this.degToRad(elem.inclination);
    const raan = this.degToRad(elem.raan || 0);
    const argP = this.degToRad(elem.argPerigee || 0);

    // Mean motion n (rad/s)
    const n = Math.sqrt(this.MU / Math.pow(a, 3));

    // Mean anomaly at time t
    const M0 = this.degToRad(elem.meanAnomaly0 || 0);
    const M = (M0 + n * timeSeconds) % (2 * Math.PI);

    // Eccentric anomaly E
    const E = this.solveKepler(M, e);

    // True anomaly nu
    const sinNu = (Math.sqrt(1 - e * e) * Math.sin(E)) / (1 - e * Math.cos(E));
    const cosNu = (Math.cos(E) - e) / (1 - e * Math.cos(E));
    const nu = Math.atan2(sinNu, cosNu);

    // Distance r from Earth center (km)
    const r = a * (1 - e * Math.cos(E));

    // Position in orbital perifocal plane (P, Q, W)
    const pX = r * Math.cos(nu);
    const pY = r * Math.sin(nu);

    // Velocity in orbital plane
    const h = Math.sqrt(this.MU * a * (1 - e * e)); // specific angular momentum
    const vP = -(this.MU / h) * Math.sin(nu);
    const vQ = (this.MU / h) * (e + Math.cos(nu));

    // Rotation matrix from orbital plane to ECI:
    // R = R_z(-raan) * R_x(-i) * R_z(-argP)
    const cosRaan = Math.cos(raan), sinRaan = Math.sin(raan);
    const cosI = Math.cos(i), sinI = Math.sin(i);
    const cosW = Math.cos(argP), sinW = Math.sin(argP);

    // Perifocal unit vector P in ECI
    const Px = cosRaan * cosW - sinRaan * sinW * cosI;
    const Py = sinRaan * cosW + cosRaan * sinW * cosI;
    const Pz = sinW * sinI;

    // Perifocal unit vector Q in ECI
    const Qx = -cosRaan * sinW - sinRaan * cosW * cosI;
    const Qy = -sinRaan * sinW + cosRaan * cosW * cosI;
    const Qz = cosW * sinI;

    // 3D ECI Position (km)
    const x = pX * Px + pY * Qx;
    const y = pX * Py + pY * Qy;
    const z = pX * Pz + pY * Qz;

    // 3D ECI Velocity (km/s)
    const vx = vP * Px + vQ * Qx;
    const vy = vP * Py + vQ * Qy;
    const vz = vP * Pz + vQ * Qz;

    return {
      position: { x, y, z },
      velocity: { x: vx, y: vy, z: vz },
      radiusKm: r,
      altitudeKm: r - this.EARTH_RADIUS_KM,
      speedKmS: Math.sqrt(vx * vx + vy * vy + vz * vz),
      trueAnomalyDeg: this.radToDeg(nu)
    };
  },

  /**
   * Convert ECI km coordinates to Three.js scene coordinates
   */
  eciToScene: function(posKm) {
    return {
      x: posKm.x * this.WORLD_SCALE,
      y: posKm.z * this.WORLD_SCALE, // In Three.js Y is up, standard ECI Z is celestial north
      z: -posKm.y * this.WORLD_SCALE
    };
  },

  /**
   * Generate an array of 3D points representing an entire closed orbit path
   */
  generateOrbitPath: function(elem, numPoints = 120) {
    const points = [];
    const a = elem.semiMajorAxis || (this.EARTH_RADIUS_KM + elem.altitude);
    const periodSeconds = 2 * Math.PI * Math.sqrt(Math.pow(a, 3) / this.MU);
    for (let k = 0; k <= numPoints; k++) {
      const t = (k / numPoints) * periodSeconds;
      const state = this.propagateKepler(elem, t);
      const scenePos = this.eciToScene(state.position);
      points.push(scenePos);
    }
    return points;
  },

  /**
   * Calculate 3D Euclidean distance between two positions in km
   */
  getDistanceKm: function(pos1, pos2) {
    const dx = pos1.x - pos2.x;
    const dy = pos1.y - pos2.y;
    const dz = pos1.z - pos2.z;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  },

  /**
   * Calculate relative velocity magnitude in km/s
   */
  getRelativeVelocityKmS: function(vel1, vel2) {
    const dvx = vel1.x - vel2.x;
    const dvy = vel1.y - vel2.y;
    const dvz = vel1.z - vel2.z;
    return Math.sqrt(dvx * dvx + dvy * dvy + dvz * dvz);
  },

  /**
   * Calculate collision probability Pc using 2D encounter plane Gaussian model
   * d: miss distance in km
   * combinedRadius: combined hard-body collision sphere (default 0.05 km = 50 m)
   * sigma: positional covariance uncertainty (typically 0.35 km)
   */
  calculateCollisionProbability: function(missDistanceKm, combinedRadius = 0.05, sigma = 0.45) {
    if (missDistanceKm <= combinedRadius) return 0.999;
    const u = (combinedRadius * combinedRadius) / (2 * sigma * sigma);
    const exponent = -(missDistanceKm * missDistanceKm) / (2 * sigma * sigma);
    const Pc = (1 - Math.exp(-u)) * Math.exp(exponent);
    return Math.max(1e-9, Math.min(0.999, Pc));
  },

  /**
   * Calculate required avoidance Delta-V (m/s) to increase miss distance
   */
  computeAvoidanceManeuver: function(currentMissDistKm, targetMissDistKm = 12.0, leadTimeSec = 1200) {
    // Delta-v approximation for orbit height change: dv ~ delta_r * n / 4 (in m/s)
    const deltaSeparationKm = Math.max(0, targetMissDistKm - currentMissDistKm);
    const r = this.EARTH_RADIUS_KM + 418.0;
    const v_circ = Math.sqrt(this.MU / r) * 1000.0; // m/s
    // Tangential delta-v to perturb semi-major axis by delta_a
    const delta_a_km = deltaSeparationKm * 1.8;
    const dv = (v_circ / (2 * r)) * delta_a_km;
    return {
      deltaV_mps: parseFloat(dv.toFixed(2)),
      deltaV_kmps: parseFloat((dv / 1000.0).toFixed(4)),
      propellantKg: parseFloat((dv * 2.8).toFixed(1)), // approx based on ISS mass & Isp
      targetClearanceKm: targetMissDistKm,
      burnDurationSec: Math.max(12, Math.round(dv * 22))
    };
  }
};
