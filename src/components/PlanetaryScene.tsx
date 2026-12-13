import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { computeMoonOrbitPath, MoonEphemeris } from '../astronomy/moonModel';
import { PlanetTextureSet } from '../textures/planetTextures';

export interface SceneVisualOptions {
  trueScale: boolean;
  showSightCone: boolean;
  showLatitudeRing: boolean;
  showOrbitPath: boolean;
  showNorthArrows: boolean;
  showHorizonPlane: boolean;
}

interface PlanetarySceneProps {
  ephemeris: MoonEphemeris;
  textures: PlanetTextureSet;
  options: SceneVisualOptions;
  cameraFocusTrigger: number;
  cameraFocusMode: 'system' | 'earth' | 'moon';
  onPickLocation: (lat: number, lon: number) => void;
}

const EARTH_DAY_NIGHT_VERT = `
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;
  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const EARTH_DAY_NIGHT_FRAG = `
  uniform sampler2D uDayMap;
  uniform sampler2D uNightMap;
  uniform sampler2D uSpecMap;
  uniform vec3 uSunDir;
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 L = normalize(uSunDir);
    vec3 V = normalize(cameraPosition - vWorldPos);

    float ndotl = dot(N, L);
    float dayFactor = smoothstep(-0.14, 0.18, ndotl);
    float sunDiffuse = max(ndotl, 0.0);

    vec3 dayTex = texture2D(uDayMap, vUv).rgb;
    vec3 nightTex = texture2D(uNightMap, vUv).rgb;
    float specMask = texture2D(uSpecMap, vUv).r;

    // Ocean sun specular glint
    vec3 H = normalize(L + V);
    float spec = pow(max(dot(N, H), 0.0), 42.0) * specMask * 0.45 * smoothstep(0.0, 0.2, ndotl);

    // Subtle deep-space ambient so night continents remain faintly discernible
    vec3 ambientNight = dayTex * vec3(0.055, 0.075, 0.125);
    vec3 litDay = dayTex * (0.12 + 1.05 * sunDiffuse) + vec3(0.85, 0.92, 1.0) * spec;

    // City lights appear only on night hemisphere
    float nightMask = smoothstep(0.08, -0.22, ndotl);
    vec3 nightLights = nightTex * nightMask * 1.35;

    // Warm golden-amber twilight band along terminator
    float terminator = exp(-pow(ndotl * 7.5, 2.0));
    vec3 twilightTint = vec3(0.95, 0.48, 0.22) * terminator * 0.09;

    vec3 color = mix(ambientNight + nightLights, litDay, dayFactor) + twilightTint;

    // Subtle atmospheric Rayleigh rim on sunlit edge
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.4);
    color += vec3(0.28, 0.58, 1.0) * fresnel * (0.2 + 0.55 * smoothstep(-0.2, 0.5, ndotl));

    gl_FragColor = vec4(color, 1.0);
  }
`;

const ATMOSPHERE_VERT = `
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;
  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const ATMOSPHERE_FRAG = `
  uniform vec3 uSunDir;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;
  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float rim = pow(1.0 - max(dot(N, V), 0.0), 4.0);
    float sunSide = smoothstep(-0.35, 0.65, dot(N, normalize(uSunDir)));
    float alpha = rim * (0.22 + 0.52 * sunSide);
    gl_FragColor = vec4(0.32, 0.64, 1.0, alpha * 0.72);
  }
`;

