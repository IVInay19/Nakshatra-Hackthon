/**
 * 3D Orbital Radar WebGL Globe Engine
 * Powered by Three.js
 * Specialized for:
 * - Single Targeted Satellite: ISS (Zarya / Destiny) with detailed 3D model
 * - 12 High-Fidelity Tracked Debris Objects with 3D models and high-precision click detection
 * - Visible, smooth real-time orbital motion for ISS and all debris
 * - Highlighting ISS orbit and the selected debris orbit
 * - Secondary Conjunction simulation upon avoidance burn
 */

class OrbitalGlobe {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    if (!this.container) {
      console.error(`Container #${containerId} not found`);
      return;
    }

    // Core Three.js components
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.controls = null;
    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();

    // Scene groups
    this.earthGroup = null;
    this.orbitGroup = null;
    this.satelliteGroup = null;
    this.debrisGroup = null;
    this.conjunctionGroup = null;

    // Simulation State
    this.simTime = 0;              // elapsed simulation seconds
    // Calibration: 1 real second advances 45 simulation seconds at 1.0x speed
    // This allows visible, smooth orbital motion around Earth (~2 minutes for a full 92-minute orbit)
    this.timeScale = 45.0;
    this.speedMultiplier = 1.0;
    this.isPaused = false;
    this.cameraMode = "earth";      // 'earth', 'track_target', 'track_selected', 'polar', 'free'
    this.selectedObjectId = "DEB-001";
    this.targetId = "ISS";

    // Visual layer visibility flags
    this.layers = {
      orbits: true,
      debris: true,
      conjunction: true,
      atmosphere: true
    };

    // Tracking registry: id -> { mesh, hitSphere, data, orbitLine, isTarget, isDebris }
    this.objects3D = new Map();
    this.targetObject = null;
    this.avoidanceBurnActive = false;
    this.thrusterPlume = null;

    // Hover tooltip tracking
    this.hoveredObject = null;
    this.tooltipElement = null;

    // Callbacks
    this.onSelectCallback = null;

