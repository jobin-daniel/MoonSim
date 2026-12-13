import * as Astronomy from 'astronomy-engine';
import * as THREE from 'three';

export interface CityPreset {
  name: string;
  country: string;
  region: string;
  lat: number;
  lon: number;
  note?: string;
}

export const CITY_PRESETS: CityPreset[] = [
  // Top / Featured Cities
  { name: 'Pathanamthitta', country: 'India', region: 'Featured', lat: 9.2648, lon: 76.7870, note: 'Kerala · 9.3°N' },
  { name: 'Cochin (Kochi)', country: 'India', region: 'Featured', lat: 9.9312, lon: 76.2673, note: 'Kerala · 9.9°N' },
  { name: 'Thiruvananthapuram', country: 'India', region: 'Featured', lat: 8.5241, lon: 76.9366, note: 'Kerala · 8.5°N' },
  { name: 'Chennai', country: 'India', region: 'Featured', lat: 13.0827, lon: 80.2707, note: 'Tamil Nadu · 13.1°N' },
  { name: 'Houston', country: 'USA', region: 'Featured', lat: 29.7604, lon: -95.3698, note: 'Texas · 29.8°N' },

  // India & South Asia
  { name: 'Mumbai', country: 'India', region: 'India & South Asia', lat: 19.0760, lon: 72.8777 },
  { name: 'New Delhi', country: 'India', region: 'India & South Asia', lat: 28.6139, lon: 77.2090 },
  { name: 'Bengaluru', country: 'India', region: 'India & South Asia', lat: 12.9716, lon: 77.5946 },
  { name: 'Hyderabad', country: 'India', region: 'India & South Asia', lat: 17.3850, lon: 78.4867 },
  { name: 'Kolkata', country: 'India', region: 'India & South Asia', lat: 22.5726, lon: 88.3639 },
  { name: 'Ahmedabad', country: 'India', region: 'India & South Asia', lat: 23.0225, lon: 72.5714 },
  { name: 'Pune', country: 'India', region: 'India & South Asia', lat: 18.5204, lon: 73.8567 },
  { name: 'Dhaka', country: 'Bangladesh', region: 'India & South Asia', lat: 23.8103, lon: 90.4125 },
  { name: 'Karachi', country: 'Pakistan', region: 'India & South Asia', lat: 24.8607, lon: 67.0011 },
  { name: 'Lahore', country: 'Pakistan', region: 'India & South Asia', lat: 31.5204, lon: 74.3587 },
  { name: 'Colombo', country: 'Sri Lanka', region: 'India & South Asia', lat: 6.9271, lon: 79.8612 },
  { name: 'Kathmandu', country: 'Nepal', region: 'India & South Asia', lat: 27.7172, lon: 85.3240 },

  // Middle East
  { name: 'Dubai', country: 'UAE', region: 'Middle East', lat: 25.2048, lon: 55.2708 },
  { name: 'Abu Dhabi', country: 'UAE', region: 'Middle East', lat: 24.4539, lon: 54.3773 },
  { name: 'Riyadh', country: 'Saudi Arabia', region: 'Middle East', lat: 24.7136, lon: 46.6753 },
  { name: 'Doha', country: 'Qatar', region: 'Middle East', lat: 25.2854, lon: 51.5310 },
  { name: 'Muscat', country: 'Oman', region: 'Middle East', lat: 23.5880, lon: 58.3829 },
  { name: 'Tehran', country: 'Iran', region: 'Middle East', lat: 35.6892, lon: 51.3890 },
  { name: 'Istanbul', country: 'Turkey', region: 'Middle East', lat: 41.0082, lon: 28.9784 },
  { name: 'Tel Aviv', country: 'Israel', region: 'Middle East', lat: 32.0853, lon: 34.7818 },

  // East & Southeast Asia
  { name: 'Tokyo', country: 'Japan', region: 'East & SE Asia', lat: 35.6762, lon: 139.6503 },
  { name: 'Osaka', country: 'Japan', region: 'East & SE Asia', lat: 34.6937, lon: 135.5023 },
  { name: 'Seoul', country: 'South Korea', region: 'East & SE Asia', lat: 37.5665, lon: 126.9780 },
  { name: 'Beijing', country: 'China', region: 'East & SE Asia', lat: 39.9042, lon: 116.4074 },
  { name: 'Shanghai', country: 'China', region: 'East & SE Asia', lat: 31.2304, lon: 121.4737 },
  { name: 'Hong Kong', country: 'China', region: 'East & SE Asia', lat: 22.3193, lon: 114.1694 },
  { name: 'Taipei', country: 'Taiwan', region: 'East & SE Asia', lat: 25.0330, lon: 121.5654 },
  { name: 'Singapore', country: 'Singapore', region: 'East & SE Asia', lat: 1.3521, lon: 103.8198 },
  { name: 'Kuala Lumpur', country: 'Malaysia', region: 'East & SE Asia', lat: 3.1390, lon: 101.6869 },
  { name: 'Bangkok', country: 'Thailand', region: 'East & SE Asia', lat: 13.7563, lon: 100.5018 },
  { name: 'Jakarta', country: 'Indonesia', region: 'East & SE Asia', lat: -6.2088, lon: 106.8456 },
  { name: 'Manila', country: 'Philippines', region: 'East & SE Asia', lat: 14.5995, lon: 120.9842 },
  { name: 'Ho Chi Minh City', country: 'Vietnam', region: 'East & SE Asia', lat: 10.8231, lon: 106.6297 },

  // Europe
  { name: 'London', country: 'UK', region: 'Europe', lat: 51.5072, lon: -0.1276 },
  { name: 'Paris', country: 'France', region: 'Europe', lat: 48.8566, lon: 2.3522 },
  { name: 'Berlin', country: 'Germany', region: 'Europe', lat: 52.5200, lon: 13.4050 },
  { name: 'Madrid', country: 'Spain', region: 'Europe', lat: 40.4168, lon: -3.7038 },
  { name: 'Rome', country: 'Italy', region: 'Europe', lat: 41.9028, lon: 12.4964 },
  { name: 'Amsterdam', country: 'Netherlands', region: 'Europe', lat: 52.3676, lon: 4.9041 },
  { name: 'Zurich', country: 'Switzerland', region: 'Europe', lat: 47.3769, lon: 8.5417 },
  { name: 'Vienna', country: 'Austria', region: 'Europe', lat: 48.2082, lon: 16.3738 },
  { name: 'Athens', country: 'Greece', region: 'Europe', lat: 37.9838, lon: 23.7275 },
  { name: 'Lisbon', country: 'Portugal', region: 'Europe', lat: 38.7223, lon: -9.1393 },
  { name: 'Stockholm', country: 'Sweden', region: 'Europe', lat: 59.3293, lon: 18.0686 },
  { name: 'Reykjavik', country: 'Iceland', region: 'Europe', lat: 64.1466, lon: -21.9426 },
  { name: 'Tromsø', country: 'Norway', region: 'Europe', lat: 69.6492, lon: 18.9553, note: 'Arctic Circle' },
  { name: 'Moscow', country: 'Russia', region: 'Europe', lat: 55.7558, lon: 37.6173 },

  // North & Central America
  { name: 'New York', country: 'USA', region: 'North America', lat: 40.7128, lon: -74.0060 },
  { name: 'Los Angeles', country: 'USA', region: 'North America', lat: 34.0522, lon: -118.2437 },
  { name: 'Chicago', country: 'USA', region: 'North America', lat: 41.8781, lon: -87.6298 },
  { name: 'San Francisco', country: 'USA', region: 'North America', lat: 37.7749, lon: -122.4194 },
  { name: 'Miami', country: 'USA', region: 'North America', lat: 25.7617, lon: -80.1918 },
  { name: 'Seattle', country: 'USA', region: 'North America', lat: 47.6062, lon: -122.3321 },
  { name: 'Washington D.C.', country: 'USA', region: 'North America', lat: 38.9072, lon: -77.0369 },
  { name: 'Toronto', country: 'Canada', region: 'North America', lat: 43.6532, lon: -79.3832 },
  { name: 'Vancouver', country: 'Canada', region: 'North America', lat: 49.2827, lon: -123.1207 },
  { name: 'Mexico City', country: 'Mexico', region: 'North America', lat: 19.4326, lon: -99.1332 },
  { name: 'Havana', country: 'Cuba', region: 'North America', lat: 23.1136, lon: -82.3666 },

  // South America
  { name: 'São Paulo', country: 'Brazil', region: 'South America', lat: -23.5505, lon: -46.6333 },
  { name: 'Rio de Janeiro', country: 'Brazil', region: 'South America', lat: -22.9068, lon: -43.1729, note: 'Southern Hemisphere' },
  { name: 'Buenos Aires', country: 'Argentina', region: 'South America', lat: -34.6037, lon: -58.3816 },
  { name: 'Santiago', country: 'Chile', region: 'South America', lat: -33.4489, lon: -70.6693 },
  { name: 'Bogotá', country: 'Colombia', region: 'South America', lat: 4.7110, lon: -74.0721 },
  { name: 'Lima', country: 'Peru', region: 'South America', lat: -12.0464, lon: -77.0428 },
  { name: 'Quito', country: 'Ecuador', region: 'South America', lat: -0.1807, lon: -78.4678, note: 'Equator (~90° tilt)' },
  { name: 'Ushuaia', country: 'Argentina', region: 'South America', lat: -54.8019, lon: -68.3030, note: 'Far South' },

  // Africa
  { name: 'Lagos', country: 'Nigeria', region: 'Africa', lat: 6.5244, lon: 3.3792, note: 'Near 7°N (equatorial tilt ~83°)' },
  { name: 'Cairo', country: 'Egypt', region: 'Africa', lat: 30.0444, lon: 31.2357 },
  { name: 'Nairobi', country: 'Kenya', region: 'Africa', lat: -1.2921, lon: 36.8219 },
  { name: 'Addis Ababa', country: 'Ethiopia', region: 'Africa', lat: 9.0320, lon: 38.7469 },
  { name: 'Casablanca', country: 'Morocco', region: 'Africa', lat: 33.5731, lon: -7.5898 },
  { name: 'Accra', country: 'Ghana', region: 'Africa', lat: 5.6037, lon: -0.1870 },
  { name: 'Johannesburg', country: 'South Africa', region: 'Africa', lat: -26.2041, lon: 28.0473 },
  { name: 'Cape Town', country: 'South Africa', region: 'Africa', lat: -33.9249, lon: 18.4241 },

  // Oceania & Pacific
  { name: 'Sydney', country: 'Australia', region: 'Oceania & Pacific', lat: -33.8688, lon: 151.2093, note: 'Inverted Moon view' },
  { name: 'Melbourne', country: 'Australia', region: 'Oceania & Pacific', lat: -37.8136, lon: 144.9631 },
  { name: 'Brisbane', country: 'Australia', region: 'Oceania & Pacific', lat: -27.4705, lon: 153.0260 },
  { name: 'Perth', country: 'Australia', region: 'Oceania & Pacific', lat: -31.9505, lon: 115.8605 },
  { name: 'Auckland', country: 'New Zealand', region: 'Oceania & Pacific', lat: -36.8485, lon: 174.7633 },
  { name: 'Honolulu', country: 'USA', region: 'Oceania & Pacific', lat: 21.3069, lon: -157.8583 },
];