function createStarfield(): THREE.Group {
  const group = new THREE.Group();

  // Crisp background stars
  const count = 3400;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);

  let seed = 918273;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < count; i++) {
    const u = rand() * 2 - 1;
    const phi = rand() * Math.PI * 2;
    const r = 240 + rand() * 140;
    const sinTheta = Math.sqrt(Math.max(0, 1 - u * u));

    // Bias ~30% of stars slightly toward an inclined galactic band
    let x = r * sinTheta * Math.cos(phi);
    let y = r * u;
    let z = r * sinTheta * Math.sin(phi);
    if (i < count * 0.32) {
      const bandU = (rand() - 0.5) * 0.26;
      const bandSin = Math.sqrt(Math.max(0, 1 - bandU * bandU));
      const bx = r * bandSin * Math.cos(phi);
      const by = r * bandU;
      const bz = r * bandSin * Math.sin(phi);
      // Tilt galactic band ~60°
      const cosT = Math.cos(1.05);
      const sinT = Math.sin(1.05);
      x = bx;
      y = by * cosT - bz * sinT;
      z = by * sinT + bz * cosT;
    }

    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;

    const tint = rand();
    const bright = 0.55 + rand() * 0.45;
    if (tint < 0.18) {
      colors[i * 3] = 0.72 * bright;
      colors[i * 3 + 1] = 0.84 * bright;
      colors[i * 3 + 2] = 1.0 * bright;
    } else if (tint < 0.32) {
      colors[i * 3] = 1.0 * bright;
      colors[i * 3 + 1] = 0.86 * bright;
      colors[i * 3 + 2] = 0.68 * bright;
    } else {
      colors[i * 3] = 0.94 * bright;
      colors[i * 3 + 1] = 0.96 * bright;
      colors[i * 3 + 2] = 1.0 * bright;
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.PointsMaterial({
    size: 1.05,
    sizeAttenuation: false,
    vertexColors: true,
    transparent: true,
    opacity: 0.92,
  });

  group.add(new THREE.Points(geo, mat));
  return group;
}

function createTextSprite(text: string, color = '#ffe599'): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.font = '600 34px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.85)';
  ctx.shadowBlur = 10;
  ctx.fillStyle = color;
  ctx.fillText(text, 128, 48);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.2, 0.82, 1);
  return sprite;
}