    this.init();
  }

  init() {
    const width = this.container.clientWidth || 800;
    const height = this.container.clientHeight || 450;

    // 1. Scene
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x050811);

    // 2. Camera: Positioned closer so Earth is prominently visible and impressive
    this.camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    this.camera.position.set(11.0, 6.8, 12.5);

    // 3. Renderer
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance"
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.2;
    this.container.appendChild(this.renderer.domElement);

    // 4. Orbit Controls
    if (typeof THREE.OrbitControls !== "undefined") {
      this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
      this.controls.enableDamping = true;
      this.controls.dampingFactor = 0.05;
      this.controls.minDistance = 7.2;
      this.controls.maxDistance = 65.0;
      this.controls.rotateSpeed = 0.6;
    }

    // 5. Lighting
    this.setupLighting();

    // 6. Starfield & Deep Space
    this.createStarfield();

    // 7. Earth & Atmosphere
    this.createEarth();

    // 8. Object Groups
    this.orbitGroup = new THREE.Group();
    this.satelliteGroup = new THREE.Group();
    this.debrisGroup = new THREE.Group();
    this.conjunctionGroup = new THREE.Group();

    this.scene.add(this.orbitGroup);
    this.scene.add(this.satelliteGroup);
    this.scene.add(this.debrisGroup);
    this.scene.add(this.conjunctionGroup);

    // 9. Floating 3D Tooltip DOM element
    this.createTooltipDOM();

    // 10. Populate Target (ISS only) and 12 Debris objects
    this.populateCatalog();

    // 11. Conjunction hazard volume around ISS
    this.setupConjunctionVisualizer();

    // 12. Event Listeners
    window.addEventListener("resize", () => this.onWindowResize());
    this.renderer.domElement.addEventListener("click", (e) => this.onCanvasClick(e));
    this.renderer.domElement.addEventListener("mousemove", (e) => this.onCanvasMouseMove(e));
    this.renderer.domElement.addEventListener("mouseleave", () => this.hideTooltip());

    // 13. Select initial debris and draw its orbit
    this.selectObject(this.selectedObjectId);

    // 14. Start animation loop
    this.animate();
  }

  createTooltipDOM() {
    this.tooltipElement = document.createElement("div");
    this.tooltipElement.className = "globe-3d-tooltip";
    this.tooltipElement.style.cssText = `
      position: absolute;
      display: none;
      pointer-events: none;
      background: rgba(8, 17, 30, 0.92);
      border: 1px solid #52e5ff;
      color: #eaf2ff;
      padding: 6px 10px;
      border-radius: 7px;
      font-size: 11px;
      font-family: 'JetBrains Mono', monospace;
      box-shadow: 0 4px 20px rgba(0,0,0,0.6);
      z-index: 20;
      transform: translate(-50%, -130%);
      white-space: nowrap;
    `;
    this.container.appendChild(this.tooltipElement);
  }

  setupLighting() {
    const ambientLight = new THREE.AmbientLight(0x334466, 0.75);
    this.scene.add(ambientLight);

    this.sunPosition = new THREE.Vector3(50, 20, 35);
    const sunLight = new THREE.DirectionalLight(0xfff8ee, 2.4);
    sunLight.position.copy(this.sunPosition);
    this.scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0x3868aa, 0.5);
    rimLight.position.set(-40, -10, -25);
    this.scene.add(rimLight);
  }

  createStarfield() {
    const starCount = 2800;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(starCount * 3);
    const colors = new Float32Array(starCount * 3);

    const colorChoices = [
      new THREE.Color(0xffffff),
      new THREE.Color(0xb5d8ff),
      new THREE.Color(0x8bc4ff),
      new THREE.Color(0xffe8c2)
    ];

    for (let i = 0; i < starCount; i++) {
      const radius = 250 + Math.random() * 200;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = radius * Math.cos(phi);

      const color = colorChoices[Math.floor(Math.random() * colorChoices.length)];
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
    }

    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    const material = new THREE.PointsMaterial({
      size: 1.2,
      vertexColors: true,
      transparent: true,
      opacity: 0.85
    });

    const starfield = new THREE.Points(geometry, material);
    this.scene.add(starfield);
  }

  createEarth() {
    this.earthGroup = new THREE.Group();
    this.scene.add(this.earthGroup);

    const earthRadius = OrbitMath.EARTH_RADIUS_KM * OrbitMath.WORLD_SCALE; // 6.371 units
    const sphereGeo = new THREE.SphereGeometry(earthRadius, 64, 64);

    const textureLoader = new THREE.TextureLoader();

    // Embedded NASA Blue Marble High-Res Textures (guaranteed 100% CORS-safe in file:// and http://)
    const dayUrl = window.EARTH_TEXTURE_DAY || "assets/earth_day.jpg";
    const nightUrl = window.EARTH_TEXTURE_NIGHT || "assets/earth_night.jpg";
    const cloudsUrl = window.EARTH_TEXTURE_CLOUDS || "assets/earth_clouds.png";

    const earthDayTex = textureLoader.load(dayUrl);
    earthDayTex.generateMipmaps = true;
    earthDayTex.minFilter = THREE.LinearMipmapLinearFilter;
    earthDayTex.magFilter = THREE.LinearFilter;

    const earthNightTex = textureLoader.load(nightUrl);
    earthNightTex.generateMipmaps = true;
    earthNightTex.minFilter = THREE.LinearMipmapLinearFilter;
    earthNightTex.magFilter = THREE.LinearFilter;

    const cloudsTex = textureLoader.load(cloudsUrl);
    cloudsTex.generateMipmaps = true;

    // Custom Photorealistic Earth Shader: Day/Night Sun Terminator & Ocean Specular Glint
    const earthMat = new THREE.ShaderMaterial({
      uniforms: {
        dayTexture: { value: earthDayTex },
        nightTexture: { value: earthNightTex },
        sunPosition: { value: this.sunPosition || new THREE.Vector3(50, 20, 35) }
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vWorldNormal;
        varying vec3 vWorldPosition;

        void main() {
          vUv = uv;
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vWorldPosition = worldPos.xyz;
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: `
        uniform sampler2D dayTexture;
        uniform sampler2D nightTexture;
        uniform vec3 sunPosition;

        varying vec2 vUv;
        varying vec3 vWorldNormal;
        varying vec3 vWorldPosition;

        void main() {
          vec3 normal = normalize(vWorldNormal);
          vec3 sunDir = normalize(sunPosition - vWorldPosition);
          vec3 viewDir = normalize(cameraPosition - vWorldPosition);

          // Solar incidence angle
          float sunDot = dot(normal, sunDir);

          // Realistic smooth sunset/sunrise terminator curve
          float dayFactor = smoothstep(-0.16, 0.22, sunDot);

          vec4 dayColor = texture2D(dayTexture, vUv);
          vec4 nightColor = texture2D(nightTexture, vUv);

          // Ocean mask detection from Blue Marble (oceans have low red, high blue)
          float oceanMask = clamp((dayColor.b - dayColor.r * 1.02) * 2.6, 0.0, 1.0);

          // Physical specular glint on water when reflecting the sun
          vec3 halfDir = normalize(sunDir + viewDir);
          float specAngle = max(dot(normal, halfDir), 0.0);
          float specular = pow(specAngle, 28.0) * oceanMask * max(0.0, sunDot);

          // Warm golden twilight along sunrise / sunset terminator
          float twilight = clamp(1.0 - abs(sunDot * 3.5), 0.0, 1.0) * (1.0 - dayFactor);
          vec3 twilightColor = vec3(1.0, 0.55, 0.25) * twilight * 0.35;

          // Day surface with sunlight illumination + ocean specular highlight
          vec3 dayLight = dayColor.rgb * (0.2 + 0.92 * max(0.0, sunDot)) + vec3(1.0, 0.96, 0.88) * specular * 0.85;

          // Night city lights on dark hemisphere
          vec3 nightLights = nightColor.rgb * 1.9 + dayColor.rgb * 0.05;

          vec3 surfaceColor = mix(nightLights, dayLight, dayFactor) + twilightColor;

          gl_FragColor = vec4(surfaceColor, 1.0);
        }
      `
    });

    this.earthMaterial = earthMat;
    this.earthMesh = new THREE.Mesh(sphereGeo, earthMat);
    this.earthGroup.add(this.earthMesh);

    // Dynamic Clouds Mesh (hovering 48 km above Earth surface)
    const cloudsGeo = new THREE.SphereGeometry(earthRadius + 0.048, 64, 64);
    const cloudsMat = new THREE.MeshPhongMaterial({
      map: cloudsTex,
      transparent: true,
      opacity: 0.42,
      blending: THREE.NormalBlending,
      depthWrite: false
    });
    this.cloudsMesh = new THREE.Mesh(cloudsGeo, cloudsMat);
    this.earthGroup.add(this.cloudsMesh);

    // Atmospheric Rayleigh Scattering Halo
    const atmosphereGeo = new THREE.SphereGeometry(earthRadius + 0.22, 64, 64);
    const atmosphereMat = new THREE.ShaderMaterial({
      vertexShader: `
        varying vec3 vNormal;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vNormal;
        void main() {
          float intensity = pow(0.65 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.6);
          gl_FragColor = vec4(0.28, 0.78, 1.0, 1.0) * intensity * 1.25;
        }
      `,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false
    });
    this.atmosphereMesh = new THREE.Mesh(atmosphereGeo, atmosphereMat);
    this.earthGroup.add(this.atmosphereMesh);
  }

  populateCatalog() {
    // 1. Add Single Target Spacecraft: ISS only!
    this.addTargetSpacecraft(SSA_CATALOG.target);

    // 2. Add exactly the 12 Tracked Debris Objects
    SSA_CATALOG.debrisWatchlist.forEach(deb => this.addDebris(deb));
  }

  addTargetSpacecraft(data) {
    const issModel = this.createISS3DModel();
    issModel.userData = { id: data.code, fullData: data, isTarget: true };

    // Invisible hit-sphere for effortless click detection in 3D
    const hitGeo = new THREE.SphereGeometry(0.85, 8, 8);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    const hitSphere = new THREE.Mesh(hitGeo, hitMat);
    hitSphere.userData = { id: data.code, fullData: data, isTarget: true };
    issModel.add(hitSphere);

    // ISS Orbit Trajectory (Always visible in glowing cyan)
    const orbitLine = this.createOrbitTrajectory(data, 0x52e5ff, 2.5, 0.85);

    this.satelliteGroup.add(issModel);
    this.objects3D.set(data.code, {
      mesh: issModel,
      hitSphere: hitSphere,
      data: data,
      orbitLine: orbitLine,
      isTarget: true
    });
    this.targetObject = this.objects3D.get(data.code);
  }

  addDebris(data) {
    const risk = data.risk || "LOW";
    const colorHex = risk === "HIGH" ? 0xff4d6d : risk === "MEDIUM" ? 0xffc65a : 0x49e0a0;

    const debrisMesh = this.createDebris3DModel(risk);
    debrisMesh.userData = { id: data.id, fullData: data, isDebris: true };

    // Invisible enlarged hit-sphere (radius 0.65) for easy, reliable 3D clicking
    const hitGeo = new THREE.SphereGeometry(0.65, 8, 8);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    const hitSphere = new THREE.Mesh(hitGeo, hitMat);
    hitSphere.userData = { id: data.id, fullData: data, isDebris: true };
    debrisMesh.add(hitSphere);

    // Create orbit trajectory line (only selected debris orbit is brightly shown)
    const orbitLine = this.createOrbitTrajectory(data, colorHex, risk === "HIGH" ? 2.0 : 1.2, 0.0);

    this.debrisGroup.add(debrisMesh);
    this.objects3D.set(data.id, {
      mesh: debrisMesh,
      hitSphere: hitSphere,
      data: data,
      orbitLine: orbitLine,
      isDebris: true
    });
  }

  createISS3DModel() {
    const issGroup = new THREE.Group();

    const moduleMat = new THREE.MeshStandardMaterial({
      color: 0xd9e5ee,
      metalness: 0.85,
      roughness: 0.25
    });

    const foilMat = new THREE.MeshStandardMaterial({
      color: 0xdeb841,
      metalness: 0.9,
      roughness: 0.35
    });

    const solarMat = new THREE.MeshStandardMaterial({
      color: 0x184d94,
      emissive: 0x0c2d5e,
      metalness: 0.5,
      roughness: 0.2,
      side: THREE.DoubleSide
    });

    // Integrated Truss Structure
    const trussGeo = new THREE.BoxGeometry(1.6, 0.06, 0.06);
    const trussMesh = new THREE.Mesh(trussGeo, moduleMat);
    issGroup.add(trussMesh);

    // Cylindrical pressurized modules
    const zaryaGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.55, 12);
    const zaryaMesh = new THREE.Mesh(zaryaGeo, foilMat);
    zaryaMesh.rotation.x = Math.PI / 2;
    issGroup.add(zaryaMesh);

    const destinyGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.42, 12);
    const destinyMesh = new THREE.Mesh(destinyGeo, moduleMat);
    destinyMesh.rotation.x = Math.PI / 2;
    destinyMesh.position.z = 0.35;
    issGroup.add(destinyMesh);

    // 8 Solar Array Wings
    const solarWingGeo = new THREE.PlaneGeometry(0.28, 0.65);
    const offsetsX = [-0.72, -0.48, 0.48, 0.72];
    issGroup.solarArrays = [];

    offsetsX.forEach(ox => {
      const wingTop = new THREE.Mesh(solarWingGeo, solarMat);
      wingTop.position.set(ox, 0.38, 0);
      wingTop.rotation.y = 0.15;
      issGroup.add(wingTop);
      issGroup.solarArrays.push(wingTop);

      const wingBot = new THREE.Mesh(solarWingGeo, solarMat);
      wingBot.position.set(ox, -0.38, 0);
      wingBot.rotation.y = 0.15;
      issGroup.add(wingBot);
      issGroup.solarArrays.push(wingBot);
    });

    // Radiators
    const radiatorGeo = new THREE.BoxGeometry(0.1, 0.26, 0.02);
    const radMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 });
    const rad1 = new THREE.Mesh(radiatorGeo, radMat);
    rad1.position.set(-0.2, 0.14, 0);
    issGroup.add(rad1);
    const rad2 = new THREE.Mesh(radiatorGeo, radMat);
    rad2.position.set(0.2, 0.14, 0);
    issGroup.add(rad2);

    // Strobe / Beacon Light
    const beaconGeo = new THREE.SphereGeometry(0.04, 8, 8);
    const beaconMat = new THREE.MeshBasicMaterial({ color: 0x52e5ff });
    const beacon = new THREE.Mesh(beaconGeo, beaconMat);
    beacon.position.set(0, 0, 0.58);
    issGroup.add(beacon);
    issGroup.beacon = beacon;

    // Thruster Plume
    const plumeGeo = new THREE.ConeGeometry(0.12, 0.45, 8);
    const plumeMat = new THREE.MeshBasicMaterial({
      color: 0x33b8ff,
      transparent: true,
      opacity: 0.0
    });
    const plume = new THREE.Mesh(plumeGeo, plumeMat);
    plume.rotation.x = Math.PI;
    plume.position.set(0, 0, -0.45);
    issGroup.add(plume);
    this.thrusterPlume = plume;

    issGroup.scale.set(0.75, 0.75, 0.75);
    return issGroup;
  }

  createDebris3DModel(risk = "LOW") {
    const group = new THREE.Group();

    // Irregular jagged fragment geometry
    const geo = new THREE.DodecahedronGeometry(0.16, 0);
    const posAttr = geo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      posAttr.setXYZ(
        i,
        posAttr.getX(i) * (0.75 + Math.random() * 0.5),
        posAttr.getY(i) * (0.75 + Math.random() * 0.5),
        posAttr.getZ(i) * (0.75 + Math.random() * 0.5)
      );
    }
    geo.computeVertexNormals();

    const color = risk === "HIGH" ? 0xff4d6d : risk === "MEDIUM" ? 0xffc65a : 0x49e0a0;
    const emissive = risk === "HIGH" ? 0x881228 : risk === "MEDIUM" ? 0x553000 : 0x0e2e1a;

    const mat = new THREE.MeshStandardMaterial({
      color: color,
      emissive: emissive,
      metalness: 0.85,
      roughness: 0.3,
      flatShading: true
    });

    const mesh = new THREE.Mesh(geo, mat);
    group.add(mesh);

    // Glowing target marker ring around debris
    const ringGeo = new THREE.RingGeometry(0.22, 0.27, 16);
    const ringMat = new THREE.MeshBasicMaterial({
      color: color,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: risk === "HIGH" ? 0.9 : 0.45
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.name = "halo";
    group.add(ring);

    group.rotationSpeed = {
      x: (Math.random() - 0.5) * 0.06,
      y: (Math.random() - 0.5) * 0.06,
      z: (Math.random() - 0.5) * 0.06
    };

    return group;
  }

  createOrbitTrajectory(elem, colorHex = 0x52e5ff, lineWidth = 1.5, opacity = 0.5) {
    const points = OrbitMath.generateOrbitPath(elem, 120);
    const vectors = points.map(p => new THREE.Vector3(p.x, p.y, p.z));

    const geometry = new THREE.BufferGeometry().setFromPoints(vectors);
    const material = new THREE.LineBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: opacity,
      linewidth: lineWidth
    });

    const line = new THREE.LineLoop(geometry, material);
    this.orbitGroup.add(line);
    return line;
  }

  setupConjunctionVisualizer() {
    // Caution sphere (magnified for clear visual indication: 0.65 units)
    const cautionGeo = new THREE.SphereGeometry(0.65, 24, 24);
    const cautionMat = new THREE.MeshBasicMaterial({
      color: 0xffa500,
      wireframe: true,
      transparent: true,
      opacity: 0.18
    });
    this.cautionSphere = new THREE.Mesh(cautionGeo, cautionMat);
    this.conjunctionGroup.add(this.cautionSphere);

    // Critical warning sphere
    const warningGeo = new THREE.SphereGeometry(0.35, 24, 24);
    const warningMat = new THREE.MeshBasicMaterial({
      color: 0xff3b5c,
      wireframe: true,
      transparent: true,
      opacity: 0.4
    });
    this.warningSphere = new THREE.Mesh(warningGeo, warningMat);
    this.conjunctionGroup.add(this.warningSphere);

    // Conjunction Approach Vector line (draws dynamic line between ISS and active conjunction target)
    const lineGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0, 0)
    ]);
    const lineMat = new THREE.LineDashedMaterial({
      color: 0xff3b5c,
      dashSize: 0.2,
      gapSize: 0.1,
      linewidth: 2.5,
      transparent: true,
      opacity: 0.95
    });
    this.conjunctionVectorLine = new THREE.Line(lineGeo, lineMat);
    this.conjunctionGroup.add(this.conjunctionVectorLine);
  }

  /**
   * Execute Avoidance Maneuver: Burns thrusters, raises ISS altitude,
   * safely averts the collision, and secures the target asset.
   */
  executeAvoidanceManeuver(onComplete) {
    if (this.avoidanceBurnActive) return;
    this.avoidanceBurnActive = true;

    // Update ISS trajectory parameters: raise altitude and semi-major axis by +12.5 km
    const targetData = SSA_CATALOG.target;
    targetData.altitude += 12.5;
    targetData.perigee += 12.0;
    targetData.apogee += 13.0;
    targetData.semiMajorAxis += 12.5;
    targetData.status = "TARGET PROTECTED · CONJUNCTION AVERTED";

    // Update ISS 3D orbit line to safe nominal green
    if (this.targetObject && this.targetObject.orbitLine) {
      this.orbitGroup.remove(this.targetObject.orbitLine);
      this.targetObject.orbitLine = this.createOrbitTrajectory(targetData, 0x49e0a0, 3.0, 0.95);
    }

    // Animation completion callback
    setTimeout(() => {
      this.avoidanceBurnActive = false;
      if (this.thrusterPlume) this.thrusterPlume.material.opacity = 0;
      if (onComplete) onComplete();
    }, 3800);
  }

  /**
   * Reset detection system, ephemeris, and orbital time
   */
  resetSimulation() {
    this.simTime = 0;
    this.avoidanceBurnActive = false;
    if (this.thrusterPlume) this.thrusterPlume.material.opacity = 0;

    // Restore baseline target data
    const targetData = SSA_CATALOG.target;
    targetData.altitude = targetData.initialAltitude || 418.5;
    targetData.status = "NOMINAL · MONITORED";

    if (this.targetObject && this.targetObject.orbitLine) {
      this.orbitGroup.remove(this.targetObject.orbitLine);
      this.targetObject.orbitLine = this.createOrbitTrajectory(targetData, 0x52e5ff, 2.5, 0.85);
    }

    // Restore baseline debris distances and times
    SSA_CATALOG.debrisWatchlist.forEach(deb => {
      deb.distance = deb.initialDistance;
      deb.time = deb.initialTime;
      if (deb.id === "DEB-001") {
        deb.score = 82;
        deb.risk = "HIGH";
      }
    });

    this.selectObject(this.selectedObjectId);
  }

  /**
   * Main Physics & Animation Step
   */
  animate() {
    requestAnimationFrame(() => this.animate());

    const frameDelta = 0.016; // 60fps frame delta
    if (!this.isPaused) {
      // Dynamic orbital propagation:
      // advances simulation seconds visibly so spacecraft and debris move smoothly along orbits
      this.simTime += frameDelta * this.timeScale * this.speedMultiplier;
    }

    // Rotate Earth and Clouds
    if (this.earthMesh) this.earthMesh.rotation.y += 0.00035;
    if (this.cloudsMesh) this.cloudsMesh.rotation.y += 0.00048;

    // Sync Earth shader sun vector
    if (this.earthMaterial && this.earthMaterial.uniforms && this.sunPosition) {
      this.earthMaterial.uniforms.sunPosition.value.copy(this.sunPosition);
    }

    let targetPos = new THREE.Vector3();
    let selectedPos = new THREE.Vector3();

    // Propagate ISS and all 12 Debris objects in real time
    this.objects3D.forEach((entry, id) => {
      const state = OrbitMath.propagateKepler(entry.data, this.simTime);
      const scenePos = OrbitMath.eciToScene(state.position);

      entry.mesh.position.set(scenePos.x, scenePos.y, scenePos.z);

      // Rotate debris tumbling in space
      if (entry.isDebris && entry.mesh.rotationSpeed) {
        entry.mesh.rotation.x += entry.mesh.rotationSpeed.x;
        entry.mesh.rotation.y += entry.mesh.rotationSpeed.y;
        entry.mesh.rotation.z += entry.mesh.rotationSpeed.z;

        // Keep halo facing camera
        const halo = entry.mesh.getObjectByName("halo");
        if (halo) {
          halo.quaternion.copy(this.camera.quaternion);
        }
      }

      // Track target (ISS) position
      if (entry.isTarget) {
        targetPos.copy(entry.mesh.position);

        // Orient ISS along forward velocity vector
        const nextState = OrbitMath.propagateKepler(entry.data, this.simTime + 10);
        const nextPos = OrbitMath.eciToScene(nextState.position);
        entry.mesh.lookAt(nextPos.x, nextPos.y, nextPos.z);

        // Animate beacon strobe
        if (entry.mesh.beacon) {
          entry.mesh.beacon.material.opacity = 0.5 + 0.5 * Math.sin(this.simTime * 0.15);
        }
      }

      // Track selected object position
      if (id === this.selectedObjectId) {
        selectedPos.copy(entry.mesh.position);
      }
    });

    // Update Conjunction Hazard Volume & Vector Line
    if (this.targetObject && this.layers.conjunction) {
      this.conjunctionGroup.visible = true;
      this.cautionSphere.position.copy(targetPos);
      this.warningSphere.position.copy(targetPos);

      // Pulse warning sphere
      const pulse = 1.0 + 0.08 * Math.sin(this.simTime * 0.12);
      this.warningSphere.scale.set(pulse, pulse, pulse);

      // Connect dynamic approach line between ISS and selected debris
      const linePositions = new Float32Array([
        targetPos.x, targetPos.y, targetPos.z,
        selectedPos.x, selectedPos.y, selectedPos.z
      ]);
      this.conjunctionVectorLine.geometry.setAttribute(
        "position",
        new THREE.BufferAttribute(linePositions, 3)
      );
      this.conjunctionVectorLine.geometry.attributes.position.needsUpdate = true;
      this.conjunctionVectorLine.computeLineDistances();
    } else {
      this.conjunctionGroup.visible = false;
    }

    // Animate Avoidance Burn Thruster Plume
    if (this.avoidanceBurnActive && this.thrusterPlume) {
      const flicker = 0.75 + 0.25 * Math.sin(this.simTime * 0.8);
      this.thrusterPlume.material.opacity = flicker;
      const s = 1.0 + 0.3 * Math.cos(this.simTime * 0.5);
      this.thrusterPlume.scale.set(s, 1 + s * 0.6, s);
    }

    // Camera Tracking
    this.updateCameraTracking(targetPos, selectedPos);

    // Controls update
    if (this.controls) {
      this.controls.update();
    }

    // Render
    this.renderer.render(this.scene, this.camera);
  }

  updateCameraTracking(targetPos, selectedPos) {
    if (!this.controls) return;

    if (this.cameraMode === "track_target" && targetPos.length() > 0) {
      this.controls.target.lerp(targetPos, 0.05);
    } else if (this.cameraMode === "track_selected" && selectedPos.length() > 0) {
      this.controls.target.lerp(selectedPos, 0.05);
    } else if (this.cameraMode === "earth") {
      this.controls.target.lerp(new THREE.Vector3(0, 0, 0), 0.05);
    } else if (this.cameraMode === "polar") {
      this.controls.target.lerp(new THREE.Vector3(0, 0, 0), 0.05);
      this.camera.position.lerp(new THREE.Vector3(0, 28, 0.1), 0.03);
    }
  }

  setCameraMode(mode) {
    this.cameraMode = mode;
    if (mode === "earth") {
      this.controls.target.set(0, 0, 0);
      this.camera.position.set(11.0, 6.8, 12.5);
    } else if (mode === "polar") {
      this.controls.target.set(0, 0, 0);
      this.camera.position.set(0, 30, 0.1);
    } else if (mode === "track_target" && this.targetObject) {
      const p = this.targetObject.mesh.position;
      this.controls.target.copy(p);
      this.camera.position.set(p.x + 2.5, p.y + 1.8, p.z + 3.0);
    } else if (mode === "track_selected") {
      const sel = this.objects3D.get(this.selectedObjectId);
      if (sel) {
        const p = sel.mesh.position;
        this.controls.target.copy(p);
        this.camera.position.set(p.x + 2.2, p.y + 1.5, p.z + 2.8);
      }
    }
  }

  /**
   * Select a space object:
   * - Shows ISS orbit and selected debris orbit
   * - Hides other debris orbits to keep view clear
   * - Enlarges halo and highlights target
   */
  selectObject(id) {
    this.selectedObjectId = id;
    const entry = this.objects3D.get(id);
    if (!entry) return;

    this.objects3D.forEach((item, itemId) => {
      // Highlight halo of selected object
      const halo = item.mesh.getObjectByName("halo");
      if (halo) {
        if (itemId === id) {
          halo.scale.set(1.8, 1.8, 1.0);
          halo.material.opacity = 1.0;
        } else {
          halo.scale.set(1.0, 1.0, 1.0);
          halo.material.opacity = item.data.risk === "HIGH" ? 0.7 : 0.3;
        }
      }

      // Orbits:
      // ISS orbit is always visible in cyan.
      // Selected debris orbit is brightly visible.
      // Other debris orbits are hidden so user clearly sees the ISS orbit and clicked debris orbit!
      if (item.orbitLine) {
        if (item.isTarget) {
          item.orbitLine.visible = true;
          item.orbitLine.material.opacity = 0.85;
          item.orbitLine.material.linewidth = 2.5;
        } else if (itemId === id) {
          item.orbitLine.visible = true;
          item.orbitLine.material.opacity = 0.95;
          item.orbitLine.material.linewidth = 2.2;
        } else {
          item.orbitLine.visible = false;
        }
      }
    });

    if (this.cameraMode === "track_selected") {
      this.setCameraMode("track_selected");
    }

    if (this.onSelectCallback) {
      this.onSelectCallback(entry.data);
    }
  }

  toggleLayer(layerName, visible) {
    if (this.layers.hasOwnProperty(layerName)) {
      this.layers[layerName] = visible;
      if (layerName === "orbits") this.orbitGroup.visible = visible;
      if (layerName === "debris") this.debrisGroup.visible = visible;
      if (layerName === "conjunction") this.conjunctionGroup.visible = visible;
      if (layerName === "atmosphere") this.atmosphereMesh.visible = visible;
    }
  }

  /**
   * Raycasting on Canvas Click (Effortless click detection using enlarged hit-spheres)
   */
  onCanvasClick(event) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.mouse, this.camera);

    const interactiveObjects = [];
    this.objects3D.forEach(entry => {
      if (entry.hitSphere) {
        entry.hitSphere.userDataRef = entry;
        interactiveObjects.push(entry.hitSphere);
      }
    });

    const intersects = this.raycaster.intersectObjects(interactiveObjects, false);
    if (intersects.length > 0) {
      const hit = intersects[0].object.userDataRef;
      if (hit && hit.data) {
        const id = hit.data.id || hit.data.code;
        this.selectObject(id);
      }
    }
  }

  /**
   * Cursor hover detection and 3D tooltip display
   */
  onCanvasMouseMove(event) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.mouse, this.camera);

    const interactiveObjects = [];
    this.objects3D.forEach(entry => {
      if (entry.hitSphere) {
        entry.hitSphere.userDataRef = entry;
        interactiveObjects.push(entry.hitSphere);
      }
    });

    const intersects = this.raycaster.intersectObjects(interactiveObjects, false);
    if (intersects.length > 0) {
      const hit = intersects[0].object.userDataRef;
      this.renderer.domElement.style.cursor = "pointer";
      if (hit && hit.data) {
        this.showTooltip(event.clientX - rect.left, event.clientY - rect.top, hit.data);
      }
    } else {
      this.renderer.domElement.style.cursor = "default";
      this.hideTooltip();
    }
  }

  showTooltip(x, y, data) {
    if (!this.tooltipElement) return;
    const isTarget = data.code === "ISS" || data.id === "ISS";
    const label = isTarget ? "✦ ISS (PRIMARY TARGET)" : `⚠ ${data.id} (${data.risk} RISK)`;
    const distText = data.distance ? ` · Dist: ${data.distance.toFixed(2)} km` : " · LEO 418 km";

    this.tooltipElement.innerHTML = `<strong>${label}</strong><br/><span style="color:#8ea1bc;font-size:10px">${data.name || data.type}${distText}</span>`;
    this.tooltipElement.style.left = `${x}px`;
    this.tooltipElement.style.top = `${y}px`;
    this.tooltipElement.style.display = "block";
  }

  hideTooltip() {
    if (this.tooltipElement) {
      this.tooltipElement.style.display = "none";
    }
  }

  onWindowResize() {
    if (!this.container || !this.renderer || !this.camera) return;
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }
}