export interface MoonEphemeris {
  date: Date;
  lat: number;
  lon: number;
  /** Unit vector from Earth center to Moon in Three.js ECI-aligned scene space */
  moonDirScene: THREE.Vector3;
  /** Unit vector from Earth center to Sun in Three.js ECI-aligned scene space */
  sunDirScene: THREE.Vector3;
  /** Unit vector from Earth center to Observer on Earth's surface in Three.js scene space */
  observerDirScene: THREE.Vector3;
  /** Unit vector from Observer toward Moon in Three.js scene space (topocentric) */
  topocentricMoonDirScene: THREE.Vector3;
  /** Unit vector for Celestial North Pole of Earth (of date) in Three.js scene space */
  earthNorthScene: THREE.Vector3;
  /** Unit vector for Lunar North Pole in Three.js scene space */
  lunarNorthScene: THREE.Vector3;
  /** Rotation quaternion for Earth sphere (maps SphereGeometry prime meridian u=0.5/+X to real EQJ orientation) */
  earthQuaternion: THREE.Quaternion;
  /** Rotation quaternion for Moon sphere (maps SphereGeometry nearside u=0.5/+X toward Earth with libration) */
  moonQuaternion: THREE.Quaternion;
  /** Local horizontal coordinates of Moon */
  altitudeDeg: number;
  azimuthDeg: number;
  /** Local horizontal coordinates of Sun (for twilight/night sky backdrop) */
  sunAltitudeDeg: number;
  /** Apparent equatorial coordinates of Moon */
  raHours: number;
  decDeg: number;
  /** Illumination 0..100% */
  illuminationPct: number;
  /** Ecliptic longitude separation Sun->Moon in [0, 360) */
  phaseAngleDeg: number;
  /** Approximate lunar age in days (0..29.53) */
  moonAgeDays: number;
  phaseName: string;
  /** Earth-Moon center distance in km */
  distanceKm: number;
  /** Apparent angular diameter in degrees */
  angularDiameterDeg: number;
  /** Angle (degrees, -180..180) of Lunar North relative to Observer's local Zenith (clockwise positive) */
  northTiltDeg: number;
  /** Next moonrise / moonset from current time */
  nextRise: Date | null;
  nextSet: Date | null;
  /** Local solar hour (0..24) at observer longitude */
  localSolarHour: number;
}

