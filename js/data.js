/**
 * Satellite Sārathiḥ | Automated Orbital Debris Detection & Conjunction Defense System
 * Real-time detection catalog focused on target asset: ISS (ZARYA)
 * Evaluates close approaches between ISS and 12 detected debris objects.
 * Excludes debris-on-debris collisions.
 * Excludes secondary path disruptions.
 */

const SSA_CATALOG = {
  // Single Protected Target Asset
  target: {
    id: "ISS (ZARYA)",
    code: "ISS",
    noradId: 25544,
    type: "Primary Target Spacecraft",
    country: "International",
    altitude: 418.5,       // km
    initialAltitude: 418.5,
    velocity: 7.66,        // km/s
    inclination: 51.64,    // deg
    eccentricity: 0.00045, // near circular
    semiMajorAxis: 6789.5, // km
    raan: 125.4,           // deg
    argPerigee: 78.2,      // deg
    meanAnomaly0: 0,
    period: 92.8,          // minutes
    apogee: 422,           // km
    perigee: 415,          // km
    status: "NOMINAL · MONITORED",
    rcs: "Large (>100 m²)",
    meshType: "iss",
    color: "#52e5ff"
  },

  // 12 Detected Debris Objects (Arranged in ascending order of Time to Closest Approach)
  // Primary closest encounter starts at 28 minutes (1680s)
  debrisWatchlist: [
    {
      id: "DEB-001",
      name: "Kosmos-2251 Collision Shard #1042",
      noradId: 34112,
      type: "Fragmentation Debris",
      origin: "Kosmos-2251 / Iridium Collision Event",
      distance: 2.45,       // km miss distance to target ISS
      initialDistance: 2.45,
      time: 1680,           // 28m 00s (Reset TCA start)
      initialTime: 1680,
      velocity: 8.2,        // km/s relative closing velocity
      altitude: 418.0,      // km
      inclination: 74.04,   // deg
      eccentricity: 0.0052,
      semiMajorAxis: 6789.0,
      raan: 124.9,
      argPerigee: 82.1,
      meanAnomaly0: 18.5,
      score: 82,
      risk: "HIGH",
      collisionProb: "2.8 × 10⁻⁴",
      regime: "LEO",
      rcs: "0.08 m² (Small Shard)",
      hazardLevel: "CRITICAL PROXIMITY",
      detectionNote: "Detected on orbital crossing vector. Breaches 5.0 km keep-out sphere in 28 minutes.",
      avoidanceOptions: [
        {
          name: "Option A: Prograde Orbit-Raising Burn (Recommended)",
          deltaV: "+0.68 m/s",
          burnTime: "18m prior to TCA",
          clearanceResult: "15.4 km clearance",
          fuelCost: "1.9 kg propellant",
          status: "100% Target Safety"
        },
        {
          name: "Option B: Retrograde Phasing Burn",
          deltaV: "-0.54 m/s",
          burnTime: "20m prior to TCA",
          clearanceResult: "12.8 km clearance",
          fuelCost: "1.5 kg propellant",
          status: "Safe Orbital Phase Shift"
        },
        {
          name: "Option C: Out-of-Plane Cross-Track Trim",
          deltaV: "+0.76 m/s",
          burnTime: "15m prior to TCA",
          clearanceResult: "11.2 km clearance",
          fuelCost: "2.1 kg propellant",
          status: "Cross-Track Separation"
        }
      ]
    },
    {
      id: "DEB-002",
      name: "SL-16 Spent Upper Stage Rocket Body",
      noradId: 22802,
      type: "Spent Rocket Body",
      origin: "Zenit-2 Launch",
      distance: 3.80,
      initialDistance: 3.80,
      time: 2055,           // 34m 15s
      initialTime: 2055,
      velocity: 7.1,
      altitude: 422.0,
      inclination: 71.00,
      eccentricity: 0.0031,
      semiMajorAxis: 6793.0,
      raan: 145.8,
      argPerigee: 12.4,
      meanAnomaly0: 40.0,
      score: 71,
      risk: "HIGH",
      collisionProb: "1.1 × 10⁻⁴",
      regime: "LEO",
      rcs: "11.2 m² (Heavy 8-ton Body)",
      hazardLevel: "ELEVATED KINETIC",
      detectionNote: "Heavy mass debris crossing target orbital plane.",
      avoidanceOptions: [
        {
          name: "Option A: Prograde Altitude Elevation",
          deltaV: "+0.52 m/s",
          burnTime: "24m prior to TCA",
          clearanceResult: "13.6 km clearance",
          fuelCost: "1.4 kg propellant",
          status: "Target Protected"
        },
        {
          name: "Option B: Radial-Out Deflection",
          deltaV: "+0.42 m/s",
          burnTime: "20m prior to TCA",
          clearanceResult: "10.8 km clearance",
          fuelCost: "1.2 kg propellant",
          status: "Sufficient Clearance"
        }
      ]
    },
    {
      id: "DEB-003",
      name: "Cosmos-1408 ASAT Debris Fragment",
      noradId: 49870,
      type: "Fragmentation Debris",
      origin: "Cosmos-1408 Breakup Event",
      distance: 3.20,
      initialDistance: 3.20,
      time: 2550,           // 42m 30s
      initialTime: 2550,
      velocity: 9.8,
      altitude: 421.0,
      inclination: 82.50,
      eccentricity: 0.0041,
      semiMajorAxis: 6792.0,
      raan: 138.4,
      argPerigee: 94.2,
      meanAnomaly0: 60.0,
      score: 75,
      risk: "HIGH",
      collisionProb: "1.9 × 10⁻⁴",
      regime: "LEO",
      rcs: "0.22 m² (Medium Shard)",
      hazardLevel: "HIGH CONJUNCTION",
      detectionNote: "High inclination crossing pass detected by ground radar.",
      avoidanceOptions: [
        {
          name: "Option A: Prograde Velocity Increment",
          deltaV: "+0.45 m/s",
          burnTime: "28m prior to TCA",
          clearanceResult: "12.4 km clearance",
          fuelCost: "1.3 kg propellant",
          status: "Target Protected"
        }
      ]
    },
    {
      id: "DEB-004",
      name: "Titan-3C Transtage Shard #44",
      noradId: 01922,
      type: "Fragmentation Debris",
      origin: "Transtage Explosion",
      distance: 4.60,
      initialDistance: 4.60,
      time: 3370,           // 56m 10s
      initialTime: 3370,
      velocity: 8.9,
      altitude: 417.0,
      inclination: 63.80,
      eccentricity: 0.0071,
      semiMajorAxis: 6788.0,
      raan: 152.0,
      argPerigee: 110.0,
      meanAnomaly0: 80.0,
      score: 64,
      risk: "HIGH",
      collisionProb: "7.1 × 10⁻⁵",
      regime: "LEO",
      rcs: "0.35 m²",
      hazardLevel: "MONITORED THREAT",
      detectionNote: "Within proximity screening sphere.",
      avoidanceOptions: [
        {
          name: "Option A: Radial Elevation",
          deltaV: "+0.38 m/s",
          burnTime: "35m prior to TCA",
          clearanceResult: "11.5 km clearance",
          fuelCost: "1.0 kg propellant",
          status: "Target Protected"
        }
      ]
    },
    {
      id: "DEB-005",
      name: "Fengyun-1C ASAT Fragment #342",
      noradId: 29815,
      type: "Fragmentation Debris",
      origin: "FY-1C Anti-Satellite Test",
      distance: 5.10,
      initialDistance: 5.10,
      time: 4320,           // 1h 12m
      initialTime: 4320,
      velocity: 10.4,
      altitude: 412.0,
      inclination: 98.60,
      eccentricity: 0.0084,
      semiMajorAxis: 6783.0,
      raan: 62.4,
      argPerigee: 230.1,
      meanAnomaly0: 45.0,
      score: 52,
      risk: "MEDIUM",
      collisionProb: "5.8 × 10⁻⁵",
      regime: "LEO",
      rcs: "0.12 m²",
      hazardLevel: "SURVEILLANCE",
      detectionNote: "Crosses near perigee at high angle.",
      avoidanceOptions: [
        {
          name: "Option A: Co-Planar Elevation",
          deltaV: "+0.32 m/s",
          burnTime: "45m prior to TCA",
          clearanceResult: "12.0 km clearance",
          fuelCost: "0.9 kg propellant",
          status: "Target Protected"
        }
      ]
    },
    {
      id: "DEB-006",
      name: "Long March 2D Rocket Fragment",
      noradId: 44520,
      type: "Fragmentation Debris",
      origin: "CZ-2D Stage Breakup",
      distance: 6.80,
      initialDistance: 6.80,
      time: 5280,           // 1h 28m
      initialTime: 5280,
      velocity: 7.9,
      altitude: 424.0,
      inclination: 65.40,
      eccentricity: 0.0055,
      semiMajorAxis: 6795.0,
      raan: 165.2,
      argPerigee: 70.0,
      meanAnomaly0: 120.0,
      score: 46,
      risk: "MEDIUM",
      collisionProb: "3.2 × 10⁻⁵",
      regime: "LEO",
      rcs: "0.18 m²",
      hazardLevel: "WATCHLIST",
      detectionNote: "Continuous radar tracking active.",
      avoidanceOptions: [
        {
          name: "Option A: Nominal Altitude Hold",
          deltaV: "+0.25 m/s",
          burnTime: "50m prior to TCA",
          clearanceResult: "13.0 km clearance",
          fuelCost: "0.7 kg propellant",
          status: "Target Protected"
        }
      ]
    },
    {
      id: "DEB-007",
      name: "CZ-4 Fragmentation Shard",
      noradId: 39144,
      type: "Fragmentation Debris",
      origin: "Long March 4 Breakup",
      distance: 1.90,
      initialDistance: 1.90,
      time: 6300,           // 1h 45m
      initialTime: 6300,
      velocity: 11.1,
      altitude: 419.5,
      inclination: 97.40,
      eccentricity: 0.0062,
      semiMajorAxis: 6790.5,
      raan: 125.1,
      argPerigee: 79.5,
      meanAnomaly0: 180.0,
      score: 86,
      risk: "HIGH",
      collisionProb: "4.7 × 10⁻⁴",
      regime: "LEO",
      rcs: "0.15 m²",
      hazardLevel: "CRITICAL CLOSE PASS",
      detectionNote: "Severe predicted miss distance of 1.90 km.",
      avoidanceOptions: [
        {
          name: "Option A: Retrograde Burn",
          deltaV: "-0.84 m/s",
          burnTime: "55m prior to TCA",
          clearanceResult: "16.8 km clearance",
          fuelCost: "2.3 kg propellant",
          status: "Target Protected"
        }
      ]
    },
    {
      id: "DEB-008",
      name: "Iridium-33 Collision Fragment #89",
      noradId: 33852,
      type: "Fragmentation Debris",
      origin: "Iridium-33 Collision",
      distance: 8.70,
      initialDistance: 8.70,
      time: 8100,           // 2h 15m
      initialTime: 8100,
      velocity: 6.4,
      altitude: 410.0,
      inclination: 86.40,
      eccentricity: 0.0049,
      semiMajorAxis: 6781.0,
      raan: 178.2,
      argPerigee: 310.5,
      meanAnomaly0: 210.0,
      score: 38,
      risk: "MEDIUM",
      collisionProb: "8.2 × 10⁻⁶",
      regime: "LEO",
      rcs: "0.05 m²",
      hazardLevel: "MONITOR",
      detectionNote: "Clearance acceptable. Periodic radar ping.",
      avoidanceOptions: [
        {
          name: "Option A: Pre-emptive Trim",
          deltaV: "+0.18 m/s",
          burnTime: "1h prior to TCA",
          clearanceResult: "14.2 km clearance",
          fuelCost: "0.5 kg propellant",
          status: "Target Protected"
        }
      ]
    },
    {
      id: "DEB-009",
      name: "Pegasus HAPS Spent Stage",
      noradId: 23101,
      type: "Spent Rocket Body",
      origin: "Pegasus Air-Launch",
      distance: 9.40,
      initialDistance: 9.40,
      time: 10080,          // 2h 48m
      initialTime: 10080,
      velocity: 5.6,
      altitude: 428.0,
      inclination: 51.90,
      eccentricity: 0.0028,
      semiMajorAxis: 6799.0,
      raan: 110.2,
      argPerigee: 165.0,
      meanAnomaly0: 240.0,
      score: 34,
      risk: "MEDIUM",
      collisionProb: "6.4 × 10⁻⁶",
      regime: "LEO",
      rcs: "1.80 m²",
      hazardLevel: "MONITOR",
      detectionNote: "Near co-planar tracking.",
      avoidanceOptions: [
        {
          name: "Option A: Phasing Adjustment",
          deltaV: "+0.15 m/s",
          burnTime: "1h prior to TCA",
          clearanceResult: "14.0 km clearance",
          fuelCost: "0.4 kg propellant",
          status: "Target Protected"
        }
      ]
    },
    {
      id: "DEB-010",
      name: "Delta-2 Payload Fairing Half",
      noradId: 28485,
      type: "Fairing Debris",
      origin: "Delta II Launch",
      distance: 11.20,
      initialDistance: 11.20,
      time: 12000,          // 3h 20m
      initialTime: 12000,
      velocity: 6.1,
      altitude: 405.0,
      inclination: 51.60,
      eccentricity: 0.0039,
      semiMajorAxis: 6776.0,
      raan: 130.5,
      argPerigee: 215.0,
      meanAnomaly0: 270.0,
      score: 26,
      risk: "LOW",
      collisionProb: "2.1 × 10⁻⁶",
      regime: "LEO",
      rcs: "2.40 m²",
      hazardLevel: "SAFE CLEARANCE",
      detectionNote: "Separation exceeds 10 km.",
      avoidanceOptions: [
        {
          name: "Option A: Passive Monitoring",
          deltaV: "0.0 m/s",
          burnTime: "N/A",
          clearanceResult: "11.2 km clearance",
          fuelCost: "0 kg propellant",
          status: "Safe Clearance"
        }
      ]
    },
    {
      id: "DEB-011",
      name: "H-2A Spent Second Stage",
      noradId: 38766,
      type: "Spent Rocket Body",
      origin: "JAXA H-2A Launch",
      distance: 14.50,
      initialDistance: 14.50,
      time: 14100,          // 3h 55m
      initialTime: 14100,
      velocity: 4.5,
      altitude: 438.0,
      inclination: 31.20,
      eccentricity: 0.0035,
      semiMajorAxis: 6809.0,
      raan: 245.0,
      argPerigee: 55.0,
      meanAnomaly0: 290.0,
      score: 20,
      risk: "LOW",
      collisionProb: "1.2 × 10⁻⁷",
      regime: "LEO",
      rcs: "8.90 m²",
      hazardLevel: "SAFE CLEARANCE",
      detectionNote: "Large inclination difference.",
      avoidanceOptions: [
        {
          name: "Option A: No Maneuver Required",
          deltaV: "0.0 m/s",
          burnTime: "N/A",
          clearanceResult: "14.5 km clearance",
          fuelCost: "0 kg propellant",
          status: "Safe Clearance"
        }
      ]
    },
    {
      id: "DEB-012",
      name: "Atlas-Centaur Thermal Insulation Shard",
      noradId: 21455,
      type: "Insulation Fragment",
      origin: "Atlas V Centaur Upper Stage",
      distance: 16.90,
      initialDistance: 16.90,
      time: 16200,          // 4h 30m
      initialTime: 16200,
      velocity: 3.4,
      altitude: 442.0,
      inclination: 28.50,
      eccentricity: 0.0022,
      semiMajorAxis: 6813.0,
      raan: 80.0,
      argPerigee: 140.0,
      meanAnomaly0: 310.0,
      score: 14,
      risk: "LOW",
      collisionProb: "8.5 × 10⁻⁸",
      regime: "LEO",
      rcs: "0.45 m²",
      hazardLevel: "NOMINAL",
      detectionNote: "Well clear of target safety perimeter.",
      avoidanceOptions: [
        {
          name: "Option A: No Maneuver Required",
          deltaV: "0.0 m/s",
          burnTime: "N/A",
          clearanceResult: "16.9 km clearance",
          fuelCost: "0 kg propellant",
          status: "Safe Clearance"
        }
      ]
    }
  ]
};
