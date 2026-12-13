import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { azimuthToCompass, MoonEphemeris } from '../astronomy/moonModel';
import { PlanetTextureSet } from '../textures/planetTextures';

interface ObserverSkyViewProps {
  ephemeris: MoonEphemeris;
  textures: PlanetTextureSet;
  locationLabel: string;
  showNorthOverlay: boolean;
  zoomedTelescope: boolean;
  onToggleZoom: () => void;
  onJumpToNightMoon: () => void;
}

function getSkyGradient(sunAltDeg: number): { top: string; mid: string; horizon: string; starOpacity: number; label: string } {
  if (sunAltDeg < -15) {
    return {
      top: '#030612',
      mid: '#09122b',
      horizon: '#172342',
      starOpacity: 0.95,
      label: 'Astronomical Night',
    };
  }
  if (sunAltDeg < -6) {
    return {
      top: '#060a1e',
      mid: '#151d3f',
      horizon: '#3e2d4c',
      starOpacity: 0.72,
      label: 'Nautical Twilight',
    };
  }
  if (sunAltDeg < 0) {
    return {
      top: '#111b3d',
      mid: '#2b3362',
      horizon: '#8a554c',
      starOpacity: 0.35,
      label: 'Civil Twilight',
    };
  }
  return {
    top: '#1b477e',
    mid: '#3b73b0',
    horizon: '#8db4d8',
    starOpacity: 0.05,
    label: 'Daylight Sky',
  };
}