const EARTH_RADIUS_KM = 6378.137;
const MOON_RADIUS_KM = 1737.4;
const SYNODIC_MONTH_DAYS = 29.53058867;

/**
 * Convert Astronomy Engine EQJ vector (x=equinox, y=6h, z=north)
 * into Three.js right-handed Y-up space: (x, z, -y).
 */
export function eqjToScene(v: { x: number; y: number; z: number }): THREE.Vector3 {
  return new THREE.Vector3(v.x, v.z, -v.y);
}

export function getPhaseName(phaseAngleDeg: number): string {
  const a = ((phaseAngleDeg % 360) + 360) % 360;
  if (a < 11.25 || a >= 348.75) return 'New Moon';
  if (a < 78.75) return 'Waxing Crescent';
  if (a < 101.25) return 'First Quarter';
  if (a < 168.75) return 'Waxing Gibbous';
  if (a < 191.25) return 'Full Moon';
  if (a < 258.75) return 'Waning Gibbous';
  if (a < 281.25) return 'Last Quarter';
  return 'Waning Crescent';
}

export function azimuthToCompass(azDeg: number): string {
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const idx = Math.round((((azDeg % 360) + 360) % 360) / 22.5) % 16;
  return dirs[idx];
}

/**
 * Compute Earth's exact orientation quaternion in EQJ scene space using
 * prime meridian (0,0), 90E equator (0,90), and North Pole (90,0) vectors.
 */