export const PlanetaryScene: React.FC<PlanetarySceneProps> = ({
  ephemeris,
  textures,
  options,
  cameraFocusTrigger,
  cameraFocusMode,
  onPickLocation,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const latestEphemerisRef = useRef(ephemeris);
  const latestOptionsRef = useRef(options);
  const onPickLocationRef = useRef(onPickLocation);
  latestEphemerisRef.current = ephemeris;
  latestOptionsRef.current = options;
  onPickLocationRef.current = onPickLocation;

  const sceneObjectsRef = useRef<{
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    earthGroup: THREE.Group;
    earthMesh: THREE.Mesh;
    earthShader: THREE.ShaderMaterial;
    cloudsMesh: THREE.Mesh;
    latRingMesh: THREE.Mesh;
    equatorMesh: THREE.Mesh;
    earthNorthArrow: THREE.ArrowHelper;
    observerGroup: THREE.Group;
    horizonDisc: THREE.Mesh;
    horizonRing: THREE.LineLoop;
    youSprite: THREE.Sprite;
    moonGroup: THREE.Group;
    moonMesh: THREE.Mesh;
    moonNorthArrow: THREE.ArrowHelper;
    moonNorthSprite: THREE.Sprite;
    sunLight: THREE.DirectionalLight;
    earthshineLight: THREE.DirectionalLight;
    sightCone: THREE.Mesh;
    sightLine: THREE.Line;
    orbitLine: THREE.Line;
    sunBeacon: THREE.Group;
    lastOrbitKey: string;
  } | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#040713');

    const camera = new THREE.PerspectiveCamera(
      42,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.05,
      900
    );
    camera.position.set(8.5, 6.2, 19.5);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.0;
    controls.maxDistance = 190;

    // Starfield backdrop
    scene.add(createStarfield());

    // Lights
    const sunLight = new THREE.DirectionalLight('#fff8ec', 2.8);
    scene.add(sunLight);

    const earthshineLight = new THREE.DirectionalLight('#8bb8ff', 0.16);
    scene.add(earthshineLight);

    const softFill = new THREE.AmbientLight('#1f2c4a', 0.25);
    scene.add(softFill);

    // Earth Group (rotated by earthQuaternion)
    const earthGroup = new THREE.Group();
    scene.add(earthGroup);

    const sphereGeo = new THREE.SphereGeometry(1, 72, 48);
    const earthShader = new THREE.ShaderMaterial({
      uniforms: {
        uDayMap: { value: textures.earthDay },
        uNightMap: { value: textures.earthNight },
        uSpecMap: { value: textures.earthSpecular },
        uSunDir: { value: new THREE.Vector3(1, 0, 0) },
      },
      vertexShader: EARTH_DAY_NIGHT_VERT,
      fragmentShader: EARTH_DAY_NIGHT_FRAG,
    });
    const earthMesh = new THREE.Mesh(sphereGeo, earthShader);
    earthGroup.add(earthMesh);

    const cloudsMat = new THREE.MeshLambertMaterial({
      map: textures.earthClouds,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    const cloudsMesh = new THREE.Mesh(new THREE.SphereGeometry(1.012, 48, 32), cloudsMat);
    earthGroup.add(cloudsMesh);

    const atmoMat = new THREE.ShaderMaterial({
      uniforms: { uSunDir: { value: new THREE.Vector3(1, 0, 0) } },
      vertexShader: ATMOSPHERE_VERT,
      fragmentShader: ATMOSPHERE_FRAG,
      transparent: true,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      depthWrite: false,
    });
    const atmoMesh = new THREE.Mesh(new THREE.SphereGeometry(1.065, 48, 32), atmoMat);
    earthGroup.add(atmoMesh);

    // Equator reference line
    const eqGeo = new THREE.TorusGeometry(1.006, 0.004, 8, 96);
    eqGeo.rotateX(Math.PI / 2);
    const eqMat = new THREE.MeshBasicMaterial({
      color: '#64a2ff',
      transparent: true,
      opacity: 0.22,
    });
    const equatorMesh = new THREE.Mesh(eqGeo, eqMat);
    earthGroup.add(equatorMesh);

    // Glowing latitude ring (like the white glowing latitude band in the reference image)
    const latRingGeo = new THREE.TorusGeometry(1, 0.013, 12, 120);
    latRingGeo.rotateX(Math.PI / 2);
    const latRingMat = new THREE.MeshBasicMaterial({
      color: '#e6f4ff',
      transparent: true,
      opacity: 0.88,
    });
    const latRingMesh = new THREE.Mesh(latRingGeo, latRingMat);
    earthGroup.add(latRingMesh);

    // Earth North Pole Arrow
    const earthNorthArrow = new THREE.ArrowHelper(
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(0, 1.0, 0),
      0.55,
      '#60a5fa',
      0.16,
      0.09
    );
    earthGroup.add(earthNorthArrow);

    // Observer marker group (positioned in world space at observer's 3D spot on Earth)
    const observerGroup = new THREE.Group();
    scene.add(observerGroup);

    const pinMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 16, 16),
      new THREE.MeshBasicMaterial({ color: '#ffdf6b' })
    );
    observerGroup.add(pinMesh);

    const pulseRingGeo = new THREE.RingGeometry(0.075, 0.115, 32);
    pulseRingGeo.rotateX(-Math.PI / 2);
    const pulseRing = new THREE.Mesh(
      pulseRingGeo,
      new THREE.MeshBasicMaterial({
        color: '#ffe88a',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
      })
    );
    pulseRing.position.y = 0.01;
    observerGroup.add(pulseRing);

    const horizonDiscGeo = new THREE.CircleGeometry(0.62, 48);
    horizonDiscGeo.rotateX(-Math.PI / 2);
    const horizonDisc = new THREE.Mesh(
      horizonDiscGeo,
      new THREE.MeshBasicMaterial({
        color: '#7aa7ff',
        transparent: true,
        opacity: 0.13,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    horizonDisc.position.y = 0.015;
    observerGroup.add(horizonDisc);

    const hPts: THREE.Vector3[] = [];
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      hPts.push(new THREE.Vector3(Math.cos(a) * 0.62, 0.018, Math.sin(a) * 0.62));
    }
    const horizonRing = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(hPts),
      new THREE.LineBasicMaterial({ color: '#9cc2ff', transparent: true, opacity: 0.58 })
    );
    observerGroup.add(horizonRing);

    const youSprite = createTextSprite('you', '#ffe38a');
    youSprite.position.set(0, 0.34, 0);
    observerGroup.add(youSprite);

    // Moon Group
    const moonGroup = new THREE.Group();
    scene.add(moonGroup);

    const moonMat = new THREE.MeshStandardMaterial({
      map: textures.moonAlbedo,
      bumpMap: textures.moonBump,
      bumpScale: 0.035,
      roughness: 0.94,
      metalness: 0.02,
    });
    const moonMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), moonMat);
    moonGroup.add(moonMesh);

    // Lunar North arrow ("north never moves")
    const moonNorthArrow = new THREE.ArrowHelper(
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(0, 0, 0),
      1.65,
      '#fbbf24',
      0.28,
      0.15
    );
    moonGroup.add(moonNorthArrow);

    const moonNorthSprite = createTextSprite('N', '#fbbf24');
    moonNorthSprite.scale.set(1.2, 0.48, 1);
    moonGroup.add(moonNorthSprite);

    // Sight cone from observer to Moon (like the translucent beam in the reference image)
    // Built as unit cylinder along +Y from 0 to 1, rotated/scaled each update
    const coneGeo = new THREE.CylinderGeometry(1.0, 0.04, 1.0, 36, 1, true);
    coneGeo.translate(0, 0.5, 0);
    const sightCone = new THREE.Mesh(
      coneGeo,
      new THREE.MeshBasicMaterial({
        color: '#88b8ff',
        transparent: true,
        opacity: 0.11,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    scene.add(sightCone);

    const sightLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 1, 0)]),
      new THREE.LineBasicMaterial({ color: '#a5ccff', transparent: true, opacity: 0.45 })
    );
    scene.add(sightLine);

    // Moon orbit path line
    const orbitLine = new THREE.Line(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: '#4c6fa8', transparent: true, opacity: 0.36 })
    );
    scene.add(orbitLine);

    // Distant Sun indicator beacon (glowing direction marker on the far sphere)
    const sunBeacon = new THREE.Group();
    const sunDisc = new THREE.Mesh(
      new THREE.SphereGeometry(1.3, 24, 24),
      new THREE.MeshBasicMaterial({ color: '#fff3c4' })
    );
    sunBeacon.add(sunDisc);
    const sunGlowTexCanvas = document.createElement('canvas');
    sunGlowTexCanvas.width = 128;
    sunGlowTexCanvas.height = 128;
    const gCtx = sunGlowTexCanvas.getContext('2d')!;
    const g = gCtx.createRadialGradient(64, 64, 4, 64, 64, 64);
    g.addColorStop(0, 'rgba(255, 245, 195, 0.95)');
    g.addColorStop(0.3, 'rgba(255, 210, 120, 0.45)');
    g.addColorStop(1, 'rgba(255, 180, 70, 0)');
    gCtx.fillStyle = g;
    gCtx.fillRect(0, 0, 128, 128);
    const sunSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: new THREE.CanvasTexture(sunGlowTexCanvas),
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    sunSprite.scale.set(11, 11, 1);
    sunBeacon.add(sunSprite);
    scene.add(sunBeacon);

    sceneObjectsRef.current = {
      camera,
      controls,
      earthGroup,
      earthMesh,
      earthShader,
      cloudsMesh,
      latRingMesh,
      equatorMesh,
      earthNorthArrow,
      observerGroup,
      horizonDisc,
      horizonRing,
      youSprite,
      moonGroup,
      moonMesh,
      moonNorthArrow,
      moonNorthSprite,
      sunLight,
      earthshineLight,
      sightCone,
      sightLine,
      orbitLine,
      sunBeacon,
      lastOrbitKey: '',
    };

    // Click-on-Earth picking (distinguish clean click from orbit drag)
    const raycaster = new THREE.Raycaster();
    let pointerDownPos: { x: number; y: number } | null = null;
    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e: PointerEvent) => {
      if (!pointerDownPos) return;
      const dx = e.clientX - pointerDownPos.x;
      const dy = e.clientY - pointerDownPos.y;
      pointerDownPos = null;
      if (dx * dx + dy * dy > 25) return; // dragged

      const rect = renderer.domElement.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObject(earthMesh, false);
      if (hits.length > 0) {
        // Convert hit point into earthGroup local space
        const localPt = earthGroup.worldToLocal(hits[0].point.clone()).normalize();
        // On SphereGeometry: +Y is north, +X is lon 0°, -Z is lon +90°E
        const lat = THREE.MathUtils.radToDeg(Math.asin(THREE.MathUtils.clamp(localPt.y, -1, 1)));
        const lon = THREE.MathUtils.radToDeg(Math.atan2(-localPt.z, localPt.x));
        onPickLocationRef.current(lat, lon);
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // Resize handling
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    // Animation loop
    let rafId = 0;
    const clock = new THREE.Clock();
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      // Subtle cloud drift & observer marker pulse
      cloudsMesh.rotation.y = t * 0.004;
      const s = 1 + Math.sin(t * 3.0) * 0.16;
      pulseRing.scale.set(s, 1, s);

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [textures]);

  // Synchronize astronomical state & visual toggles
  useEffect(() => {
    const objs = sceneObjectsRef.current;
    if (!objs) return;

    const earthR = options.trueScale ? 1.0 : 2.8;
    const moonR = options.trueScale ? 0.273 : 0.82;
    const distScale = options.trueScale ? 60.27 : 15.2;
    const ratioDist = (ephemeris.distanceKm / 384400) * distScale;

    // 1. Earth orientation & uniform updates
    objs.earthGroup.scale.setScalar(earthR);
    objs.earthGroup.quaternion.copy(ephemeris.earthQuaternion);

    objs.earthShader.uniforms.uSunDir.value.copy(ephemeris.sunDirScene);
    const atmoMat = (objs.earthGroup.children[2] as THREE.Mesh).material as THREE.ShaderMaterial;
    atmoMat.uniforms.uSunDir.value.copy(ephemeris.sunDirScene);

    // 2. Latitude ring on Earth (in earthGroup local space: +Y is North Pole)
    const latRad = THREE.MathUtils.degToRad(ephemeris.lat);
    const ringRadius = Math.cos(latRad) * 1.01;
    const ringY = Math.sin(latRad) * 1.01;
    objs.latRingMesh.visible = options.showLatitudeRing;
    objs.latRingMesh.position.set(0, ringY, 0);
    objs.latRingMesh.scale.set(ringRadius, 1, ringRadius);

    objs.earthNorthArrow.visible = options.showNorthArrows;

    // 3. Observer ("you") position & local horizon frame in world space
    const obsPos = ephemeris.observerDirScene.clone().multiplyScalar(earthR * 1.008);
    objs.observerGroup.position.copy(obsPos);
    const obsScale = options.trueScale ? 0.52 : 1.0;
    objs.observerGroup.scale.setScalar(obsScale);
    // Align observerGroup's +Y with observer radial normal (zenith)
    objs.observerGroup.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      ephemeris.observerDirScene
    );
    objs.horizonDisc.visible = options.showHorizonPlane;
    objs.horizonRing.visible = options.showHorizonPlane;

    // 4. Moon position & orientation
    const moonPos = ephemeris.moonDirScene.clone().multiplyScalar(ratioDist);
    objs.moonGroup.position.copy(moonPos);
    objs.moonMesh.scale.setScalar(moonR);
    objs.moonMesh.quaternion.copy(ephemeris.moonQuaternion);

    // Lunar North Pole arrow ("north never moves")
    objs.moonNorthArrow.visible = options.showNorthArrows;
    objs.moonNorthSprite.visible = options.showNorthArrows;
    objs.moonNorthArrow.setDirection(ephemeris.lunarNorthScene);
    const arrowLen = moonR * 1.95;
    objs.moonNorthArrow.setLength(arrowLen, moonR * 0.34, moonR * 0.18);
    objs.moonNorthSprite.position.copy(ephemeris.lunarNorthScene).multiplyScalar(arrowLen + moonR * 0.32);

    // 5. Lighting: Sun directional light & subtle Earthshine on Moon's Earth-facing side
    objs.sunLight.position.copy(ephemeris.sunDirScene).multiplyScalar(120);
    objs.sunBeacon.position.copy(ephemeris.sunDirScene).multiplyScalar(175);

    const moonToEarthDir = moonPos.clone().negate().normalize();
    objs.earthshineLight.position.copy(moonPos).sub(moonToEarthDir.clone().multiplyScalar(10));
    objs.earthshineLight.target = objs.moonMesh;

    // 6. Sight cone & ray from Observer ("you") to Moon
    const rayVec = moonPos.clone().sub(obsPos);
    const rayLen = rayVec.length();
    const rayDir = rayVec.clone().normalize();

    objs.sightCone.visible = options.showSightCone;
    objs.sightLine.visible = options.showSightCone;
    if (options.showSightCone && rayLen > 0.1) {
      objs.sightCone.position.copy(obsPos);
      objs.sightCone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), rayDir);
      const coneEndRadius = moonR * 1.32;
      objs.sightCone.scale.set(coneEndRadius, rayLen, coneEndRadius);

      const linePos = objs.sightLine.geometry.attributes.position as THREE.BufferAttribute;
      linePos.setXYZ(0, obsPos.x, obsPos.y, obsPos.z);
      linePos.setXYZ(1, moonPos.x, moonPos.y, moonPos.z);
      linePos.needsUpdate = true;
    }

    // 7. Lunar Orbit Path (recompute when day or scale changes)
    objs.orbitLine.visible = options.showOrbitPath;
    const dayKey = `${ephemeris.date.toISOString().slice(0, 10)}_${options.trueScale}`;
    if (options.showOrbitPath && objs.lastOrbitKey !== dayKey) {
      objs.lastOrbitKey = dayKey;
      const pts = computeMoonOrbitPath(ephemeris.date, distScale, 96);
      objs.orbitLine.geometry.dispose();
      objs.orbitLine.geometry = new THREE.BufferGeometry().setFromPoints(pts);
    }
  }, [ephemeris, options]);

  // Camera framing presets when user clicks a camera button or switches scale
  useEffect(() => {
    const objs = sceneObjectsRef.current;
    if (!objs) return;

    const eph = latestEphemerisRef.current;
    const opts = latestOptionsRef.current;
    const earthR = opts.trueScale ? 1.0 : 2.8;
    const distScale = opts.trueScale ? 60.27 : 15.2;
    const moonPos = eph.moonDirScene.clone().multiplyScalar((eph.distanceKm / 384400) * distScale);

    if (cameraFocusMode === 'earth') {
      objs.controls.target.set(0, 0, 0);
      // Frame the observer's hemisphere nicely
      const camDir = eph.observerDirScene
        .clone()
        .add(new THREE.Vector3(0, 0.25, 0))
        .normalize();
      objs.camera.position.copy(camDir.multiplyScalar(earthR * 3.8));
    } else if (cameraFocusMode === 'moon') {
      objs.controls.target.copy(moonPos);
      const fromEarth = moonPos.clone().normalize().negate();
      const side = new THREE.Vector3().crossVectors(fromEarth, new THREE.Vector3(0, 1, 0)).normalize();
      const camOffset = fromEarth.multiplyScalar(3.4).add(side.multiplyScalar(1.2)).add(new THREE.Vector3(0, 0.9, 0));
      objs.camera.position.copy(moonPos).add(camOffset);
    } else {
      // 'system': Frame both 3D Earth and 3D Moon in the open upper-center area above the bottom docks
      const mid = moonPos.clone().multiplyScalar(0.52);
      mid.y -= opts.trueScale ? 3.5 : 1.35;
      objs.controls.target.copy(mid);
      const axis = eph.moonDirScene.clone().normalize();
      const up = new THREE.Vector3(0, 1, 0);
      const perp = new THREE.Vector3().crossVectors(up, axis);
      if (perp.lengthSq() < 0.01) perp.set(1, 0, 0);
      perp.normalize();
      const camDist = opts.trueScale ? 94 : 32.5;
      objs.camera.position
        .copy(mid)
        .add(perp.multiplyScalar(camDist * 0.92))
        .add(new THREE.Vector3(0, camDist * 0.3, 0));
    }
    objs.controls.update();
  }, [cameraFocusTrigger, cameraFocusMode, options.trueScale]);

  return (
    <div
      ref={containerRef}
      className="planetary-canvas-container"
      title="Drag to orbit 3D view · Scroll to zoom · Click on Earth to move your observation point"
    />
  );
};