export const ObserverSkyView: React.FC<ObserverSkyViewProps> = ({
  ephemeris,
  textures,
  locationLabel,
  showNorthOverlay,
  zoomedTelescope,
  onToggleZoom,
  onJumpToNightMoon,
}) => {
  const moonCanvasRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    moonMesh: THREE.Mesh;
    sunLight: THREE.DirectionalLight;
    earthshineLight: THREE.DirectionalLight;
  } | null>(null);

  // Deterministic background stars for the night sky backdrop
  const stars = useMemo(() => {
    const arr: Array<{ x: number; y: number; r: number; o: number }> = [];
    let s = 1337;
    const rand = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
    for (let i = 0; i < 85; i++) {
      arr.push({
        x: rand() * 100,
        y: rand() * 78,
        r: 0.5 + rand() * 1.15,
        o: 0.35 + rand() * 0.65,
      });
    }
    return arr;
  }, []);

  useEffect(() => {
    const container = moonCanvasRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      26,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      50
    );

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.appendChild(renderer.domElement);

    const moonMat = new THREE.MeshStandardMaterial({
      map: textures.moonAlbedo,
      bumpMap: textures.moonBump,
      bumpScale: 0.032,
      roughness: 0.94,
      metalness: 0.02,
    });
    const moonMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), moonMat);
    scene.add(moonMesh);

    const sunLight = new THREE.DirectionalLight('#fff8eb', 3.0);
    scene.add(sunLight);

    // Subtle Earthshine on the unlit portion of the Moon so crescent dark side is visible like in real life & the reference image
    const earthshineLight = new THREE.DirectionalLight('#7ea6e8', 0.14);
    scene.add(earthshineLight);

    const ambient = new THREE.AmbientLight('#1a2540', 0.12);
    scene.add(ambient);

    rendererRef.current = { renderer, scene, camera, moonMesh, sunLight, earthshineLight };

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

    return () => {
      ro.disconnect();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [textures]);

  // Render the Moon in exact topocentric orientation as seen from observer's point on Earth
  useEffect(() => {
    const objs = rendererRef.current;
    if (!objs) return;

    objs.moonMesh.quaternion.copy(ephemeris.moonQuaternion);
    objs.sunLight.position.copy(ephemeris.sunDirScene).multiplyScalar(15);

    const lookDir = ephemeris.topocentricMoonDirScene.clone().normalize();
    const zenith = ephemeris.observerDirScene.clone().normalize();

    // Earthshine comes from Earth toward Moon (i.e. camera side, -lookDir)
    objs.earthshineLight.position.copy(lookDir).multiplyScalar(-10);

    // Compute skyUp = projection of observer's local zenith onto plane perpendicular to lookDir
    let skyUp = zenith.clone().sub(lookDir.clone().multiplyScalar(zenith.dot(lookDir)));
    if (skyUp.lengthSq() < 1e-6) {
      // Fallback near exact zenith: use Earth's north projected
      skyUp = ephemeris.earthNorthScene
        .clone()
        .sub(lookDir.clone().multiplyScalar(ephemeris.earthNorthScene.dot(lookDir)));
    }
    skyUp.normalize();

    const camDist = zoomedTelescope ? 5.1 : 7.0;
    objs.camera.position.copy(lookDir).multiplyScalar(-camDist);
    objs.camera.up.copy(skyUp);
    objs.camera.lookAt(0, 0, 0);

    objs.renderer.render(objs.scene, objs.camera);
  }, [ephemeris, zoomedTelescope]);

  const sky = getSkyGradient(ephemeris.sunAltitudeDeg);
  const isAboveHorizon = ephemeris.altitudeDeg >= -0.5;
  const latStr = `${Math.abs(ephemeris.lat).toFixed(1)}°${ephemeris.lat >= 0 ? 'N' : 'S'}`;

  // Vertical position in sky card when not in telescope close-up
  // 0° alt -> near horizon (bottom 26%), 90° alt -> higher (bottom 60%)
  const clampedAlt = Math.max(-5, Math.min(90, ephemeris.altitudeDeg));
  const moonVerticalOffsetPct = zoomedTelescope ? 0 : 12 - (clampedAlt / 90) * 26;

  const absTilt = Math.abs(ephemeris.northTiltDeg);
  const tiltDirection =
    absTilt < 2
      ? 'upright'
      : ephemeris.northTiltDeg > 0
        ? 'CW'
        : 'CCW';

  return (
    <div
      className="observer-sky-card"
      style={{
        background: `linear-gradient(180deg, ${sky.top} 0%, ${sky.mid} 62%, ${sky.horizon} 100%)`,
      }}
    >
      {/* Starry night backdrop SVG */}
      <svg className="sky-stars-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {stars.map((st, idx) => (
          <circle
            key={idx}
            cx={st.x}
            cy={st.y}
            r={st.r * 0.25}
            fill="#f1f5ff"
            opacity={st.o * sky.starOpacity}
          />
        ))}
      </svg>

      {/* Top Overlay Header */}
      <div className="sky-card-header">
        <div>
          <div className="sky-card-eyebrow">OBSERVER NIGHT SKY VIEW</div>
          <div className="sky-card-title">
            {locationLabel} <span className="sky-lat-pill">{latStr}</span>
          </div>
        </div>
        <div className="sky-card-actions">
          <button
            type="button"
            className="sky-mini-btn"
            onClick={onToggleZoom}
            title={zoomedTelescope ? 'Show horizon context' : 'Zoom in on Moon'}
          >
            {zoomedTelescope ? 'Horizon View' : 'Zoom Moon'}
          </button>
        </div>
      </div>

      {/* Moon Glow + 3D Canvas + North Tilt Indicator */}
      <div className="sky-moon-stage-wrap">
        <div
          className="sky-moon-stage"
          style={{
            transform: `translateY(${moonVerticalOffsetPct}%)`,
            opacity: isAboveHorizon ? 1 : 0.26,
            filter: isAboveHorizon ? 'none' : 'blur(1px)',
          }}
        >
          <div
            className="sky-moon-halo"
            style={{
              opacity: isAboveHorizon ? 0.25 + (ephemeris.illuminationPct / 100) * 0.45 : 0.1,
            }}
          />
          <div ref={moonCanvasRef} className="sky-moon-canvas" />

          {showNorthOverlay && (
            <svg className="sky-tilt-overlay" viewBox="0 0 200 200" aria-hidden="true">
              <circle
                cx="100"
                cy="100"
                r="58"
                fill="none"
                stroke="rgba(255,255,255,0.16)"
                strokeWidth="1"
                strokeDasharray="3 4"
              />
              <g transform={`rotate(${ephemeris.northTiltDeg.toFixed(2)} 100 100)`}>
                <line x1="100" y1="54" x2="100" y2="28" stroke="#fbbf24" strokeWidth="2.2" strokeLinecap="round" />
                <polygon points="100,20 95,30 105,30" fill="#fbbf24" />
                <text
                  x="100"
                  y="15"
                  textAnchor="middle"
                  fill="#fbbf24"
                  fontSize="11"
                  fontWeight="700"
                  fontFamily="Inter, system-ui, sans-serif"
                >
                  N
                </text>
              </g>
            </svg>
          )}
        </div>
      </div>

      {/* Below Horizon Notice */}
      {!isAboveHorizon && (
        <div className="below-horizon-banner">
          <span>
            Moon is below horizon ({ephemeris.altitudeDeg.toFixed(1)}°)
          </span>
          <button type="button" className="jump-night-btn" onClick={onJumpToNightMoon}>
            Jump to Nighttime Moon
          </button>
        </div>
      )}

      {/* Horizon Silhouettes (houses, pine trees, hills — echoing the reference image's night scene) */}
      {!zoomedTelescope && (
        <svg className="sky-horizon-silhouette" viewBox="0 0 400 72" preserveAspectRatio="none" aria-hidden="true">
          <path
            d="M0,72 L0,52 Q70,44 140,50 T280,48 T400,51 L400,72 Z"
            fill="#070a14"
            opacity="0.7"
          />
          <path
            d="M0,72 L0,58 L16,58 L22,36 L28,58 L38,58 L43,40 L48,58 L72,58 L72,44 L92,34 L112,44 L112,58 L135,58 L141,38 L147,58 L175,58 L175,46 L194,37 L213,46 L213,58 L244,58 L249,41 L254,58 L280,58 L286,33 L292,58 L314,58 L314,45 L334,36 L354,45 L354,58 L372,58 L378,39 L384,58 L400,58 L400,72 Z"
            fill="#04060d"
          />
          {/* Tiny warm lit cottage windows */}
          <rect x="82" y="49" width="4" height="4" fill="#fbbf24" opacity="0.85" />
          <rect x="97" y="49" width="4" height="4" fill="#fbbf24" opacity="0.6" />
          <rect x="190" y="50" width="4" height="4" fill="#fbbf24" opacity="0.8" />
          <rect x="331" y="49" width="4" height="4" fill="#fbbf24" opacity="0.75" />
        </svg>
      )}

      {/* Bottom Telemetry Strip */}
      <div className="sky-card-footer">
        <div className="sky-metric">
          <span className="sky-metric-label">North Tilt</span>
          <span className="sky-metric-val highlight-amber">
            {absTilt.toFixed(0)}° {tiltDirection}
          </span>
        </div>
        <div className="sky-metric">
          <span className="sky-metric-label">Altitude</span>
          <span className="sky-metric-val">{ephemeris.altitudeDeg.toFixed(1)}°</span>
        </div>
        <div className="sky-metric">
          <span className="sky-metric-label">Azimuth</span>
          <span className="sky-metric-val">
            {ephemeris.azimuthDeg.toFixed(0)}° {azimuthToCompass(ephemeris.azimuthDeg)}
          </span>
        </div>
        <div className="sky-metric">
          <span className="sky-metric-label">Sky</span>
          <span className="sky-metric-val">{sky.label}</span>
        </div>
      </div>
    </div>
  );
};