function computeEarthQuaternion(time: Astronomy.AstroTime): THREE.Quaternion {
  const obs0 = Astronomy.ObserverVector(time, new Astronomy.Observer(0, 0, 0), false);
  const obs90E = Astronomy.ObserverVector(time, new Astronomy.Observer(0, 90, 0), false);
  const obsNorth = Astronomy.ObserverVector(time, new Astronomy.Observer(90, 0, 0), false);

  // On Three.js SphereGeometry:
  // u = 0.5 (lon = 0°) is local +X
  // u = 0.75 (lon = 90°E) is local -Z
  // v = 1.0 (lat = 90°N) is local +Y
  const xAxis = eqjToScene(obs0).normalize();
  const yAxis = eqjToScene(obsNorth).normalize();
  // Local +Z corresponds to lon = -90° (i.e. -obs90E)
  const zAxis = eqjToScene(obs90E).normalize().negate();

  // Re-orthogonalize cleanly
  const zOrtho = new THREE.Vector3().crossVectors(xAxis, yAxis).normalize();
  const yOrtho = new THREE.Vector3().crossVectors(zOrtho, xAxis).normalize();
  // Verify alignment with zAxis
  if (zOrtho.dot(zAxis) < 0) {
    zOrtho.negate();
  }

  const m = new THREE.Matrix4().makeBasis(xAxis, yOrtho, zOrtho);
  return new THREE.Quaternion().setFromRotationMatrix(m);
}

/**
 * Compute Moon's orientation quaternion in EQJ scene space.
 * On Three.js SphereGeometry, u = 0.5 (selenographic lon = 0°, Earth-facing center) is local +X,
 * v = 1 (lat = +90°N) is local +Y.
 */
function computeMoonQuaternion(
  time: Astronomy.AstroTime,
  moonDirToEarth: THREE.Vector3,
  lunarNorthScene: THREE.Vector3
): THREE.Quaternion {
  const lib = Astronomy.Libration(time);
  // Base frame: +X faces Earth, +Y aligns with lunar north
  const xBase = moonDirToEarth.clone().normalize();
  const zBase = new THREE.Vector3().crossVectors(xBase, lunarNorthScene).normalize();
  const yBase = new THREE.Vector3().crossVectors(zBase, xBase).normalize();

  const baseMatrix = new THREE.Matrix4().makeBasis(xBase, yBase, zBase);
  const baseQuat = new THREE.Quaternion().setFromRotationMatrix(baseMatrix);

  // Apply optical/physical libration: sub-Earth selenographic lon (lib.elon) & lat (lib.elat)
  // Positive elon means Earth sees slightly east (+u, toward -Z in local sphere space),
  // which corresponds to rotating the Moon slightly around +Y / -Z.
  const lonRad = THREE.MathUtils.degToRad(-lib.elon);
  const latRad = THREE.MathUtils.degToRad(lib.elat);
  const librationQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, lonRad, latRad, 'YXZ'));

  return baseQuat.multiply(librationQuat);
}

export function computeMoonEphemeris(date: Date, lat: number, lon: number, includeRiseSet = true): MoonEphemeris {
  const time = Astronomy.MakeTime(date);
  const observer = new Astronomy.Observer(lat, lon, 0);

  // Geocentric vectors in EQJ (AU)
  const moonVecEqj = Astronomy.GeoVector(Astronomy.Body.Moon, time, true);
  const sunVecEqj = Astronomy.GeoVector(Astronomy.Body.Sun, time, true);
  const obsVecEqj = Astronomy.ObserverVector(time, observer, false);
  const northVecEqj = Astronomy.ObserverVector(time, new Astronomy.Observer(90, 0, 0), false);

  const moonPosAu = eqjToScene(moonVecEqj);
  const sunPosAu = eqjToScene(sunVecEqj);
  const obsPosAu = eqjToScene(obsVecEqj);

  const moonDirScene = moonPosAu.clone().normalize();
  const sunDirScene = sunPosAu.clone().normalize();
  const observerDirScene = obsPosAu.clone().normalize();
  const earthNorthScene = eqjToScene(northVecEqj).normalize();

  const topocentricMoonDirScene = moonPosAu.clone().sub(obsPosAu).normalize();

  // Lunar North Pole in EQJ
  const moonAxis = Astronomy.RotationAxis(Astronomy.Body.Moon, time);
  const lunarNorthScene = eqjToScene(moonAxis.north).normalize();

  // Quaternions for 3D globes
  const earthQuaternion = computeEarthQuaternion(time);
  const moonQuaternion = computeMoonQuaternion(time, moonDirScene.clone().negate(), lunarNorthScene);

  // Topocentric Equatorial & Horizontal coordinates of Moon
  const moonEqd = Astronomy.Equator(Astronomy.Body.Moon, time, observer, true, true);
  const moonHor = Astronomy.Horizon(time, observer, moonEqd.ra, moonEqd.dec, 'normal');

  // Sun altitude for sky twilight / night color
  const sunEqd = Astronomy.Equator(Astronomy.Body.Sun, time, observer, true, true);
  const sunHor = Astronomy.Horizon(time, observer, sunEqd.ra, sunEqd.dec, 'normal');

  // Illumination & phase
  const illum = Astronomy.Illumination(Astronomy.Body.Moon, time);
  const phaseAngleDeg = Astronomy.MoonPhase(time);
  const moonAgeDays = (phaseAngleDeg / 360) * SYNODIC_MONTH_DAYS;
  const distanceKm = moonVecEqj.Length() * Astronomy.KM_PER_AU;
  const angularDiameterDeg = 2 * THREE.MathUtils.radToDeg(Math.asin(MOON_RADIUS_KM / distanceKm));

  // Parallactic / Zenith tilt of Lunar North in the observer's sky view
  // Look direction from observer to Moon
  const lookDir = topocentricMoonDirScene;
  const zenith = observerDirScene;
  const skyUp = zenith.clone().sub(lookDir.clone().multiplyScalar(zenith.dot(lookDir)));
  let northTiltDeg = 0;
  if (skyUp.lengthSq() > 1e-8) {
    skyUp.normalize();
    const skyRight = new THREE.Vector3().crossVectors(lookDir, skyUp).normalize();
    const northProj = lunarNorthScene.clone().sub(lookDir.clone().multiplyScalar(lunarNorthScene.dot(lookDir)));
    if (northProj.lengthSq() > 1e-8) {
      northProj.normalize();
      const nx = northProj.dot(skyRight);
      const ny = northProj.dot(skyUp);
      northTiltDeg = THREE.MathUtils.radToDeg(Math.atan2(nx, ny));
    }
  }

  let nextRise: Date | null = null;
  let nextSet: Date | null = null;
  if (includeRiseSet) {
    const r = Astronomy.SearchRiseSet(Astronomy.Body.Moon, observer, +1, time, 2);
    const s = Astronomy.SearchRiseSet(Astronomy.Body.Moon, observer, -1, time, 2);
    nextRise = r ? r.date : null;
    nextSet = s ? s.date : null;
  }

  // Approximate local solar hour from UTC + longitude
  const utcHours = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600;
  const localSolarHour = (((utcHours + lon / 15) % 24) + 24) % 24;

  // Parallax correction note: we also know observer distance from center
  void EARTH_RADIUS_KM;

  return {
    date,
    lat,
    lon,
    moonDirScene,
    sunDirScene,
    observerDirScene,
    topocentricMoonDirScene,
    earthNorthScene,
    lunarNorthScene,
    earthQuaternion,
    moonQuaternion,
    altitudeDeg: moonHor.altitude,
    azimuthDeg: moonHor.azimuth,
    sunAltitudeDeg: sunHor.altitude,
    raHours: moonEqd.ra,
    decDeg: moonEqd.dec,
    illuminationPct: illum.phase_fraction * 100,
    phaseAngleDeg,
    moonAgeDays,
    phaseName: getPhaseName(phaseAngleDeg),
    distanceKm,
    angularDiameterDeg,
    northTiltDeg,
    nextRise,
    nextSet,
    localSolarHour,
  };
}

/**
 * Compute Moon orbit arc points (over ~29.5 days centered around `date`) in Three.js scene space.
 */
export function computeMoonOrbitPath(centerDate: Date, radiusScale: number, samples = 96): THREE.Vector3[] {
  const pts: THREE.Vector3[] = [];
  const halfSpanMs = (SYNODIC_MONTH_DAYS * 0.5 * 86400) * 1000;
  const startMs = centerDate.getTime() - halfSpanMs;
  const stepMs = (2 * halfSpanMs) / samples;

  for (let i = 0; i <= samples; i++) {
    const t = new Date(startMs + i * stepMs);
    const vec = Astronomy.GeoVector(Astronomy.Body.Moon, t, false);
    const dir = eqjToScene(vec).normalize();
    // Preserve subtle eccentricity variation around radiusScale
    const distRatio = (vec.Length() * Astronomy.KM_PER_AU) / 384400;
    pts.push(dir.multiplyScalar(radiusScale * distRatio));
  }
  return pts;
}

/**
 * Find a moment within ±24h of the chosen calendar day where the Moon is best visible
 * in a dark night sky (highest Moon altitude while Sun is below -6°), or fallback to highest Moon altitude.
 */
export function findBestNightViewingTime(baseDate: Date, lat: number, lon: number): Date {
  const observer = new Astronomy.Observer(lat, lon, 0);
  // Start at local solar midnight near baseDate
  const utcDayStart = Date.UTC(baseDate.getUTCFullYear(), baseDate.getUTCMonth(), baseDate.getUTCDate(), 0, 0, 0);
  const approxLocalMidnightMs = utcDayStart - (lon / 15) * 3600 * 1000;

  let bestDarkScore = -Infinity;
  let bestDarkDate: Date | null = null;
  let bestAnyAlt = -Infinity;
  let bestAnyDate = new Date(baseDate.getTime());

  // Scan 24 hours in 15-minute increments centered around local night
  for (let mins = -12 * 60; mins <= 36 * 60; mins += 15) {
    const candidate = new Date(approxLocalMidnightMs + mins * 60 * 1000);
    // Keep within ~18h of baseDate's UTC date
    if (Math.abs(candidate.getTime() - baseDate.getTime()) > 20 * 3600 * 1000) continue;

    const t = Astronomy.MakeTime(candidate);
    const moonEq = Astronomy.Equator(Astronomy.Body.Moon, t, observer, true, true);
    const moonHor = Astronomy.Horizon(t, observer, moonEq.ra, moonEq.dec, 'normal');
    const sunEq = Astronomy.Equator(Astronomy.Body.Sun, t, observer, true, true);
    const sunHor = Astronomy.Horizon(t, observer, sunEq.ra, sunEq.dec, 'normal');

    if (moonHor.altitude > bestAnyAlt) {
      bestAnyAlt = moonHor.altitude;
      bestAnyDate = candidate;
    }

    if (moonHor.altitude > 2 && sunHor.altitude < -4) {
      // Prefer darker sky + comfortably visible above horizon (15°..65°)
      const darknessBonus = sunHor.altitude < -12 ? 30 : (-sunHor.altitude) * 2;
      const altScore = moonHor.altitude + darknessBonus;
      if (altScore > bestDarkScore) {
        bestDarkScore = altScore;
        bestDarkDate = candidate;
      }
    }
  }

  return bestDarkDate ?? bestAnyDate;
}

/**
 * Find the next date/time matching a target lunar phase angle (0=New, 45=Waxing Crescent, 90=1st Quarter, 180=Full, 270=3rd Quarter).
 */
export function findNextMoonPhaseDate(fromDate: Date, targetPhaseDeg: number): Date {
  const found = Astronomy.SearchMoonPhase(targetPhaseDeg, fromDate, 35);
  return found ? found.date : fromDate;
}
